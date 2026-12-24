import { FORBIDDEN_FILE_CHARACTERS } from "./FORBIDDEN_FILE_CHARACTERS";
import { PORTABLE_NAME_BYTES } from "./PORTABLE_NAME_BYTES";
import { WINDOWS_DEVICE_NAME } from "./WINDOWS_DEVICE_NAME";
import { cutFileName } from "./cutFileName";
import { fileNameDigest } from "./fileNameDigest";

/**
 * A text of any script as one path component that every file system can write.
 *
 * Letters, digits, spaces and marks of every script stay. A run of forbidden
 * characters becomes one `_`, trailing dots and spaces go, a leading hyphen,
 * which a command would read as an option, becomes `_`, a device name gains a
 * leading `_`, and a long text is cut between graphemes. A text that had to
 * change ends in a digest of itself, so `a/b` and `a_b` stay two files. A text
 * that is already such a name is returned as it is, in normalization form C.
 *
 * `Hero` and `hero` stay as written and meet where the file system ignores
 * letter case. `portableFileNames` keeps the names of one folder apart there.
 *
 * @reference Sindre Sorhus, filenamify 7.0.0 (MIT):
 *   https://github.com/sindresorhus/filenamify/blob/v7.0.0/filenamify.js
 */
export function portableFileName(text: string): string {
  const normal: string = text.normalize("NFC");
  const replaced: string = normal
    .replace(FORBIDDEN_FILE_CHARACTERS, "_")
    .replace(/[. ]+$/u, "")
    .replace(/^-/u, "_");
  const named: string =
    replaced === "" || WINDOWS_DEVICE_NAME.test(replaced)
      ? `_${replaced}`
      : replaced;
  const name: string = cutFileName(named, PORTABLE_NAME_BYTES);
  return name === normal ? name : `${name}-${fileNameDigest(normal)}`;
}
