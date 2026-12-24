import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { actingAt } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanLimits as Limits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanTrunk as Trunk } from "./AutoMovieMotionHumanTrunk";

const session = motionSession.file();
const ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;

/** A joint that may twist this far to either side and not bend. */
function twists(degrees: number): IAutoMovieMotionHumanLimits.IJoint {
  return {
    flexion: { minimum: 0, maximum: 0 }, abduction: { minimum: 0, maximum: 0 },
    twist: { minimum: -degrees, maximum: degrees },
  };
}

/** The chest turns twice by 30 degrees under a head that stays, with ranges narrowed over the first turn. */
function turned(
  name: string,
  body: string,
  joints: IAutoMovieMotionHumanLimits["joints"],
  promises: readonly IMotionFeaturePromise[],
): string[] {
  const turn = (rise: string, peak: string, fall: string, end: string) => Trunk.turn<string>({
    by: { type: "yaw", degrees: 30 }, righting: true,
    start: rise, end, rise: { start: rise, end: peak }, fall: { start: fall, end },
  });
  return playHumanOperand({
    name: `limits-${name}-${body}`,
    performers: [{ subject: "a", body }],
    phases: ["first", "held", "back", "free", "again", "away"].map((phase) => ({ name: phase, length: 0.8, event: true })),
    declare: () => [
      Limits.narrow<string>({ start: "start", end: "free", joints }),
      turn("first", "held", "back", "free"), turn("free", "again", "away", "end"),
    ],
    promises,
  }, session);
}

function twist(bone: AutoMovieHumanoidBone, event: string, minimum: number, maximum: number): IMotionFeaturePromise {
  return { type: "bend", bone, axis: "twist", during: actingAt(event), minimum: minimum - ANGLE, maximum: maximum + ANGLE };
}

test("a neck keeps within its narrowed range while it lasts and uses its own afterwards", () => {
  for (const body of ["m-average", "f-small"])
    for (const degrees of [0, 6])
      assert.deepEqual(turned(`neck-${degrees}`, body, { neck: twists(degrees) }, [
        twist("neck", "held", -degrees, degrees), twist("neck", "again", -15, -15),
      ]), [], `${degrees} ${body}`);
});

test("a turn is refused when the narrowed spine cannot supply it", () => {
  assert.notDeepEqual(turned("spine", "m-average", { spine: twists(0), chest: twists(0) }, []), []);
});
