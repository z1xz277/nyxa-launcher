import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
await mkdir(path.join(root, 'public/assets'), { recursive: true });
for (const file of ['nyxa-mark.svg', 'yosemite-night.jpg']) {
  await copyFile(path.join(root, '..', 'public/assets', file), path.join(root, 'public/assets', file));
}
