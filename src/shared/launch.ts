export function parseLaunchArguments(input: string): string[] {
  const args: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let hasToken = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];

    if (char === '\\' && (next === '"' || next === "'" || next === '\\')) {
      current += next;
      hasToken = true;
      index += 1;
      continue;
    }

    if (quote) {
      if (char === quote) {
        quote = null;
      } else {
        current += char;
      }
      hasToken = true;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      hasToken = true;
      continue;
    }

    if (/\s/.test(char)) {
      if (hasToken) {
        args.push(current);
        current = '';
        hasToken = false;
      }
      continue;
    }

    current += char;
    hasToken = true;
  }

  if (quote) {
    throw new Error('Close the quoted value before launching.');
  }

  if (hasToken) {
    args.push(current);
  }

  return args;
}

export function getTargetName(executablePath: string): string {
  const trimmed = executablePath.trim();
  if (!trimmed) {
    return 'Your game';
  }

  const segments = trimmed.split(/[\\/]/);
  const fileName = segments.at(-1) || trimmed;
  const name = fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return name || 'Your game';
}
