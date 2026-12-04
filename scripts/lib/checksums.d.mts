export interface ChecksumEntry {
  file: string;
  hash: string;
}

export function formatChecksums(entries: ChecksumEntry[]): string;
