// Rebuilds the extra accepted-guess list inside index.html.
//
// Answers stay in the hand-picked WORDS array. This script only widens what a player may type.
// Source: the `wordlist-english` package (SCOWL word lists by Kevin Atkinson), frequency levels
// 10 to 60, all spelling variants, so both "COLOR" and "COLOUR"-style five-letter words pass.
// Level 70 and above are left out: they are mostly words few players would know.
// Licence notice: see THIRD-PARTY-NOTICES.md.
//
// Run: npm run build:guesses
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const sourceDir = dirname(require.resolve('wordlist-english/package.json'));

const LEVELS = [10, 20, 35, 40, 50, 55, 60];
const VARIANTS = ['english', 'american', 'australian', 'british', 'canadian'];
const START = '/* guess-list:start */';
const END = '/* guess-list:end */';

const found = new Set();
for (const level of LEVELS) {
  for (const variant of VARIANTS) {
    let words;
    try {
      words = JSON.parse(readFileSync(join(sourceDir, `${variant}-words-${level}.json`), 'utf8'));
    } catch {
      continue; // not every variant has every level
    }
    for (const word of words) if (/^[a-z]{5}$/.test(word)) found.add(word.toUpperCase());
  }
}

const htmlPath = join(root, 'index.html');
const html = readFileSync(htmlPath, 'utf8');
const answersBlock = html.match(/const WORDS = \[([\s\S]*?)\];/);
if (!answersBlock) throw new Error('WORDS array not found in index.html');
const answers = new Set(answersBlock[1].match(/[A-Z]{5}/g));

const extra = [...found].filter((word) => !answers.has(word)).sort();
const from = html.indexOf(START);
const to = html.indexOf(END);
if (from < 0 || to < 0 || to < from) throw new Error('guess-list markers not found in index.html');

const next = `${html.slice(0, from)}${START}'${extra.join('')}'${html.slice(to)}`;
writeFileSync(htmlPath, next);
console.log(`answers ${answers.size}, extra guesses ${extra.length}, accepted in total ${answers.size + extra.length}`);
