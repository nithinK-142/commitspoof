#!/usr/bin/env node
'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {
  DEFAULTS, LIMITS, VALUE_OPTIONS, BOOLEAN_OPTIONS, HELP_OPTIONS, HELP,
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

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) return process.stdout.write(HELP);
  throw new Error('Project setup is incomplete.');
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`Error: ${error.message}\n\nRun with --help for usage.`);
    process.exitCode = 1;
  }
}
