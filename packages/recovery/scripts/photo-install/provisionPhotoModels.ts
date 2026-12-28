import type { IPhotoModelSource } from "./IPhotoModelSource";
export type { IPhotoModelSource } from "./IPhotoModelSource";
import type { IPhotoModelNotice } from "./IPhotoModelNotice";
export type { IPhotoModelNotice } from "./IPhotoModelNotice";
import type { IPhotoModelProvision } from "./IPhotoModelProvision";
export type { IPhotoModelProvision } from "./IPhotoModelProvision";

import fs from "node:fs";
import path from "node:path";

/**
 * Make a folder hold the current model, pinned files and one notice.
 *
 * Exclusive mode prunes files outside the manifest. Preserve every pinned
 * file that still matches and validate replacements before writing them.
 * Sources run in order, and the first failed download or mismatch stops the
 * run.
 *
 * @param root The models folder; it is created when missing.
 * @param sources Model files and their validation policies.
 * @param notice The text file written beside them.
 * @param download Fetch the bytes at an address.
 * @param verifyPhotoModelFile Check a pinned file against its length and digest.
 * @param exclusive Prune obsolete files only when the caller owns the whole folder.
 * @returns The paths downloaded and removed.
 * @throws {Error} When a download fails or its bytes differ from the pin.
 */
export async function provisionPhotoModels(
  root: string,
  sources: readonly IPhotoModelSource[],
  notice: IPhotoModelNotice,
  download: (url: string) => Promise<ArrayBuffer>,
  verifyPhotoModelFile: (
    file: Extract<IPhotoModelSource["file"], { sha256: string }>,
    bytes: ArrayBuffer,
  ) => Promise<boolean>,
  exclusive: boolean = true,
): Promise<IPhotoModelProvision> {
  const kept: Set<string> = new Set([
    ...sources.map((source: IPhotoModelSource): string => pathOf(source)),
    notice.path,
  ]);
  const removed: string[] = [];
  if (exclusive) prune(root, "", kept, removed);

  const fetched: string[] = [];
  for (const source of sources) {
    const relative: string = pathOf(source);
    const target: string = path.join(root, ...relative.split("/"));
    if ("sha256" in source.file && fs.existsSync(target)) {
      const present: ArrayBuffer = new Uint8Array(
        fs.readFileSync(target),
      ).buffer;
      if (await verifyPhotoModelFile(source.file, present)) {
        await source.file.validate?.(present);
        continue;
      }
      fs.rmSync(target);
    }
    const bytes: ArrayBuffer = source.read
      ? source.read()
      : await download(source.url);
    if (
      "sha256" in source.file &&
      !(await verifyPhotoModelFile(source.file, bytes))
    )
      throw new Error(
        `${relative} from ${source.url} differs from its pin of ${source.file.bytes} bytes and SHA-256 ${source.file.sha256}`,
      );
    await source.file.validate?.(bytes);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, new Uint8Array(bytes));
    fetched.push(relative);
  }

  const written: string = path.join(root, ...notice.path.split("/"));
  fs.mkdirSync(path.dirname(written), { recursive: true });
  fs.writeFileSync(written, notice.text);
  return { fetched, removed };
}

/** The source's path under the models root. */
function pathOf(source: IPhotoModelSource): string {
  return path.posix.join(source.folder, source.file.name);
}

/** Remove the files under a folder that `kept` does not name, then empty folders. */
function prune(
  folder: string,
  prefix: string,
  kept: ReadonlySet<string>,
  removed: string[],
): void {
  if (!fs.existsSync(folder)) return;
  const entries: fs.Dirent[] = fs
    .readdirSync(folder, { withFileTypes: true })
    .sort((a: fs.Dirent, b: fs.Dirent): number => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const relative: string = prefix + entry.name;
    const full: string = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      prune(full, relative + "/", kept, removed);
      if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
    } else if (!kept.has(relative)) {
      fs.rmSync(full);
      removed.push(relative);
    }
  }
}
