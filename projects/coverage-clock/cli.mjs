import engine from './engine.js';
const {analyze} = engine;
import {readFileSync} from 'node:fs';

try {
  const file = process.argv[2];
  if (!file || process.argv.length !== 3) throw Error('Usage: node cli.mjs <input.json | ->');
  const data = JSON.parse(readFileSync(file === '-' ? 0 : file, 'utf8'));
  const output = analyze(data);
  console.log(typeof output === 'string' ? output : JSON.stringify(output, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
