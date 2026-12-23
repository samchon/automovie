import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import path from "node:path";

import { prepareFaceAsset } from "../src/internal/photo-install/prepareFaceAsset";

// Package two module workers and a Node installer. The installer is self-contained
// so an application can provision static assets without installing a bundler.
// The package runs this file from its own directory.
async function main(): Promise<void> {
  const outdir: string = path.resolve("lib/photo-assets");
  const installer: string = path.join(outdir, "install.cjs");
  await build({
    entryPoints: {
      PhotoWorker: path.resolve("src/internal/photo-runtime/package/photoWorker.ts"),
      "PhotoHairWorker-v1": path.resolve("src/internal/photo-runtime/package/photoHairWorker.ts"),
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    legalComments: "inline",
    outdir,
  });
  await build({
    entryPoints: [path.resolve("src/internal/photo-install/photoModels.ts")],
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
