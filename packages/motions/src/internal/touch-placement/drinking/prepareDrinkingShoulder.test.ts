import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDrinkingShoulder } from "./prepareDrinkingShoulder";

/** Rounding of one arccosine, degrees. */
const ROUNDING: number = 1e-9;

/** The shoulder at 1.4 m, the hip 0.5 m below it, and the elbow `arm` off the shoulder. */
function bones(
  side: AutoMovieHumanSide,
  arm: IAutoMovieVector3,
  hip: IAutoMovieVector3 = { x: 0, y: -0.5, z: 0 },
): { worldPosition: IAutoMovieVector3 }[] {
  const shoulder: IAutoMovieVector3 = { x: 0.2, y: 1.4, z: 0 };
  const at = (offset: IAutoMovieVector3): { worldPosition: IAutoMovieVector3 } => ({
    worldPosition: { x: shoulder.x + offset.x, y: shoulder.y + offset.y, z: shoulder.z + offset.z },
  });
  const slots: { worldPosition: IAutoMovieVector3 }[] = [];
  slots[AutoMovieEngineBoneIndex[`${side}UpperArm`]] = at({ x: 0, y: 0, z: 0 });
  slots[AutoMovieEngineBoneIndex[`${side}LowerArm`]] = at(arm);
  slots[AutoMovieEngineBoneIndex[`${side}UpperLeg`]] = at(hip);
  return slots;
}

function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= ROUNDING;
}

test("reads flexion in the sagittal plane and abduction in the frontal plane", () => {
  const measure = prepareDrinkingShoulder("left");
  // Hanging: both planes see the arm along the trunk.
  const hanging = measure(bones("left", { x: 0, y: -0.3, z: 0 }), 0);
  assert.ok(near(hanging.flexion, 0) && near(hanging.abduction, 0));
  // Raised ahead, facing +Z: a right angle in the sagittal plane, and no
  // frontal projection to measure.
  const ahead = measure(bones("left", { x: 0, y: 0, z: 0.3 }), 0);
  assert.ok(near(ahead.flexion, 90) && ahead.abduction === 0);
  // Raised aside: the mirror case.
  const aside = measure(bones("left", { x: 0.3, y: 0, z: 0 }), 0);
  assert.ok(aside.flexion === 0 && near(aside.abduction, 90));
  // Straight up: half a turn from the trunk in both planes.
  const up = measure(bones("left", { x: 0, y: 0.3, z: 0 }), 0);
  assert.ok(near(up.flexion, 180) && near(up.abduction, 180));
});

test("turns both planes with the performer's heading", () => {
  // An arm 45 degrees out along +X and down is abducted facing +Z, and
  // flexed by the same angle facing +X.
  const measure = prepareDrinkingShoulder("left");
  const arm: IAutoMovieVector3 = { x: 0.3, y: -0.3, z: 0 };
  const facing = measure(bones("left", arm), 0);
  assert.ok(near(facing.flexion, 0) && near(facing.abduction, 45));
  const turned = measure(bones("left", arm), 90);
  assert.ok(near(turned.flexion, 45) && near(turned.abduction, 0));
});

test("measures from the trunk's own axis and reads the named side's bones", () => {
  // A hip 45 degrees ahead of the shoulder: an arm level ahead is 45
  // degrees from the trunk, not 90 from the vertical.
  const leaned = prepareDrinkingShoulder("left")(
    bones("left", { x: 0, y: 0, z: 0.3 }, { x: 0, y: -0.5, z: 0.5 }),
    0,
  );
  assert.ok(near(leaned.flexion, 45));
  const right = prepareDrinkingShoulder("right")(bones("right", { x: -0.3, y: 0, z: 0 }), 0);
  assert.ok(right.flexion === 0 && near(right.abduction, 90));
});
