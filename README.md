# commitspoof

A Git commit generator for building date-based contribution histories.

Make your contribution graph as green as you want.

## Requirements

- Node.js 18+
- Git

## Usage

```bash
node index.js --repo ../target-repo-dir --start YYYY-MM-DD --end YYYY-MM-DD \
  --per-day 5 --name "Your Name" --email you@example.com
```

Preview without creating commits:

```bash
node index.js --repo ../target-repo-dir --start YYYY-MM-DD --end YYYY-MM-DD \
  --name "Your Name" --email you@example.com --dry-run
```

Push to the remote's advertised default branch:

```bash
node index.js --repo ../target-repo-dir --start YYYY-MM-DD --end YYYY-MM-DD \
  --name "Your Name" --email you@example.com --push
```

Push is opt-in. The CLI uses the target repository's configured remote and authentication. It never force-pushes.

## Options

| Option | Description |
| --- | --- |
| `--repo` | Existing target repository root |
| `--start` / `--end` | Inclusive date range (`YYYY-MM-DD`) |
| `--per-day` | Commits per day: 1–20 (default: 1) |
| `--name` / `--email` | Required author and committer identity |
| `--remote` | Push remote (default: `origin`) |
| `--dry-run` | Preview without committing |
| `--push` | Push to the remote's default branch |
| `--help` | Show help |

The target must be an existing Git repository with an initial commit and a clean index. Both identity options are required. Global Git identity is never used or changed. Unstaged and untracked files remain untouched.

Commits are empty. No target files are created, modified, staged, or updated. Timestamps use local noon, one minute apart per day. The daily limit is 20; there is no total commit limit.
