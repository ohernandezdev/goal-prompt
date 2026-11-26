import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { measure, normalize, check, format, sections } from '../skills/goal-prompt/scripts/check-length.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'skills', 'goal-prompt', 'scripts', 'check-length.mjs');

// Temp files live under the OS temp dir and are removed after each run.
const TMP = mkdtempSync(join(tmpdir(), 'goal-prompt-test-'));
process.on('exit', () => rmSync(TMP, { recursive: true, force: true }));

function run(args, { input, env } = {}) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    input: input ?? '',
    encoding: 'utf8',
    windowsHide: true,
    env: { ...process.env, ...env },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

/** A prompt of exactly `n` UTF-16 code units, /goal line included. */
function promptOfLength(n) {
  const head = '/goal\nGoal: ';
  return head + 'x'.repeat(n - head.length);
}

test('boundaries: 3999 and 4000 pass, 4001 fails', () => {
  for (const [n, code] of [[3999, 0], [4000, 0], [4001, 1]]) {
    const text = promptOfLength(n);
    assert.equal(measure(text), n);
    const r = run([], { input: text });
    assert.equal(r.code, code, `length ${n}: ${r.out}`);
  }
  assert.match(run([], { input: promptOfLength(4001) }).out, /FAIL: 4001 > 4000, over by 1/);
  assert.match(run([], { input: promptOfLength(3801) }).out, /WARN: 3801 is over the target 3800/);
  assert.match(run([], { input: promptOfLength(3800) }).out, /OK: 3800 <= 3800/);
});

test('emoji count as UTF-16 code units (like String.length in Claude Code)', () => {
  assert.equal(measure('🚀'), 2); // U+1F680, one surrogate pair
  assert.equal(measure('👍🏽'), 4); // two surrogate pairs
  assert.equal(measure('👨‍👩‍👧'), 8); // 3 pairs + 2 ZWJ
  const r = check('/goal\nGoal: 🚀');
  assert.equal(r.total, 14);
  assert.equal(r.codePoints, 13);
  assert.match(format(r), /note: 13 code points; surrogate pairs count 2 each/);
  // 3999 units + one emoji = 4001 -> fails even though it is 4000 code points.
  const over = promptOfLength(3999).slice(0, -1) + '🚀';
  assert.equal(measure(over), 4000);
  assert.equal(run([], { input: over + 'x' }).code, 1);
});

test('accents count 1 each in NFC; the meter does not renormalize Unicode', () => {
  assert.equal(measure('canción ñandú'), 13);
  assert.equal(measure('canción'), 8); // decomposed: o + combining acute = 2 units, as pasted
});

test('CRLF and lone CR are normalized to LF before counting', () => {
  const lf = '/goal\nGoal: a\n\nOutput:\n- b';
  const crlf = lf.replace(/\n/g, '\r\n');
  assert.equal(normalize(crlf), lf);
  assert.equal(measure(crlf), measure(lf));
  assert.equal(measure(lf.replace(/\n/g, '\r')), lf.length);
});

test('surrounding whitespace is trimmed, as Claude Code does', () => {
  assert.equal(measure('\n\n  /goal\nGoal: a  \n\n'), '/goal\nGoal: a'.length);
});

test('empty and whitespace-only input exit 2', () => {
  for (const input of ['', '   \r\n\n']) {
    const r = run([], { input });
    assert.equal(r.code, 2);
    assert.match(r.out, /FAIL: empty input/);
  }
});

test('reads from a file, from stdin and from "-"', () => {
  const text = '/goal\nGoal: ship it\n\nAcceptance:\n- npm test exits 0\n';
  const file = join(TMP, 'p.md');
  writeFileSync(file, text);
  const a = run([file]);
  const b = run([], { input: text });
  const c = run(['-'], { input: text });
  assert.equal(a.code, 0);
  assert.equal(a.out, b.out);
  assert.equal(b.out, c.out);
  assert.match(a.out, new RegExp(`total\\s+${measure(text)} / 4000`));
});

test('bad arguments and missing files exit 2', () => {
  assert.equal(run(['--nope']).code, 2);
  assert.equal(run(['--limit', 'abc']).code, 2);
  assert.equal(run([join(TMP, 'missing.md')]).code, 2);
});

test('--copy does not copy when the check fails, copies exact text when it passes', () => {
  const clip = join(TMP, 'clipboard.txt');
  const env = { GOAL_PROMPT_CLIPBOARD_FILE: clip };
  rmSync(clip, { force: true });
  const bad = run(['--copy'], { input: promptOfLength(4001), env });
  assert.equal(bad.code, 1);
  assert.match(bad.out, /Not copied/);
  assert.equal(existsSync(clip), false);

  const good = '\r\n/goal\r\nGoal: café 🚀\r\n';
  const ok = run(['--copy'], { input: good, env });
  assert.equal(ok.code, 0);
  assert.match(ok.out, /Copied to clipboard \(19\/4000\)\./);
  assert.equal(readFileSync(clip, 'utf8'), '/goal\nGoal: café 🚀');
});

test('--copy does not copy empty input', () => {
  const clip = join(TMP, 'clip-empty.txt');
  const r = run(['--copy'], { input: '  ', env: { GOAL_PROMPT_CLIPBOARD_FILE: clip } });
  assert.equal(r.code, 2);
  assert.equal(existsSync(clip), false);
});

test('--limit and --target are configurable', () => {
  assert.equal(run(['--limit', '10'], { input: '/goal\nGoal: abcdef' }).code, 1);
  assert.match(run(['--target', '5'], { input: '/goal\nGoal: a' }).out, /WARN: 13 is over the target 5/);
});

test('per-section output: one row per section, sums to the total', () => {
  const text = [
    '/goal',
    'Goal: Build X.',
    '',
    'Output:',
    '- a',
    '',
    'Acceptance:',
    '- b',
    '',
    'Limits:',
    '- c',
  ].join('\n');
  const rows = sections(text);
  assert.deepEqual(rows.map((s) => s.name), ['/goal', 'Goal', 'Output', 'Acceptance', 'Limits']);
  assert.equal(rows.reduce((n, s) => n + s.chars, 0), text.length);
  assert.deepEqual(rows.map((s) => s.chars), [6, 16, 13, 17, 11]);
  const out = format(check(text));
  const expected = [
    'goal-prompt length check (UTF-16 code units, CRLF->LF, trimmed, /goal line included)',
    '  /goal           6',
    '  Goal           16',
    '  Output         13',
    '  Acceptance     17',
    '  Limits         11',
    '  total          63 / 4000 (target 3800)',
    'OK: 63 <= 3800',
  ].join('\n');
  assert.equal(out, expected);
});

test('text before the first section is reported as (preamble)', () => {
  assert.deepEqual(sections('hello\nGoal: x').map((s) => s.name), ['(preamble)', 'Goal']);
});
