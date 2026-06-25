'use strict';

// Minimal zero-dependency test runner.
const assert = require('assert');
const { execFileSync } = require('child_process');
const path = require('path');
const {
  generate,
  entropyBits,
  secureRandomInt,
  WORDLIST,
  WORDLIST_SIZE,
} = require('../lib/index');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test('wordlist has exactly 7776 unique words', () => {
  assert.strictEqual(WORDLIST_SIZE, 7776);
  assert.strictEqual(WORDLIST.length, 7776);
  assert.strictEqual(new Set(WORDLIST).size, 7776);
});

test('entropyBits matches words * log2(7776)', () => {
  const perWord = Math.log2(7776); // ~12.925
  assert.ok(Math.abs(entropyBits(6) - 6 * perWord) < 1e-9);
  assert.ok(Math.abs(entropyBits(1) - perWord) < 1e-9);
});

test('default generate returns 6 words and ~77.5 bits', () => {
  const r = generate();
  assert.strictEqual(r.words.length, 6);
  // 6 * log2(7776) = 77.5489...
  assert.ok(r.entropyBits > 77 && r.entropyBits < 78, `got ${r.entropyBits}`);
  assert.strictEqual(r.passphrase, r.words.join('-'));
  r.words.forEach((w) => assert.ok(WORDLIST.includes(w)));
});

test('separator option is honored', () => {
  const r = generate({ words: 4, separator: '_' });
  assert.strictEqual(r.passphrase.split('_').length, 4);
});

test('capitalize option capitalizes each word', () => {
  const r = generate({ words: 3, capitalize: true });
  r.words.forEach((w) => assert.strictEqual(w[0], w[0].toUpperCase()));
});

test('number option appends a digit and adds log2(10) bits', () => {
  const base = entropyBits(5);
  const r = generate({ words: 5, number: true });
  const last = r.passphrase.split('-').pop();
  assert.ok(/^[0-9]$/.test(last));
  assert.ok(Math.abs(r.entropyBits - (base + Math.log2(10))) < 0.01);
});

test('secureRandomInt stays in range and is roughly uniform', () => {
  const max = 6;
  const counts = new Array(max).fill(0);
  const N = 60000;
  for (let i = 0; i < N; i++) {
    const v = secureRandomInt(max);
    assert.ok(v >= 0 && v < max);
    counts[v]++;
  }
  // Each bucket should be within +/-15% of N/max (loose sanity check).
  const expected = N / max;
  counts.forEach((c) => {
    assert.ok(Math.abs(c - expected) < expected * 0.15, `bucket off: ${c} vs ${expected}`);
  });
});

test('secureRandomInt rejects invalid input', () => {
  assert.throws(() => secureRandomInt(0));
  assert.throws(() => secureRandomInt(-1));
  assert.throws(() => secureRandomInt(2.5));
});

test('generate rejects invalid word counts', () => {
  assert.throws(() => generate({ words: 0 }));
  assert.throws(() => generate({ words: -3 }));
});

test('CLI runs and prints a passphrase with entropy line', () => {
  const out = execFileSync('node', [path.join(__dirname, '..', 'bin', 'cli.js'), '-w', '5'], {
    encoding: 'utf8',
  });
  const lines = out.trim().split('\n');
  assert.strictEqual(lines[0].split('-').length, 5);
  assert.ok(/entropy: .* bits/.test(lines[1]));
});

test('CLI --quiet prints only the passphrase', () => {
  const out = execFileSync('node', [path.join(__dirname, '..', 'bin', 'cli.js'), '-w', '4', '-q'], {
    encoding: 'utf8',
  });
  assert.strictEqual(out.trim().split('\n').length, 1);
  assert.strictEqual(out.trim().split('-').length, 4);
});

console.log(`\n${passed} tests passed.`);
