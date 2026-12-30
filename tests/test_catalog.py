import shutil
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
