import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import { qualifyPhysicalSupport } from "../../internal/support/qualifyPhysicalSupport";

/**
 * A person and a body on four legs stand for a second under their own strength.
 *
 * Neither slides, sinks or turns on its supports by more than 5 mm, and the
 * floor carries exactly the weight and the change of speed.
 *
 * @todo Waits for `compiler` to compile a staged stand whole. The simulation has no
 *   controller that keeps a balance and refuses this request. A stand is then a
 *   staging of the same two bodies, and the slip and the loads of its report are read
 *   within the bounds above.
 */
export async function test_e2e_physical_support_quiet(): Promise<void> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    assert.deepEqual(await qualifyPhysicalSupport(compiler, "quiet"), []);
  } finally {
    compiler.close();
  }
}
