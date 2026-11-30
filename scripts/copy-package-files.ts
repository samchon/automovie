import { copyFileSync, readFileSync } from "node:fs";
import * as path from "node:path";

interface IPackageManifest {
  name: string;
}

// pnpm runs prepack from the package that will own the archive.
const directory: string = process.cwd();
const root: string = path.resolve(import.meta.dirname, "..");
const manifest: IPackageManifest = JSON.parse(
  readFileSync(path.join(directory, "package.json"), "utf8"),
) as IPackageManifest;

copy("LICENSE");
if (manifest.name === "automovie") copy("README.md");

function copy(file: string): void {
  copyFileSync(path.join(root, file), path.join(directory, file));
}
