import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { test } from 'node:test';

const run = (args) => spawnSync('bash', ['run.sh', ...args], { encoding: 'utf8', timeout: 20000 });
const SERVICES = ['dev identity provider', 'API', 'worker', 'newsroom', 'public web'];

test('run.sh is executable and has valid bash syntax', () => {
  accessSync('run.sh', constants.X_OK);
  const r = spawnSync('bash', ['-n', 'run.sh'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('help explains the commands and the order', () => {
  const r = run(['--help']);
  assert.equal(r.status, 0);
  for (const word of ['start', 'stop', 'status', 'logs', '--no-web', '--detach', 'identity provider -> API -> worker -> newsroom -> web']) {
    assert.ok(r.stdout.includes(word), `help should mention ${word}`);
  }
});

test('an unknown command fails with a clear message and starts nothing', () => {
  const r = run(['launch']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown command: launch/);
});

test('an unknown option to start fails before anything is started', () => {
  const r = run(['start', '--nope']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown option: --nope/);
});

test('status lists all five services', () => {
  const r = run(['status']);
  assert.equal(r.status, 0);
  for (const name of SERVICES) assert.ok(r.stdout.includes(name), `status should list ${name}`);
});

test('logs refuses a service name it does not know', () => {
  const r = run(['logs', 'nothing']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown service: nothing/);
});

test('the public site is told where the API is, unless mock content is asked for', async () => {
  const { readFileSync } = await import('node:fs');
  const script = readFileSync('run.sh', 'utf8');
  // apps/web does not read the root .env, so run.sh passes these to it; without them the site shows only mock content.
  assert.match(script, /FACTLENS_API_URL=\$\(env_get FACTLENS_API_URL "http:\/\/localhost:\$\(env_get API_PORT 4000\)"\)/);
  assert.match(script, /PUBLIC_SITE_URL=/);
  assert.match(script, /WEB_USE_API true/);
  assert.match(script, /"\$name" = "web"/);
});
