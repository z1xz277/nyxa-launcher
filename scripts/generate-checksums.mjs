import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { formatChecksums } from './lib/checksums.mjs';

const releaseDir = path.resolve(process.cwd(), process.argv[2] ?? 'release');
const files = (await readdir(releaseDir)).filter((file) => file.toLowerCase().endsWith('.exe')).sort();
const entries = await Promise.all(
  files.map(async (file) => {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(path.join(releaseDir, file))) {
      hash.update(chunk);
    }
    return { file, hash: hash.digest('hex') };
  }),
);
await writeFile(path.join(releaseDir, 'SHA256SUMS.txt'), formatChecksums(entries), 'utf8');
console.log(`Wrote checksums for ${entries.length} executable(s).`);
