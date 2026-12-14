import crypto from "node:crypto";

/** The domain separator and site-relative files for one cache identity. */
export interface IBakeDigest {
  prefix: string;
  files: ReadonlySet<string>;
}

/**
 * Read each name once per snapshot. Filtering the sorted union by membership
 * preserves each set's code-unit order and the framing of retained results.
 */
export function digestBakeFiles(
  groups: readonly IBakeDigest[],
  read: (name: string) => Buffer,
): string[] {
  const names: Set<string> = new Set();
  const hashes: crypto.Hash[] = groups.map(
    ({ prefix, files }: IBakeDigest): crypto.Hash => {
      for (const name of files) names.add(name);
      return crypto.createHash("sha256").update(prefix);
    },
  );
  const ordered: string[] = [...names].sort((a: string, b: string): number =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  for (const name of ordered) {
    const bytes: Buffer = read(name);
    const header: string = `${name}\0${bytes.byteLength}\0`;
    for (let index: number = 0; index < groups.length; ++index)
      if (groups[index]!.files.has(name)) hashes[index]!.update(header).update(bytes);
  }
  return hashes.map((hash: crypto.Hash): string => hash.digest("hex"));
}
