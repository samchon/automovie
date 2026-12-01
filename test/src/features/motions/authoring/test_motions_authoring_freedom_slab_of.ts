import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { motionHumanContactFreedom } from "../../../../../packages/motions/src/compose/internal/motionHumanContactFreedom";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * A slab freedom whose normal another frame names
 * (`IAutoMovieMotionContactFreedomSlab.of`) resolves at a second into the
 * goal's hand, in closed form.
 *
 * Scenarios:
 *
 * 1. The world's up, held by a hand turned a quarter turn about +Z, is +X in the
 *    hand: the quarter turn takes +X to +Y, so its inverse takes +Y to +X.
 * 2. The same normal named in a frame turned a quarter turn about +X is the
 *    world's +Z, which the hand's turn about +Z leaves alone.
 * 3. The spin's range and preference are kept, and no frame is left for a
 *    planner to read.
 */
export async function test_motions_authoring_freedom_slab_of(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 0, z: 1 },
    90,
  );
  for (const [rotation, normal] of [
    [AutoMovieEngineQuaternion.identity(), { x: 1, y: 0, z: 0 }],
    [
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 90),
      { x: 0, y: 0, z: 1 },
    ],
  ] as const) {
    const freedom: IAutoMovieMotionContactFreedom | undefined =
      motionHumanContactFreedom(
        context,
        {
          type: "slab",
          normal: { x: 0, y: 1, z: 0 },
          of: {
            type: "world",
            transform: { position: { x: 1, y: 2, z: 3 }, rotation },
          },
          turn: { from: -30, to: 45 },
          bias: 10,
        },
        0,
        { x: 0, y: 1, z: 0.4 },
        hand,
      );
    TestValidator.predicate(
      "the named frame's normal is read in the hand",
      freedom?.type === "slab" && vclose(freedom.normal, normal, 1e-9),
    );
    TestValidator.predicate(
      "the spin is kept and the frame is resolved",
      freedom?.type === "slab" &&
        freedom.of === undefined &&
        freedom.turn?.from === -30 &&
        freedom.turn.to === 45 &&
        freedom.bias === 10,
    );
  }
}
