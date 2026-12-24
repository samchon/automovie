import { AutoMovieCliCommand } from "automovie";
import assert from "node:assert/strict";
import * as path from "node:path";

/** Check Node module loading, the selected subject and required coverage of the first and the last frame. */
export async function test_e2e_doctor(): Promise<void> {
  const module: string = path.join(__dirname, "subjects.ts");
  for (const subject of ["clean", "blocked", "missing", "unknown"]) {
    const code: number = await AutoMovieCliCommand.run([
      "node",
      "automovie",
      "doctor",
      "--module",
      module,
      "--subject",
      subject,
    ]);
    assert.equal(code, subject === "clean" ? 0 : 1, subject);
  }
}
