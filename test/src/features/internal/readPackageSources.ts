import fs from "node:fs";
import path from "node:path";

import type { IPackageSourceFile } from "./IPackageSourceFile";
import { parsePackageSource } from "./parsePackageSource";
import { repositoryRoot } from "./repositoryRoot";

/*
 * Concurrent reads. Reading the 12,000 sources one at a time takes about five
 * times as long on Windows as 32 reads in flight.
 */
const READERS: number = 32;

/*
 * The sources are read and parsed once per process, so the structural cases
 * that read them all share one pass of about ten seconds.
 */
let reading: Promise<IPackageSourceFile[]> | undefined;

/**
 * Every `.ts` and `.tsx` source under `packages/<name>/src/`, public and
 * internal, parsed as `parsePackageSource` parses one.
 */
export function readPackageSources(): Promise<IPackageSourceFile[]> {
  reading ??= readAll();
  return reading;
}

async function readAll(): Promise<IPackageSourceFile[]> {
  const root: string = path.join(repositoryRoot(), "packages");
  const listed: [string, string][] = [];
  for (const pkg of await fs.promises.readdir(root)) {
    const src: string = path.join(root, pkg, "src");
    if (!fs.existsSync(src)) continue;
    const entries: string[] = await fs.promises.readdir(src, {
      recursive: true,
    });
    for (const entry of entries)
      if (/\.tsx?$/.test(entry) && !entry.endsWith(".d.ts"))
        listed.push([pkg, entry.split(path.sep).join("/")]);
  }
  const files: IPackageSourceFile[] = new Array(listed.length);
  let next: number = 0;
  async function reader(): Promise<void> {
    while (next < listed.length) {
      const index: number = next++;
      const [pkg, file] = listed[index]!;
      const text: string = await fs.promises.readFile(
        path.join(root, pkg, "src", file),
        "utf8",
      );
      files[index] = parsePackageSource(pkg, file, text);
    }
  }
  await Promise.all(Array.from({ length: READERS }, reader));
  return files;
}
