#!/usr/bin/env node
'use strict';

const { generate, WORDLIST_SIZE } = require('../lib/index');
const pkg = require('../package.json');

function printHelp() {
  console.log(`diceware-pass-gen v${pkg.version}
Generate strong, memorable passphrases from the EFF large wordlist (${WORDLIST_SIZE} words).

USAGE:
  diceware-pass-gen [options]

OPTIONS:
  -w, --words <n>        Number of words (default: 6)
  -s, --separator <str>  Separator between words (default: "-")
  -c, --capitalize       Capitalize the first letter of each word
  -n, --number           Append a random digit at the end
  -C, --count <n>        Number of passphrases to generate (default: 1)
  -q, --quiet            Print only the passphrase(s), no entropy line
  -h, --help             Show this help
  -v, --version          Show version

EXAMPLES:
  diceware-pass-gen
  diceware-pass-gen -w 5 -s " " --capitalize
  diceware-pass-gen --words 7 --number --count 3 --quiet

Entropy is computed as words x log2(${WORDLIST_SIZE}) ~ 12.9 bits per word.
Randomness uses Node's crypto.randomBytes with rejection sampling (no modulo bias).

Learn how to create and store strong passwords:
  https://www.pwdfortress.com/en/tools/password-generator
`);
}

function parseArgs(argv) {
  const opts = {
    words: 6,
    separator: '-',
    capitalize: false,
    number: false,
    count: 1,
    quiet: false,
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '-w':
      case '--words':
        opts.words = parseInt(argv[++i], 10);
        break;
      case '-s':
      case '--separator':
        opts.separator = argv[++i];
        break;
      case '-c':
      case '--capitalize':
        opts.capitalize = true;
        break;
      case '-n':
      case '--number':
        opts.number = true;
        break;
      case '-C':
      case '--count':
        opts.count = parseInt(argv[++i], 10);
        break;
      case '-q':
      case '--quiet':
        opts.quiet = true;
        break;
      case '-h':
      case '--help':
        opts.help = true;
        break;
      case '-v':
      case '--version':
        opts.version = true;
        break;
      default:
        console.error(`Unknown option: ${a}`);
        console.error('Run "diceware-pass-gen --help" for usage.');
        process.exit(1);
    }
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.version) {
    console.log(pkg.version);
    return;
  }

  if (!Number.isInteger(opts.words) || opts.words < 1) {
    console.error('Error: --words must be a positive integer.');
    process.exit(1);
  }
  if (!Number.isInteger(opts.count) || opts.count < 1) {
    console.error('Error: --count must be a positive integer.');
    process.exit(1);
  }

  for (let i = 0; i < opts.count; i++) {
    const result = generate({
      words: opts.words,
      separator: opts.separator,
      capitalize: opts.capitalize,
      number: opts.number,
    });
    if (opts.quiet) {
      console.log(result.passphrase);
    } else {
      console.log(result.passphrase);
      console.log(`  entropy: ${result.entropyBits} bits (${result.words.length} words from ${result.wordlistSize}-word EFF list)`);
    }
  }
}

main();
