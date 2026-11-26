// Dogfooding: the repo obeys the limit it enforces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measure, HARD_LIMIT, TARGET } from '../skills/goal-prompt/scripts/check-length.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'skills', 'goal-prompt', 'scripts', 'check-length.mjs');
const EX = join(ROOT, 'examples');
const read = (p) => readFileSync(p, 'utf8');
const lf = (s) => s.replace(/\r\n?/g, '\n');

function meter(file) {
  const r = spawnSync(process.execPath, [SCRIPT, file], { encoding: 'utf8', windowsHide: true });
  return { code: r.status, out: lf(r.stdout) };
}

test('(a) SKILL.md, frontmatter included, is within the hard limit and the target', () => {
  const n = measure(read(join(ROOT, 'skills', 'goal-prompt', 'SKILL.md')));
  assert.ok(n <= HARD_LIMIT, `SKILL.md is ${n} chars, over the hard limit ${HARD_LIMIT}`);
  assert.ok(n <= TARGET, `SKILL.md is ${n} chars, over the target ${TARGET}`);
});

test('(a) SKILL.md frontmatter has the fields `npx skills` requires', () => {
  const fm = lf(read(join(ROOT, 'skills', 'goal-prompt', 'SKILL.md'))).match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(fm, 'missing YAML frontmatter');
  assert.match(fm[1], /^name: goal-prompt$/m);
  assert.match(fm[1], /^description: .{20,}$/m);
});

test('(b) dogfood prompt passes the gate and matches its saved meter output', () => {
  const file = join(EX, 'dogfood-goal.md');
  assert.match(read(file), /^\/goal\n/);
  const r = meter(file);
  assert.equal(r.code, 0);
  assert.equal(r.out, lf(read(join(EX, 'dogfood-goal.check.txt'))));
});

test('(c) every example prompt passes the gate and matches its saved output', () => {
  const prompts = readdirSync(EX).filter((f) => f.endsWith('-goal.md'));
  assert.ok(prompts.length >= 4, `expected >= 4 example prompts, found ${prompts}`);
  for (const f of prompts) {
    const r = meter(join(EX, f));
    assert.equal(r.code, 0, `${f}:\n${r.out}`);
    assert.equal(r.out, lf(read(join(EX, f.replace(/\.md$/, '.check.txt')))), `${f}: stale .check.txt`);
  }
});

test('(c) the > 4000 first pass fails the gate and its compressed version keeps every requirement', () => {
  const pass1 = join(EX, 'long-goal-pass1.md');
  const r = meter(pass1);
  assert.equal(r.code, 1);
  assert.ok(measure(read(pass1)) > HARD_LIMIT);
  assert.equal(r.out, lf(read(join(EX, 'long-goal-pass1.check.txt'))));
  const reqs = JSON.parse(read(join(EX, 'long-requirements.json')));
  for (const f of ['long-goal-pass1.md', 'long-goal.md']) {
    const text = read(join(EX, f));
    const missing = reqs.filter((p) => !new RegExp(p).test(text));
    assert.deepEqual(missing, [], `${f} lost requirements`);
  }
});

test('(c) every /goal block in the README passes the gate', () => {
  const readme = lf(read(join(ROOT, 'README.md')));
  const blocks = [...readme.matchAll(/```[a-z]*\n(\/goal\n[\s\S]*?)```/g)].map((m) => m[1]);
  assert.ok(blocks.length >= 1, 'README has no /goal example');
  for (const b of blocks) {
    const n = measure(b);
    assert.ok(n > 0 && n <= TARGET, `README /goal block is ${n} chars`);
  }
});
