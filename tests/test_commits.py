"""Exercise the actual hooks against throwaway local Git repositories."""

from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class CommitTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.repo = Path(temp.name) / "work"
        self.repo.mkdir()
        self.target = str(Path(temp.name) / "target.git")
        shutil.copytree(ROOT / ".githooks", self.repo / ".githooks")
        (self.repo / "scripts").mkdir()
        shutil.copy(ROOT / "scripts/commits.py", self.repo / "scripts")
        self.git("init", "--bare", self.target)
        self.git("init", "-b", "main")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "commit.gpgSign", "false")
        self.git("config", "core.hooksPath", ".githooks")

    def command(self, *args, valid=True):
        result = subprocess.run(args, cwd=self.repo, text=True, capture_output=True)
        if valid:
            self.assertEqual(result.returncode, 0, result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0, args)
            self.assertIn("Invalid", result.stderr)
        return result.stdout.strip()

    def git(self, *args, **kwargs):
        return self.command("git", *args, **kwargs)

    def cli(self, *args, **kwargs):
        return self.command(sys.executable, "scripts/commits.py", *args, **kwargs)

    def test_headers(self):
        for title in ("feat: add skill", "fix(api/v2)!: change output", "chore(deps): bump action",
                      "docs: " + "x" * 94):
            self.cli("title", title)
        for title in ("", "wip", "add: a", "fix(): empty", "docs: ", "fix:  a", "fix: a.",
                      "feat: wrong\nline", "docs: " + "x" * 95):
            with self.subTest(title=title):
                self.cli("title", title, valid=False)

    def test_commit_and_new_branch_push(self):
        self.git("commit", "--allow-empty", "-m", "oops", valid=False)
        self.git("commit", "--allow-empty", "-m", "feat: create skill", "-m", "Long body.")
        self.git("branch", "good")
        self.git("commit", "--allow-empty", "--no-verify", "-m", "oops")
        self.git("commit", "--allow-empty", "-m", "docs: explain skill")
        self.cli("range", "0" * 40, "HEAD", valid=False)
        self.cli("range", "HEAD~1", "HEAD")
        self.git("push", self.target, "good", "main", valid=False)
        self.git("push", self.target, "good")
        self.git("push", self.target, ":good")

    def test_diverged_history_and_merge(self):
        self.git("commit", "--allow-empty", "-m", "chore: start")
        self.git("switch", "-c", "topic")
        self.git("commit", "--allow-empty", "-m", "feat: branch")
        self.git("switch", "main")
        self.git("commit", "--allow-empty", "-m", "fix: main")
        self.git("push", self.target, "main")
        self.cli("range", "main", "topic")
        self.git("merge", "--no-verify", "--no-ff", "-m", "Merge topic", "topic")
        self.git("push", self.target, "main", valid=False)
        self.git("commit", "--amend", "-m", "chore: merge topic", "--allow-empty")
        self.git("push", self.target, "main")
