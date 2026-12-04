import { stat } from 'node:fs/promises';
import path from 'node:path';

export async function validateExecutablePath(
  executablePath: string,
  verify: boolean,
): Promise<string | null> {
  const executable = executablePath.trim();
  if (!executable) {
    return 'Select an executable in Settings → Launch before starting.';
  }

  if (!verify) {
    return process.platform === 'win32' && !/\.(exe|com)$/i.test(executable)
      ? 'Choose an .exe or .com file. Nyxa does not run scripts through a shell.'
      : null;
  }

  try {
    const details = await stat(executable);
    if (!details.isFile()) {
      return 'That path is a folder, not a file. Choose the executable itself.';
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return 'The selected executable no longer exists. Choose it again in Settings → Launch.';
    }
    return 'Nyxa could not access that file. Check its permissions and try again.';
  }

  if (process.platform === 'win32' && !/\.(exe|com)$/i.test(executable)) {
    return 'Choose an .exe or .com file. Nyxa does not run scripts through a shell.';
  }

  return null;
}

export async function validateWorkingDirectory(
  executablePath: string,
  workingDirectory: string,
): Promise<string | null> {
  const configured = workingDirectory.trim();
  if (!configured) {
    return null;
  }

  try {
    const details = await stat(configured);
    if (!details.isDirectory()) {
      return 'The working directory must be a folder.';
    }
    return null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return 'The working directory no longer exists. Choose an existing folder.';
    }
    return 'Nyxa could not access the working directory. Check its permissions.';
  }
}

export function defaultWorkingDirectory(executablePath: string): string {
  return path.dirname(executablePath.trim());
}
