import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import path from "node:path";

import { prepareFaceAsset } from "./prepareFaceAsset";

// Package two browser modules and a Node installer. The installer is self-contained
// so an application can provision static assets without installing a bundler.
async function main(): Promise<void> {
  const outdir: string = path.resolve(__dirname, "../lib/photo-assets");
  const installer: string = path.join(outdir, "install.cjs");
  const source: string = path.resolve(__dirname, "../src/internal/photo-runtime/package");
  await build({
    entryPoints: {
      PhotoWorker: path.join(__dirname, "photoWorker.ts"),
      PhotoHair: path.join(source, "detectPhotoHair.ts"),
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    legalComments: "inline",
    outdir,
  });
  await build({
    entryPoints: [path.join(__dirname, "photoModels.ts")],
    bundle: true,
    platform: "node",
    target: "node22",
    format: "cjs",
    outfile: installer,
  });
  await prepareFaceAsset(outdir);
  if (process.argv[2] !== "--package")
    execFileSync(process.execPath, [installer, process.argv[2] ?? "public"], { stdio: "inherit" });
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
