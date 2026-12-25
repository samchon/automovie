import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** Run a reader once and take the one observation that its script prints. */
export async function observeReader<T>(
  executable: string,
  args: readonly string[],
  cwd: string,
): Promise<T> {
  const { stdout, stderr }: { stdout: string; stderr: string } = await promisify(execFile)(
    executable,
    [...args],
    {
      cwd,
      encoding: "utf8",
      timeout: 30000,
      killSignal: "SIGKILL",
      maxBuffer: 1024 * 1024,
    },
  );
  const prefix: string = "AUTOMOVIE_OBSERVATION ";
  if (stderr.trim().length) console.warn(executable, args, stderr);
  assert.doesNotMatch(stderr, /^(?:SCRIPT )?ERROR:/mu);
  const readings: string[] = stdout.split(/\r?\n/).filter(
    (line: string): boolean => line.startsWith(prefix),
  );
  assert.equal(readings.length, 1, stdout + stderr);
  return JSON.parse(readings[0]!.slice(prefix.length));
}
