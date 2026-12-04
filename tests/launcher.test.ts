import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validateExecutablePath } from '../src/main/launcher';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

async function makeTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'nyxa-test-'));
  temporaryDirectories.push(directory);
  return directory;
}

describe('validateExecutablePath', () => {
  it('asks for an executable when the path is empty', async () => {
    expect(await validateExecutablePath('', true)).toMatch(/select an executable/i);
  });

  it('rejects a missing file', async () => {
    const directory = await makeTemporaryDirectory();
    const missing = path.join(directory, 'missing.exe');
    expect(await validateExecutablePath(missing, true)).toMatch(/no longer exists/i);
  });

  it('rejects a directory', async () => {
    const directory = await makeTemporaryDirectory();
    expect(await validateExecutablePath(directory, true)).toMatch(/not a file/i);
  });

  it('rejects scripts that would require a shell on Windows', async () => {
    const directory = await makeTemporaryDirectory();
    const script = path.join(directory, 'launch.cmd');
    await writeFile(script, '');
    expect(await validateExecutablePath(script, true)).toMatch(/\.exe or \.com/i);
  });

  it('accepts an existing executable file', async () => {
    const directory = await makeTemporaryDirectory();
    const executable = path.join(directory, process.platform === 'win32' ? 'game.exe' : 'game');
    await writeFile(executable, '');
    expect(await validateExecutablePath(executable, true)).toBeNull();
  });
});
