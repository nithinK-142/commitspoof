#!/usr/bin/env node
'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {
  DEFAULTS, LIMITS, VALUE_OPTIONS, BOOLEAN_OPTIONS, HELP_OPTIONS,
  GIT_ENV_VARIABLES, COMMIT_HOUR, COMMIT_MESSAGE_PREFIX, PUSH_REF_PREFIX, HELP,
} = require('./constants');

function parseArgs(args) {
  const options = { ...DEFAULTS };
  const seen = new Set();

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (HELP_OPTIONS.includes(arg)) return { help: true };
    if (seen.has(arg)) throw new Error(`Option ${arg} was provided more than once.`);

    if (BOOLEAN_OPTIONS[arg]) {
      options[BOOLEAN_OPTIONS[arg]] = true;
    } else if (VALUE_OPTIONS[arg]) {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}.`);
      options[VALUE_OPTIONS[arg]] = value;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
    seen.add(arg);
  }

  const value = String(options.perDay);
  if (!/^\d+$/.test(value) || Number(value) < LIMITS.minCommitsPerDay || Number(value) > LIMITS.maxCommitsPerDay) {
    throw new Error(`--per-day must be between ${LIMITS.minCommitsPerDay} and ${LIMITS.maxCommitsPerDay}.`);
  }
  options.perDay = Number(value);
  return options;
}

function git(repo, args, env = {}) {
  const cleanEnv = { ...process.env };
  for (const key of GIT_ENV_VARIABLES) delete cleanEnv[key];
  Object.assign(cleanEnv, env);

  const result = spawnSync('git', ['-C', repo, ...args], {
    encoding: 'utf8', env: cleanEnv, maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error) throw new Error(`Could not run Git: ${result.error.message}`);
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || 'Git command failed').trim());
  return result.stdout.trim();
}

function checkRepo(input) {
  if (!input) throw new Error('--repo is required.');
  const requested = path.resolve(input);
  if (!fs.existsSync(requested)) throw new Error(`Repository directory does not exist: ${requested}`);
  const repo = fs.realpathSync(requested);
  if (!fs.statSync(repo).isDirectory()) throw new Error('--repo must be a directory.');
  if (fs.realpathSync(git(repo, ['rev-parse', '--show-toplevel'])) !== repo) {
    throw new Error('--repo must point to the repository root.');
  }
  git(repo, ['rev-parse', '--verify', 'HEAD']);
  if (!git(repo, ['branch', '--show-current'])) throw new Error('Target repository is in detached HEAD state.');
  if (git(repo, ['diff', '--cached', '--name-only'])) {
    throw new Error('Target repository has staged changes. Commit or unstage them first.');
  }
  return repo;
}

function checkIdentity(options) {
  for (const key of ['name', 'email']) {
    if (!options[key] || /[\r\n\0]/.test(options[key])) throw new Error(`--${key} is required.`);
    options[key] = options[key].trim();
    if (!options[key]) throw new Error(`--${key} is required.`);
  }
}

function identityEnv(options, date) {
  return {
    GIT_AUTHOR_NAME: options.name,
    GIT_AUTHOR_EMAIL: options.email,
    GIT_COMMITTER_NAME: options.name,
    GIT_COMMITTER_EMAIL: options.email,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_DATE: date,
  };
}

function parseDate(value, flag) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) throw new Error(`${flag} must use YYYY-MM-DD format.`);
  const [year, month, day] = value.split('-').map(Number);
  if (year === 0) throw new Error(`${flag} is not a valid date.`);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`${flag} is not a valid date.`);
  }
  return date;
}

function getDateRange(options) {
  const start = parseDate(options.start, '--start');
  const end = parseDate(options.end, '--end');
  if (end < start) throw new Error('--end must be on or after --start.');
  return { start, end };
}

function timestamp(day, minute) {
  const date = new Date(0);
  date.setFullYear(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  date.setHours(COMMIT_HOUR, minute, 0, 0);
  const offset = -date.getTimezoneOffset();
  const sign = offset < 0 ? '-' : '+';
  const pad = value => String(value).padStart(2, '0');
  const year = String(date.getFullYear()).padStart(4, '0');
  return `${year}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
    + `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
}

function createCommit(repo, options, date) {
  const message = `${COMMIT_MESSAGE_PREFIX} ${date.slice(0, 10)}`;
  git(repo, ['-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-m', message], identityEnv(options, date));
}


function getDefaultBranch(repo, remote) {
  if (!git(repo, ['remote']).split('\n').includes(remote)) throw new Error(`Remote not found: ${remote}`);
  const result = git(repo, ['ls-remote', '--symref', remote, 'HEAD']);
  const match = result.match(/^ref: refs\/heads\/(.+)\s+HEAD$/m);
  if (!match) throw new Error(`Could not find the default branch for '${remote}'.`);
  return match[1];
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) return process.stdout.write(HELP);
  checkIdentity(options);
  const { start, end } = getDateRange(options);
  const repo = checkRepo(options.repo);
  const branch = options.push ? getDefaultBranch(repo, options.remote) : null;
  const days = Math.floor((end - start) / 86400000) + 1;
  const total = days * options.perDay;
  console.log(`Target repository: ${repo}`);
  console.log(`Date range: ${options.start} to ${options.end}`);
  console.log(`Commits per day: ${options.perDay}`);
  console.log(`Planned commits: ${total}`);
  if (branch) console.log(`Push target: ${options.remote}/${branch}`);
  if (options.dryRun) return console.log('Dry run: no commits created.');
  let created = 0;
  for (let day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    for (let minute = 0; minute < options.perDay; minute += 1) {
      const date = timestamp(day, minute);
      createCommit(repo, options, date);
      created += 1;
      console.log(`[${created}/${total}] ${date}`);
    }
  }
  console.log(`Created ${created} commits.`);
  if (branch) {
    git(repo, ['push', options.remote, `HEAD:${PUSH_REF_PREFIX}${branch}`]);
    console.log(`Pushed to ${options.remote}/${branch}.`);
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`Error: ${error.message}\n\nRun with --help for usage.`);
    process.exitCode = 1;
  }
}
