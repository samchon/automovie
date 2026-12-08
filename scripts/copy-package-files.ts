import { copyFileSync } from "node:fs";
import * as path from "node:path";

// pnpm runs prepack from the package that will own the archive. Each argument
// names another root file to copy, such as the README a package shares.
const directory: string = process.cwd();
const root: string = path.resolve(import.meta.dirname, "..");

copy("LICENSE");
for (const file of process.argv.slice(2)) copy(file);

function copy(file: string): void {
  copyFileSync(path.join(root, file), path.join(directory, file));
}
