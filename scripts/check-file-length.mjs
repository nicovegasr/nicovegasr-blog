import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * ESLint's max-lines already holds TypeScript and Astro components to 500 lines; this holds
 * stylesheets to the same limit, counting non-blank lines like ESLint's skipBlankLines.
 */
const MAXIMUM_LINES_PER_FILE = 500;
const CHECKED_EXTENSIONS = ['.css'];

const checkedEntries = (await readdir('src', { recursive: true }))
  .filter((path) => CHECKED_EXTENSIONS.some((extension) => path.endsWith(extension)))
  .map((path) => join('src', path));

const countNonBlankLines = async (path) =>
  (await readFile(path, 'utf8')).split('\n').filter((line) => line.trim()).length;

const oversizedFiles = [];
for (const path of checkedEntries) {
  const lines = await countNonBlankLines(path);
  if (lines > MAXIMUM_LINES_PER_FILE) {
    oversizedFiles.push(`${path}: ${lines} lines (maximum ${MAXIMUM_LINES_PER_FILE})`);
  }
}

if (oversizedFiles.length > 0) {
  console.error(oversizedFiles.join('\n'));
  process.exitCode = 1;
}
