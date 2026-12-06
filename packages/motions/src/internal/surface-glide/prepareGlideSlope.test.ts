import { AutoMovieEngineFilmTolerance, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IGlideSlope } from "./IGlideSlope";
import { prepareGlideSlope } from "./prepareGlideSlope";

/** A fixed deck at the origin with one 1 m by 3 m top face, or none. */
function context(tilt?: IAutoMovieQuaternion): Parameters<typeof prepareGlideSlope>[0] {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const affordances: IAutoMovieAffordance[] =
    tilt === undefined
      ? []
      : [
          {
            id: "top",
            kind: "surface",
            frame: { translation: frame.position, rotation: tilt, scale: { x: 1, y: 1, z: 1 } },
            extent: null,
            width: 1,
            depth: 3,
          },
        ];
  return {
    offset: 0,
    prop: (): IAutoMovieMotionHumanPropReader => ({
      prop: { subject: "deck", fixed: true, frame, points: {}, affordances },
      frame: (): IAutoMovieRigidTransform => frame,
    }),
  };
}

/** Whether a call is refused on the slope axis. */
function refused(run: () => unknown): boolean {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis === "slope";
    throw error;
  }
  return false;
}

describe("prepareGlideSlope", () => {
  // A 10 degree descent: pitch about +X.
  const grade: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(10);
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  test("orients travel on the deck's own plane, dropping sin(10 degrees) per metre", () => {
    const deck: IGlideSlope = prepareGlideSlope(context(grade), "deck", grade);
    for (const x of [0.11, -0.11]) {
      const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(deck.rotation, { x, y: 0, z: 1 });
      assert.ok(Math.abs(down.y + Math.sin(Math.PI / 18)) < 1e-12);
    }
    assert.equal(deck.point, "top");
  });

  test("settles an entering sole onto the plane within the site tolerance and refuses one beyond it", () => {
    const deck: IGlideSlope = prepareGlideSlope(context(grade), "deck", grade);
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(grade, { x: 0, y: 1, z: 0 });
    const near: number = AutoMovieEngineFilmTolerance.SITE / 2;
    const settled: IAutoMovieVector3 = deck.enter({ x: normal.x * near, y: normal.y * near, z: normal.z * near });
    assert.ok(Math.abs(settled.x) < 1e-15 && Math.abs(settled.y) < 1e-15 && Math.abs(settled.z) < 1e-15);
    const far: number = 2 * AutoMovieEngineFilmTolerance.SITE;
    assert.ok(refused(() => deck.enter({ x: normal.x * far, y: normal.y * far, z: normal.z * far })));
  });

  test("admits straight travel within the 3 m deck and refuses travel past its ends or sides", () => {
    const deck: IGlideSlope = prepareGlideSlope(context(grade), "deck", grade);
    assert.equal(refused(() => deck.travel(origin, origin, 1, 0)), false);
    // From the centre the deck ends 1.5 m ahead.
    assert.ok(refused(() => deck.travel(origin, origin, 2, 0)));
    // A tight turn of radius 0.5 m sweeps past the 0.5 m half width.
    assert.ok(refused(() => deck.travel(origin, origin, 1.5, 2)));
  });

  test("refuses a deck whose grade differs from the authored one, or a missing face", () => {
    assert.ok(refused(() => prepareGlideSlope(context(AutoMovieEngineQuaternion.identity()), "deck", grade)));
    assert.ok(refused(() => prepareGlideSlope(context(), "deck", grade)));
  });
});
