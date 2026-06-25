'use strict';

const crypto = require('crypto');
const WORDLIST = require('./wordlist');

const WORDLIST_SIZE = WORDLIST.length; // 7776 (EFF large wordlist)

/**
 * Return a cryptographically secure random integer in [0, max)
 * using rejection sampling to avoid modulo bias.
 * @param {number} max - exclusive upper bound (must be > 0)
 * @returns {number}
 */
function secureRandomInt(max) {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError('max must be a positive integer');
  }
  // Smallest number of bytes that can represent (max - 1).
  const bytesNeeded = Math.ceil(Math.log2(max) / 8) || 1;
  const range = 2 ** (8 * bytesNeeded);
  // Largest multiple of `max` that fits in `range`; values at or above are rejected.
  const limit = range - (range % max);
  let value;
  do {
    value = 0;
    const buf = crypto.randomBytes(bytesNeeded);
    for (let i = 0; i < bytesNeeded; i++) {
      value = value * 256 + buf[i];
    }
  } while (value >= limit);
  return value % max;
}

/**
 * Entropy in bits for a passphrase drawn uniformly from a wordlist.
 * Each word contributes log2(wordlistSize) bits.
 * @param {number} wordCount
 * @param {number} [wordlistSize=WORDLIST_SIZE]
 * @returns {number} entropy in bits
 */
function entropyBits(wordCount, wordlistSize = WORDLIST_SIZE) {
  if (!Number.isInteger(wordCount) || wordCount <= 0) {
    throw new RangeError('wordCount must be a positive integer');
  }
  return wordCount * Math.log2(wordlistSize);
}

/**
 * Generate a diceware passphrase from the EFF large wordlist.
 * @param {object} [opts]
 * @param {number} [opts.words=6]       - number of words
 * @param {string} [opts.separator='-'] - string between words
 * @param {boolean}[opts.capitalize=false] - capitalize the first letter of each word
 * @param {boolean}[opts.number=false]  - append a random digit (0-9) at the end
 * @returns {{ passphrase: string, words: string[], entropyBits: number, wordlistSize: number }}
 */
function generate(opts = {}) {
  const {
    words = 6,
    separator = '-',
    capitalize = false,
    number = false,
  } = opts;

  if (!Number.isInteger(words) || words < 1) {
    throw new RangeError('words must be a positive integer');
  }
  if (typeof separator !== 'string') {
    throw new TypeError('separator must be a string');
  }

  const picked = [];
  for (let i = 0; i < words; i++) {
    let w = WORDLIST[secureRandomInt(WORDLIST_SIZE)];
    if (capitalize) w = w.charAt(0).toUpperCase() + w.slice(1);
    picked.push(w);
  }

  let passphrase = picked.join(separator);
  let bits = entropyBits(words);

  if (number) {
    const digit = secureRandomInt(10);
    passphrase += separator + digit;
    bits += Math.log2(10); // one extra uniform digit
  }

  return {
    passphrase,
    words: picked,
    entropyBits: Math.round(bits * 100) / 100,
    wordlistSize: WORDLIST_SIZE,
  };
}

module.exports = {
  generate,
  entropyBits,
  secureRandomInt,
  WORDLIST,
  WORDLIST_SIZE,
};
