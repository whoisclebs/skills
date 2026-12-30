import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from scripts.catalog import ROOT, sync


class CatalogTests(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        shutil.copytree(ROOT / "plugins", self.root / "plugins")
        shutil.copy(ROOT / "VERSION", self.root)
        self.skill = next(self.root.glob("plugins/*/skills/*/SKILL.md"))
        sync(self.root, write=True)

    def test_rebuild_and_detect_drift(self):
        sync(self.root)
        (self.root / "skills.sh.json").write_text("{}")
        with self.assertRaisesRegex(ValueError, "Stale"):
            sync(self.root)
        sync(self.root, write=True)
        sync(self.root)

    def test_invalid_skill(self):
        for header in ("name: wrong", "description: missing-name", "name: []",
                       f"name: {self.skill.parent.name}\ndescription: {'x' * 1025}"):
            with self.subTest(header=header), self.assertRaises(ValueError):
                self.skill.write_text(f"---\n{header}\n---\nBody")
                sync(self.root)

    def test_no_symlinks(self):
        (self.skill.parent / "linked").symlink_to(self.skill)
        with self.assertRaisesRegex(ValueError, "Symlink"):
            sync(self.root)

    def test_versions_must_match(self):
        (self.root / "VERSION").write_text("42.99.123")
        with self.assertRaisesRegex(ValueError, "Stale"):
            sync(self.root)
        sync(self.root, write=True)
        sync(self.root)
        (self.root / "VERSION").write_text("v1.2.3")
        with self.assertRaisesRegex(ValueError, "VERSION"):
            sync(self.root)

    def test_duplicate_name_across_plugins(self):
        other = self.root / "plugins/another-plugin"
        shutil.copytree(self.skill.parents[2], other)
        manifest = other / "plugin.json"
        manifest.write_text(manifest.read_text().replace(self.skill.parents[2].name, other.name))
        with self.assertRaisesRegex(ValueError, "Duplicate skill"):
            sync(self.root)

    def test_plugin_changes_require_a_version_bump(self):
        def git(*args):
            subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

        git("init", "-b", "main")
        git("config", "user.name", "Test")
        git("config", "user.email", "test@example.invalid")
        git("config", "commit.gpgSign", "false")
        git("add", ".")
        git("commit", "-m", "feat: add catalog")
        self.skill.write_text(self.skill.read_text() + "\nExtra instructions.\n")
        git("commit", "-am", "fix: revise instructions")
        with self.assertRaisesRegex(ValueError, "Bump VERSION"):
            sync(self.root, base="HEAD^")
        (self.root / "VERSION").write_text("0.0.0")
        with self.assertRaisesRegex(ValueError, "must not decrease"):
            sync(self.root, base="HEAD^")
        (self.root / "VERSION").write_text("42.99.123")
        sync(self.root, write=True, base="HEAD^")
