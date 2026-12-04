import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../../../test/src/support/unit";

import {
  prepareDrinkingShoulder,
} from "./prepareDrinkingShoulder";
import { nclose } from "../../../../../../test/src/features/internal/nclose";

export function test_motions_compose_drinking_shoulder(): void {
  const measure = prepareDrinkingShoulder("left");
  const ahead: IAutoMovieMotionHumanDrinkingArm.IMeasuredResult =
    measure(bones({ x: 0.2, y: 1.4, z: 0.3 }), 0);
  const aside: IAutoMovieMotionHumanDrinkingArm.IMeasuredResult =
    measure(bones({ x: 0.5, y: 1.4, z: 0 }), 0);
  const turned: IAutoMovieMotionHumanDrinkingArm.IMeasuredResult =
    measure(bones({ x: 0.5, y: 1.4, z: 0 }), 90);
  const behind: IAutoMovieMotionHumanDrinkingArm.IMeasuredResult =
    measure(bones({ x: 0.2, y: 1.4, z: -0.3 }), 90);
  const tilt: number = (Math.atan(0.1 / 0.5) * 180) / Math.PI;

  // 1. Ahead.
  assert.ok(nclose(ahead.flexion, 90, ROUNDING) && ahead.abduction === 0, "an arm raised ahead");

  // 2. Aside.
  assert.ok(
    aside.flexion === 0 && nclose(aside.abduction, 90 + tilt, ROUNDING),
    "an arm raised aside",
  );

  // 3. The heading.
  assert.ok(
    nclose(turned.flexion, 90 + tilt, ROUNDING) &&
    nclose(behind.abduction, 90, ROUNDING),
    "the heading's planes",
  );
}

/** Rounding of an arccosine, degrees. */
const ROUNDING: number = 1e-9;

/** The left shoulder, elbow and hip at the given places. */
function bones(
  elbow: IAutoMovieVector3,
): Parameters<ReturnType<typeof prepareDrinkingShoulder>>[0] {
  const slots: { worldPosition: IAutoMovieVector3 }[] = [];
  slots[AutoMovieEngineBoneIndex.leftUpperArm] = { worldPosition: { x: 0.2, y: 1.4, z: 0 } };
  slots[AutoMovieEngineBoneIndex.leftLowerArm] = { worldPosition: elbow };
  slots[AutoMovieEngineBoneIndex.leftUpperLeg] = { worldPosition: { x: 0.1, y: 0.9, z: 0 } };
  return slots;
}
