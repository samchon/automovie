import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import path from "node:path";

import { prepareFaceAsset } from "./prepareFaceAsset";

// Package two module workers and a Node installer. The installer is self-contained
// so an application can provision static assets without installing a bundler.
async function main(): Promise<void> {
  const outdir: string = path.resolve(__dirname, "../lib/photo-assets");
  const installer: string = path.join(outdir, "install.cjs");
  await build({
    entryPoints: {
      PhotoWorker: path.join(__dirname, "photoWorker.ts"),
      "PhotoHairWorker-v1": path.join(__dirname, "photoHairWorker.ts"),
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
