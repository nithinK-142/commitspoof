'use strict';

const DEFAULTS = { perDay: 1, remote: 'origin' };
const LIMITS = { minCommitsPerDay: 1, maxCommitsPerDay: 20 };

const VALUE_OPTIONS = {
  '--repo': 'repo',
  '--start': 'start',
  '--end': 'end',
  '--per-day': 'perDay',
  '--name': 'name',
  '--email': 'email',
  '--remote': 'remote',
};

const BOOLEAN_OPTIONS = { '--push': 'push', '--dry-run': 'dryRun' };
const HELP_OPTIONS = ['--help', '-h'];
const GIT_ENV_VARIABLES = [
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_PREFIX',
  'GIT_CEILING_DIRECTORIES', 'GIT_NAMESPACE', 'GIT_AUTHOR_NAME',
  'GIT_AUTHOR_EMAIL', 'GIT_AUTHOR_DATE', 'GIT_COMMITTER_NAME',
  'GIT_COMMITTER_EMAIL', 'GIT_COMMITTER_DATE', 'GIT_CONFIG_COUNT',
  'GIT_CONFIG_PARAMETERS',
];

const COMMIT_HOUR = 12;
const COMMIT_MESSAGE_PREFIX = 'chore: activity';
const PUSH_REF_PREFIX = 'refs/heads/';

const HELP = `commitspoof

A Git commit generator for building date-based contribution histories.
Make your contribution graph as green as you want.

Usage:
  node index.js --repo <directory> --start <YYYY-MM-DD> --end <YYYY-MM-DD> --name <name> --email <email> [options]

Options:
  --repo <directory>  Existing target repository root
  --start <date>      First date (inclusive)
  --end <date>        Last date (inclusive)
  --per-day <number>  Commits per day (1-20, default: 1)
  --name <name>       Commit author and committer name
  --email <email>     Commit author and committer email
  --remote <name>     Push remote (default: origin)
  --push              Push to the remote's default branch
  --dry-run           Preview without committing
  -h, --help          Show this help
`;

module.exports = {
  DEFAULTS, LIMITS, VALUE_OPTIONS, BOOLEAN_OPTIONS, HELP_OPTIONS,
  GIT_ENV_VARIABLES, COMMIT_HOUR, COMMIT_MESSAGE_PREFIX,
  PUSH_REF_PREFIX, HELP,
};
