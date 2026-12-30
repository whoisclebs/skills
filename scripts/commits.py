"""Use the same Conventional Commit header policy in Git hooks and CI."""

import argparse
from pathlib import Path
import re
import subprocess
import sys

HEADER = re.compile(
    r"(?:build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)"
    r"(?:\([a-z0-9][a-z0-9._/-]*\))?!?: \S(?:.*\S)?"
)
ZERO = {"0" * 40, "0" * 64}


def check_title(title: str, source: str = "title") -> None:
    if not HEADER.fullmatch(title) or len(title) > 100 or title.endswith("."):
        sys.exit(
            f"Invalid {source}. Use type(scope)!: description, e.g. feat(git): add a skill\n"
            "Scope and ! are optional. Maximum 100 characters, no final period.\n"
            "Types: build, chore, ci, docs, feat, fix, perf, refactor, revert, style, test"
        )


def resolve(ref: str) -> str:
    return subprocess.check_output(
        ["git", "rev-parse", "--verify", "--end-of-options", ref + "^{commit}"],
        text=True,
    ).strip()


def check_range(base: str, head: str) -> None:
    # Include all ancestors for new refs and both parents' histories for merges.
    tip = resolve(head)
    revisions = tip if base in ZERO else f"{resolve(base)}..{tip}"
    data = subprocess.check_output(
        ["git", "log", "-z", "--no-show-signature", "--format=%H%x00%B", revisions, "--"]
    )
    # %s would fold extra lines into the subject. Use the first line of %B.
    fields = iter(data.decode("utf-8", errors="replace").split("\0"))
    for sha, message in zip(fields, fields):
        check_title(message.partition("\n")[0], f"commit {sha[:12]}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("title").add_argument("subject")
    commits = commands.add_parser("range")
    commits.add_argument("base")
    commits.add_argument("head")
    commands.add_parser("commit-msg").add_argument("file", type=Path)
    commands.add_parser("pre-push")
    args = parser.parse_args()

    if args.command == "title":
        check_title(args.subject)
    elif args.command == "range":
        check_range(args.base, args.head)
    elif args.command == "commit-msg":
        check_title(args.file.read_text(encoding="utf-8").partition("\n")[0])
    else:
        for update in sys.stdin:
            _, local_oid, _, remote_oid = update.split()
            if local_oid not in ZERO:  # Deletions introduce no commits.
                check_range(remote_oid, local_oid)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        sys.exit(f"Git could not verify this history. Fetch missing commits first. ({error.returncode})")
