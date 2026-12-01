#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { appServer } from './server.mjs';
import { parseArgs } from 'node:util';
import { maxRunBytes, readRun } from './verification.mjs';

const help = `Usage:
  release-desk serve [--port 8090]
  release-desk run --config <file> --build <name> --out <run.json>

Use node cli.mjs in place of release-desk from a source checkout.

Run a project's configured checks and write a Release Desk verification file.
Exit status 0 means required checks passed. Exit 2 means a required check failed
or was blocked. Setup or file errors exit 1. Import the file in Release Desk.`;

function checkExample(check) {
  return {
    id: check?.id, title: check?.title, required: check?.required === undefined ? true : check.required,
    result: 'blocked', exitCode: null, durationMs: 0, reason: 'Not started.',
  };
}

export function prepare(config, build, id, capturedAt) {
  if (!Array.isArray(config?.checks)) throw new Error('Add a checks array to the configuration.');
  const run = {
    format: 'release-desk-run', version: 1, id, capturedAt, build,
    project: config?.project, platform: config?.platform,
    checks: config.checks.map(checkExample),
  };
  readRun(JSON.stringify(run));
  const commands = config.checks.map(check => {
    const {command, cwd = '.', timeoutSeconds = 120} = check;
    if (!Array.isArray(command) || !command.length || command.length > 64 ||
        !command.every(value => typeof value === 'string' && value.length <= 4000 && !value.includes('\0')) ||
        !command[0].trim() || typeof cwd !== 'string' || !cwd ||
        !Number.isSafeInteger(timeoutSeconds) || timeoutSeconds < 1 || timeoutSeconds > 1800) {
      throw new Error('Invalid command, working directory, or timeout for ' + check.id + '.');
    }
    return {command, cwd, timeoutSeconds};
  });
  return {run, commands};
}

function runOne({command, directory, timeoutSeconds}, progress) {
  const started = performance.now();
  return new Promise(resolveResult => {
    let deadline;
    let finished = false;
    function finish(result, exitCode, reason) {
      if (finished) return;
      finished = true;
      clearTimeout(deadline);
      resolveResult({result, exitCode, reason, durationMs: Math.round(performance.now() - started)});
    }
    const group = process.platform !== 'win32';
    let child;
    try {
      child = spawn(command[0], command.slice(1), {
        cwd: directory, shell: false, detached: group, stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch {
      finish('blocked', null, 'The process could not start.');
      return;
    }
    child.stdout.pipe(progress, {end: false});
    child.stderr.pipe(progress, {end: false});
    child.on('error', error => {
      finish('blocked', null, error.code === 'ENOENT' ? 'The executable was not found.' : 'The process could not start.');
    });
    child.on('close', (code, signal) => {
      if (signal || code === null) finish('blocked', null, 'The process ended without an exit code.');
      else if (code === 0) finish('pass', 0, 'Command completed successfully.');
      else finish('fail', code, 'Command exited with code ' + code + '.');
    });
    deadline = setTimeout(() => {
      const reason = 'Timed out after ' + timeoutSeconds + ' seconds.';
      child.stdout.destroy();
      child.stderr.destroy();
      try {
        if (group && child.pid) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch {
        // A process that has just exited no longer needs a signal.
      }
      finish('blocked', null, reason);
    }, timeoutSeconds * 1000);
  });
}

function nested(root, candidate) {
  const path = relative(root, candidate);
  return path !== '..' && !path.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')) && !isAbsolute(path);
}

export async function execute(config, directory, build, progress = process.stderr) {
  const projectDirectory = await realpath(directory);
  const {run, commands} = prepare(config, build, randomUUID(), Date.now());
  // Validate every working directory before any check starts.
  const plan = await Promise.all(commands.map(async item => {
    const working = await realpath(resolve(projectDirectory, item.cwd));
    if (!nested(projectDirectory, working)) throw new Error('Check working directories must be inside the project.');
    return {...item, directory: working};
  }));
  for (const [index, command] of plan.entries()) {
    const check = run.checks[index];
    progress.write('\n[Release Desk] ' + check.title + '\n');
    Object.assign(check, await runOne(command, progress));
    progress.write('\n[Release Desk] ' + check.result + ' · ' + check.reason + '\n');
  }
  run.capturedAt = Date.now();
  return run;
}

async function serve(args) {
  const {values} = parseArgs({args, options: {port: {type: 'string', default: '8090'}}});
  const port = Number(values.port);
  if (!/^\d{1,5}$/.test(values.port) || port > 65535) throw new Error('Choose a port from 0 to 65535.');
  const server = appServer();
  await new Promise((resolveStart, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveStart);
  });
  console.log('Release Desk is ready at http://127.0.0.1:' + server.address().port + '/');
}

async function main(args) {
  if (!args.length || args[0] === '--help') { console.log(help); return; }
  if (args[0] === 'serve') { await serve(args.slice(1)); return; }
  if (args[0] !== 'run') throw new Error(help);
  const {values} = parseArgs({args: args.slice(1), options: {
    config: {type: 'string'}, build: {type: 'string'}, out: {type: 'string'},
  }});
  if (!values.config || !values.build || !values.out) throw new Error(help);
  const configPath = await realpath(values.config);
  const output = resolve(values.out);
  const actualParent = await realpath(dirname(output));
  if (resolve(actualParent, basename(output)) === configPath) throw new Error('Choose a report path other than the check configuration.');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const run = await execute(config, dirname(configPath), values.build);
  const contents = JSON.stringify(run, null, 2) + '\n';
  if (Buffer.byteLength(contents) > maxRunBytes) throw new Error('This verification file would exceed 512 KiB.');
  readRun(contents);
  const temporary = resolve(dirname(output), '.' + basename(output) + '.' + randomUUID() + '.tmp');
  try {
    await writeFile(temporary, contents, {flag: 'wx'});
    await rename(temporary, output);
  } finally {
    await unlink(temporary).catch(() => {});
  }
  console.log(output);
  if (run.checks.some(check => check.required && check.result !== 'pass')) process.exitCode = 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === await realpath(process.argv[1]).catch(() => resolve(process.argv[1]))) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
