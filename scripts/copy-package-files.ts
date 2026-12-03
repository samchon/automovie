import { copyFileSync } from "node:fs";
import * as path from "node:path";

// pnpm runs prepack from the package that will own the archive.
const directory: string = process.cwd();
const root: string = path.resolve(import.meta.dirname, "..");

copy("LICENSE");

function copy(file: string): void {
  copyFileSync(path.join(root, file), path.join(directory, file));
}
