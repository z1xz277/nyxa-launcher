export function formatChecksums(entries) {
  const lines = entries
    .map(({ file, hash }) => {
      if (!/^[a-fA-F0-9]{64}$/.test(hash)) {
        throw new Error('SHA-256 hash must contain 64 hexadecimal characters.');
      }
      return `${hash.toLowerCase()}  ${file}`;
    })
    .sort((a, b) => a.localeCompare(b));
  return `${lines.join('\n')}\n`;
}
