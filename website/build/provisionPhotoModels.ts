import fs from "node:fs";
import path from "node:path";

import type { IPhotoModelFile } from "../src/recovery/internal/photo-model/IPhotoModelFile";
import { verifyPhotoModelFile } from "../src/recovery/internal/photo-model/verifyPhotoModelFile";

/** One detector file or a rolling model validated against its reader. */
export interface IPhotoModelSource {
  /** Folder under the models root, with `/` separators; empty for the root. */
  folder: string;

  /** Only immutable files can reuse a local copy. */
  file: IPhotoModelFile | { name: string; validate(bytes: ArrayBuffer): Promise<void> };

  /** The address the file is downloaded from. */
  url: string;
}

/** A text file the folder keeps beside the pinned files. */
export interface IPhotoModelNotice {
  /** Path under the models root, with `/` separators. */
  path: string;

  /** The file's whole text. */
  text: string;
}

/** What one provisioning run changed. */
export interface IPhotoModelProvision {
  /** Paths downloaded and written, in source order. */
  fetched: string[];

  /** Paths of files removed because no source or notice names them, sorted. */
  removed: string[];
}

/**
 * Make a folder hold the current model, pinned files and one notice.
 *
 * Files and folders that no source or the notice names are removed first. A
 * file already holding its pinned bytes is kept without a download. Any other
 * is deleted, downloaded and checked against its pin before it is written, so
 * at every point the folder holds only verified pinned files and the notice.
 * Sources run in order, and the first failed download or mismatch stops the
 * run.
 *
 * @param root The models folder; it is created when missing.
 * @param sources Model files and their validation policies.
 * @param notice The text file written beside them.
 * @param download Fetch the bytes at an address.
 * @returns The paths downloaded and removed.
 * @throws {Error} When a download fails or its bytes differ from the pin.
 */
export async function provisionPhotoModels(
  root: string,
  sources: readonly IPhotoModelSource[],
  notice: IPhotoModelNotice,
  download: (url: string) => Promise<ArrayBuffer>,
): Promise<IPhotoModelProvision> {
  const kept: Set<string> = new Set([
    ...sources.map((source: IPhotoModelSource): string => pathOf(source)),
    notice.path,
  ]);
  const removed: string[] = [];
  prune(root, "", kept, removed);

  const fetched: string[] = [];
  for (const source of sources) {
    const relative: string = pathOf(source);
    const target: string = path.join(root, ...relative.split("/"));
    if ("sha256" in source.file && fs.existsSync(target)) {
      const present: ArrayBuffer = new Uint8Array(fs.readFileSync(target)).buffer;
      if (await verifyPhotoModelFile(source.file, present)) continue;
      fs.rmSync(target);
    }
    const bytes: ArrayBuffer = await download(source.url);
    if ("validate" in source.file) await source.file.validate(bytes);
    else if (!(await verifyPhotoModelFile(source.file, bytes)))
      throw new Error(
        `${relative} from ${source.url} differs from its pin of ${source.file.bytes} bytes and SHA-256 ${source.file.sha256}`,
      );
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
