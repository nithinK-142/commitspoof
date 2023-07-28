# commitspoof

A Git commit generator for building date-based contribution histories.

Make your contribution graph as green as you want.

## Requirements

- Node.js 18+
- Git

## Usage

```bash
node index.js --repo ../target-repo-dir --start YYYY-MM-DD --end YYYY-MM-DD \\
  --per-day 5 --name "Your Name" --email you@example.com
```
