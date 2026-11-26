#!/usr/bin/env node
// Length gate for /goal prompts. Zero dependencies, Node >= 18.
//
// Usage:
//   node check-length.mjs [--copy] [--limit N] [--target N] [file]
//   cat prompt.txt | node check-length.mjs [--copy]
//
// Counting rule (mirrors Claude Code, see README "Where the limit comes from"):
//   Claude Code runs `condition = args.trim()` and rejects `condition.length > 4000`.
//   JavaScript `String.length` counts UTF-16 code units, so a non-BMP emoji such as
//   U+1F680 counts 2, an accented letter in NFC form counts 1, a ZWJ emoji sequence
//   counts every unit it contains. We count the same way on the exact text that is
//   pasted, after CRLF -> LF and trim, but INCLUDING the leading `/goal` line, so the
//   gate is never looser than Claude Code.
//
// Exit codes: 0 = within the hard limit, 1 = over the hard limit, 2 = usage error / empty input.
// --copy copies the measured text to the clipboard only when the exit code is 0.
// GOAL_PROMPT_CLIPBOARD_FILE=<path> writes the copy to that file instead (used by tests).

import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const HARD_LIMIT = 4000;
export const TARGET = 3800;
const SECTION_RE = /^(Goal|Output|Acceptance|Limits):/;

/** CRLF/CR -> LF, then trim, exactly the text that will be pasted. */
export function normalize(text) {
  return String(text).replace(/\r\n?/g, '\n').trim();
}

/** Length as Claude Code measures it: UTF-16 code units. */
export function measure(text) {
  return normalize(text).length;
}

/** Splits a normalized prompt into the /goal header, the four sections and anything else. */
export function sections(text) {
  const out = [];
  let current = null;
  const lines = normalize(text).split('\n');
  lines.forEach((line, i) => {
    const m = line.match(SECTION_RE);
    let name = null;
    if (i === 0 && line.trim().startsWith('/goal')) name = '/goal';
    else if (m) name = m[1];
    else if (!current) name = '(preamble)';
    if (name) {
      current = { name, chars: 0 };
      out.push(current);
    }
    // +1 for the newline that ends every line except the last one.
    current.chars += line.length + (i < lines.length - 1 ? 1 : 0);
  });
  return out;
}

export function check(text, { limit = HARD_LIMIT, target = TARGET } = {}) {
  const normalized = normalize(text);
  const total = normalized.length;
  const codePoints = [...normalized].length;
  let status;
  if (total === 0) status = 'EMPTY';
  else if (total > limit) status = 'FAIL';
  else if (total > target) status = 'WARN';
  else status = 'OK';
  return { normalized, total, codePoints, limit, target, status, sections: sections(normalized) };
}

export function format(result) {
  const { total, codePoints, limit, target, status } = result;
  const rows = result.total === 0 ? [] : result.sections;
  const width = Math.max(12, ...rows.map((s) => s.name.length + 2));
  const lines = ['goal-prompt length check (UTF-16 code units, CRLF->LF, trimmed, /goal line included)'];
  for (const s of rows) lines.push(`  ${s.name.padEnd(width)}${String(s.chars).padStart(5)}`);
  lines.push(`  ${'total'.padEnd(width)}${String(total).padStart(5)} / ${limit} (target ${target})`);
  if (codePoints !== total) lines.push(`  note: ${codePoints} code points; surrogate pairs count 2 each`);
  const verdict = {
    OK: `OK: ${total} <= ${target}`,
    WARN: `WARN: ${total} is over the target ${target} but within the hard limit ${limit}`,
    FAIL: `FAIL: ${total} > ${limit}, over by ${total - limit}. Compress before pasting.`,
    EMPTY: 'FAIL: empty input',
  }[status];
  lines.push(verdict);
  return lines.join('\n');
}

export function copyToClipboard(text, env = process.env) {
  if (env.GOAL_PROMPT_CLIPBOARD_FILE) {
    writeFileSync(env.GOAL_PROMPT_CLIPBOARD_FILE, text, 'utf8');
    return true;
  }
  const opts = { input: text, windowsHide: true, encoding: 'utf8' };
  const attempts = [];
  if (process.platform === 'win32') {
    // Base64 avoids every console code-page and quoting problem in PowerShell 5.1.
    const b64 = Buffer.from(text, 'utf8').toString('base64');
    const ps = `Set-Clipboard -Value ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${b64}')))`;
    attempts.push(['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true }]);
  } else if (process.platform === 'darwin') {
    attempts.push(['pbcopy', [], { ...opts, env: { ...env, LANG: env.LANG || 'en_US.UTF-8' } }]);
  } else {
    attempts.push(['wl-copy', [], opts], ['xclip', ['-selection', 'clipboard'], opts], ['xsel', ['--clipboard', '--input'], opts]);
  }
  for (const [cmd, args, o] of attempts) {
    const r = spawnSync(cmd, args, o);
    if (!r.error && r.status === 0) return true;
  }
  return false;
}

function parseArgs(argv) {
  const opts = { copy: false, limit: HARD_LIMIT, target: TARGET, file: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--copy') opts.copy = true;
    else if (a === '--limit' || a === '--target') {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n <= 0) throw new Error(`${a} needs a positive integer`);
      opts[a.slice(2)] = n;
    } else if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '-' && !opts.file) opts.file = '-';
    else if (a.startsWith('-')) throw new Error(`unknown option ${a}`);
    else if (!opts.file) opts.file = a;
    else throw new Error('only one input file is allowed');
  }
  return opts;
}

export function main(argv = process.argv.slice(2), io = {}) {
  const stdout = io.stdout || ((s) => process.stdout.write(s + '\n'));
  const stderr = io.stderr || ((s) => process.stderr.write(s + '\n'));
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    stderr(`error: ${e.message}`);
    return 2;
  }
  if (opts.help) {
    stdout('usage: check-length.mjs [--copy] [--limit N] [--target N] [file|-]  (stdin when no file)');
    return 0;
  }
  let text;
  try {
    text = !opts.file || opts.file === '-' ? readFileSync(0, 'utf8') : readFileSync(opts.file, 'utf8');
  } catch (e) {
    stderr(`error: cannot read ${opts.file || 'stdin'}: ${e.message}`);
    return 2;
  }
  const result = check(text, opts);
  stdout(format(result));
  const code = result.status === 'EMPTY' ? 2 : result.status === 'FAIL' ? 1 : 0;
  if (opts.copy) {
    if (code !== 0) stdout('Not copied: the prompt did not pass the length check.');
    else if (copyToClipboard(result.normalized, io.env || process.env)) stdout(`Copied to clipboard (${result.total}/${result.limit}).`);
    else {
      stderr('error: no clipboard tool worked (powershell / pbcopy / wl-copy / xclip / xsel)');
      return 3;
    }
  }
  return code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
