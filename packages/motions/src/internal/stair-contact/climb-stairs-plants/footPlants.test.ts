import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IClimbStairsPrintsEntry } from "../IClimbStairsPrintsEntry";
import { footPlants } from "./footPlants";

function entry(level: number, move?: { start: number; end: number }): IClimbStairsPrintsEntry {
  return {
    print: { placement: { ankle: { x: 0, y: 0.08, z: level * 0.28 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, level },
    ...(move === undefined ? {} : { move: { side: "left", level, ...move } }),
  };
}

const PRINTS: readonly IClimbStairsPrintsEntry[] = [entry(0), entry(2, { start: 1, end: 2 }), entry(4, { start: 3, end: 4 })];

test("plants each print from its landing to the next print's leaving, as shares", () => {
  const plants: IAutoMovieMotionHumanContactWindow[] = footPlants("leftFoot", PRINTS, 4, { floor: 0, riser: 0.17, sign: 1 });
  assert.deepEqual(
    plants.map(({ part, kind, start, end }: IAutoMovieMotionHumanContactWindow): readonly unknown[] => [part, kind, start, end]),
    [
      ["leftFoot", "plant", 0, 0.25],
      ["leftFoot", "plant", 0.5, 0.75],
      ["leftFoot", "plant", 1, 1],
    ],
  );
});

test("bears the floor print on the ground and a raised print on its tread's height", () => {
  const plants: IAutoMovieMotionHumanContactWindow[] = footPlants("rightFoot", PRINTS, 4, { floor: 0.1, riser: 0.15, sign: -1 });
  assert.deepEqual(plants[0]!.support, { kind: "ground" });
  assert.deepEqual(plants[1]!.support, { kind: "ground", height: 0.1 - 2 * 0.15 });
});

test("bears a raised print on the named flight", () => {
  const plants: IAutoMovieMotionHumanContactWindow[] = footPlants("leftFoot", PRINTS, 4, { floor: 0, riser: 0.17, sign: 1, on: "stairs" });
  assert.deepEqual(plants[0]!.support, { kind: "ground" });
  assert.deepEqual(plants[2]!.support, { kind: "prop", subject: "stairs" });
});
