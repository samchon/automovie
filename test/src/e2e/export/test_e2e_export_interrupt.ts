import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { copyFile, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * Deliver a real signal to the isolated POSIX child while acquiring a
 * generation or finishing the synchronous writer. On Windows Node emulates
 * kill by unconditionally terminating the process, so emit the event there.
 */
export async function test_e2e_export_interrupt(): Promise<void> {
  const root: string = await mkdtemp(
    path.join(tmpdir(), "automovie-interrupt-"),
  );
  try {
    for (const name of ["exportSource.ts", "exportRequest.ts"])
      await copyFile(path.join(__dirname, name), path.join(root, name));
    await writeFile(path.join(root, "interrupt.mjs"), [
      'import { exportSource as base } from "./exportSource.ts";',
      'export { exportRequest } from "./exportRequest.ts";',
      "function interrupt() {",
      "  const name = process.env.AUTOMOVIE_TEST_SIGNAL;",
      '  if (process.platform === "win32") process.emit(name);',
      "  else process.kill(process.pid, name);",
      "}",
      "export const exportSource = { acquire(request) {",
      "  const generation = base.acquire(request);",
      '  const preview = process.env.AUTOMOVIE_TEST_PHASE === "preview";',
      "  if (preview) interrupt();",
      "  return { ...generation, release() {",
      "    generation.release();",
      '    process.stderr.write("released\\n");',
      "    if (!preview) interrupt();",
      "  } };",
      "} };",
    ].join("\n"));
    for (const phase of ["preview", "write"]) {
      for (const name of ["SIGINT", "SIGTERM"]) {
        const child: SpawnSyncReturns<string> = spawnSync(process.execPath, [
          "-e",
          [
            'const host = require("@automovie/host/executable");',
            "const root = process.argv[1];",
            'const args = ["node", "automovie", "export", "--module", "interrupt.mjs", ...process.argv.slice(2)];',
            "host.run(args, root, root).then(code => { process.exitCode = code; });",
          ].join("\n"),
          root, ...(phase === "preview" ? ["--preview"] : ["--out", "delivery"]),
        ], {
          cwd: __dirname, encoding: "utf8", timeout: 30000, killSignal: "SIGKILL", maxBuffer: 256 * 1024,
          env: { ...process.env, AUTOMOVIE_TEST_SIGNAL: name, AUTOMOVIE_TEST_PHASE: phase },
        });
        assert.ifError(child.error);
        assert.equal(child.signal, null, child.stderr);
        assert.equal(child.status, 1, child.stderr);
        assert.equal(child.stdout, "");
        const lines: string[] = child.stderr.split(/\r?\n/u);
        assert.equal(
          lines.filter((line: string): boolean => line === "released").length,
          1,
        );
        const reports: string[] = lines.filter((line: string): boolean =>
          line.startsWith("{"),
        );
        assert.equal(reports.length, 1, child.stderr);
        assert.equal(JSON.parse(reports[0]!).aborted, true);
        assert.deepEqual(
          new Set(await readdir(root)),
          new Set(["exportSource.ts", "exportRequest.ts", "interrupt.mjs"]),
        );
      }
    }
  } finally {
    await rm(root, { recursive: true });
  }
}
