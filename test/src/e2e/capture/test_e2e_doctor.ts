import {
  AutoMovieRenderDraw,
  AutoMovieRenderScrub,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import { AutoMovieCliCommand } from "automovie";
import assert from "node:assert/strict";
import * as path from "node:path";

import { subjects } from "./subjects";

/**
 * Check Node module loading, the selected subject and required coverage of the
 * first and the last frame, and that no frame is given the answer of another.
 *
 * The command inspects its seconds in rising order, however they are named, so
 * the last frame is asked before the first one on the scene itself.
 */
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
  const scene: IAutoMovieRenderDrawScene = await subjects(null).clean!.create();
  try {
    const times: readonly number[] = AutoMovieRenderScrub.frameTimes(
      scene.fps,
      scene.durationSeconds,
    );
    const last: number = times.at(-1)!;
    assert.ok(last > 0);
    scene.prepareInspection?.("preflight");
    for (const seconds of [last, 0, last]) {
      await scene.seek(seconds);
      const shown = AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
        scene,
        seconds,
        "capture",
      );
      assert.equal(shown?.time.filmTime, seconds);
      // The scene stands at one second, and the other one is not answered from it.
      assert.throws(() =>
        AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
          scene,
          seconds === 0 ? last : 0,
          "capture",
        ),
      );
    }
  } finally {
    scene.dispose();
  }
}
