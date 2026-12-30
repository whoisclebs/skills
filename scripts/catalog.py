"""Build the marketplace indexes from the portable manifests and verify each skill."""

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

import yaml

ROOT = Path(__file__).resolve().parents[1]
NAME = "whoisclebs-skills"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
SEMVER = re.compile(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}")
SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_name(name):
    require(1 <= len(name) <= 64 and SLUG.fullmatch(name), f"Invalid name: {name}")


def check_skill(folder):
    check_name(folder.name)
    path = folder / "SKILL.md"
    text = path.read_text(encoding="utf-8")
    header = re.fullmatch(r"---\n(.*?)\n---\n(.*)", text, re.S)
    require(header and header[2].strip(), f"{path}: missing frontmatter or instructions")
    data = yaml.safe_load(header[1])
    require(isinstance(data, dict) and data.get("name") == folder.name, f"{path}: name mismatch")
    desc = data.get("description")
    require(isinstance(desc, str) and desc.strip() and len(desc) <= 1024,
            f"{path}: description must be 1–1024 characters")


def generate(root, version):
    codex = {"name": NAME, "interface": {"displayName": "whoisclebs Skills"}, "plugins": []}
    claude = {
        "name": NAME, "owner": {"name": "whoisclebs"},
        "metadata": {"description": "Portable agent skills for everyday software development."},
        "plugins": [],
    }
    vercel = {"$schema": "https://skills.sh/schemas/skills.sh.schema.json", "paths": []}
    files = {
        root / ".agents/plugins/marketplace.json": codex,
        root / ".claude-plugin/marketplace.json": claude,
        root / "skills.sh.json": vercel,
    }
    packages = root / "plugins"
    names = set()
    for path in packages.rglob("*"):
        require(not path.is_symlink(), f"Symlink not permitted: {path}")
    for package in sorted(packages.iterdir()):
        name = package.name
        check_name(name)
        source = f"./plugins/{name}"
        manifest = package / "plugin.json"
        plugin = json.loads(manifest.read_text(encoding="utf-8"))
        require(plugin.get("$schema") == SCHEMA and plugin.get("name") == name,
                f"{manifest}: check the schema and name")
        desc = plugin.get("description")
        require(isinstance(desc, str) and desc.strip(), f"{manifest}: missing description")
        plugin["version"] = version
        files[manifest] = plugin
        files[package / ".claude-plugin/plugin.json"] = {
            key: plugin[key] for key in ("name", "version", "description", "author")
        }
        claude["plugins"].append({"name": name, "source": source, "description": desc})
        codex["plugins"].append({
            "name": name, "source": {"source": "local", "path": source},
            "policy": {"installation": "AVAILABLE", "authentication": "ON_INSTALL"},
            "category": "Productivity",
        })
        vercel["paths"].append(f"{source}/skills")
        folders = sorted((package / "skills").iterdir())
        require(folders, f"{name}: no skills")
        for folder in folders:
            check_skill(folder)
            require(folder.name not in names, f"Duplicate skill: {folder.name}")
            names.add(folder.name)
    require(names, "Empty marketplace")
    require(len(list(packages.rglob("SKILL.md"))) == len(names), "Unexpected nested SKILL.md")
    return files


def check_version(root, base, version):
    if not base or base == "0" * 40:
        return

    def git(*args):
        return subprocess.check_output(["git", *args], cwd=root, text=True).strip()

    if "VERSION" not in git("ls-tree", "--name-only", base, "--", "VERSION").splitlines():
        return
    previous = git("show", f"{base}:VERSION")
    changed = git("diff", "--name-only", base, "HEAD", "--", "plugins")
    require(tuple(map(int, version.split("."))) >= tuple(map(int, previous.split("."))),
            "VERSION must not decrease")
    require(not changed or version != previous, "Bump VERSION for plugin changes")


def sync(root, write=False, base=None):
    version = (root / "VERSION").read_text(encoding="utf-8").strip()
    require(SEMVER.fullmatch(version), "VERSION must be X.Y.Z")
    check_version(root, base, version)
    for path, data in generate(root, version).items():
        text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        if write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")
        else:
            require(path.is_file() and path.read_text(encoding="utf-8") == text,
                    f"Stale {path.relative_to(root)}. Run python3 scripts/catalog.py --write")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="sync versions and rebuild indexes")
    parser.add_argument("--base", help="base commit for release version checks")
    args = parser.parse_args()
    try:
        sync(ROOT, args.write, args.base)
    except (ValueError, OSError, KeyError, yaml.YAMLError) as error:
        sys.exit(str(error))
    print("Marketplace validation passed")
