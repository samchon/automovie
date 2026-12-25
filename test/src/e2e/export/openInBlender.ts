import path from "node:path";

import { observeReader } from "./observeReader";

/** Import a file with the stock settings and return what `inspect_blender.py` reports. */
export function openInBlender<T>(
  blender: string,
  file: string,
  args: readonly string[] = [],
): Promise<T> {
  return observeReader(
    blender,
    [
      "--background",
      "--factory-startup",
      "--disable-autoexec",
      "--python-exit-code",
      "1",
      "--python",
      path.join(__dirname, "inspect_blender.py"),
      "--",
      file,
      ...args,
    ],
    path.dirname(file),
  );
}
