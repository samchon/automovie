import { fileNameDigest } from "./fileNameDigest";
import { portableFileName } from "./portableFileName";

/**
 * The file name of each text written to one folder, in the order of the texts.
 *
 * Two different texts never share a name, also where the file system ignores
 * letter case: every text whose name another one meets there ends in its
 * digest, whichever of them comes first. Equal texts share one name.
 */
export function portableFileNames(texts: readonly string[]): string[] {
  const meetings: Map<string, Set<string>> = new Map();
  for (const text of texts) {
    const key: string = portableFileName(text).toLowerCase();
    const met: Set<string> = meetings.get(key) ?? new Set();
    met.add(text.normalize("NFC"));
    meetings.set(key, met);
  }
  return texts.map((text: string): string => {
    const name: string = portableFileName(text);
    return meetings.get(name.toLowerCase())!.size === 1
      ? name
      : `${name}-${fileNameDigest(text.normalize("NFC"))}`;
  });
}
