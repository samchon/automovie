import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import path from "node:path";

// Package two classic workers and a Node installer. The installer is self-contained
// so an application can provision static assets without installing a bundler.
async function main(): Promise<void> {
  const outdir: string = path.resolve(__dirname, "../lib/photo-assets");
  const installer: string = path.join(outdir, "install.cjs");
  const source: string = path.resolve(__dirname, "../src/internal/photo-runtime/package");
  await build({
    entryPoints: ["PhotoDetectorWorker.ts", "PhotoHairWorker.ts"].map(
      (file: string): string => path.join(source, file),
    ),
    bundle: true,
    format: "iife",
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
  if (process.argv[2] !== "--package")
    execFileSync(process.execPath, [installer, process.argv[2] ?? "public"], { stdio: "inherit" });
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
