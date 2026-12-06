import type {
  IAutoMovieHit,
  IAutoMovieMotionHumanSegment,
  IAutoMovieProjectile,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import {
  prepareFindSettledHumanSegment,
} from "../../../../../../packages/motions/src/internal/action-placement/prepareFindSettledHumanSegment";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import type { IResult as IHumanPropSweepResult } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep/IResult";
import { prepareSweep as humanPropSweepPrepareSweep } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-sweep/prepareSweep";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * Verify that a fixed and distant body needs one displayed root read for an
 * entire projectile scan and still contributes the same scalar gap.
 *
 * Scenarios:
 *
 * 1. A sphere falling far from a settled stand contacts the ground at the
 *    same time as a scan with a live display. The settled root is read once.
 * 2. A quadratic flight whose endpoints are far above the actor passes
 *    through the body's height inside the window and still strikes the actor.
 * 3. A flight window crossing the next action's entry keeps the exact reader.
 */
export async function test_motions_perform_sweep_fixed_window(): Promise<void> {
  const { state } = await standingPerformanceState([
    {
      subject: "sphere",
      frame: {
        position: { x: 30, y: 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
    },
  ]);
  const falling: IAutoMovieProjectile = {
    origin: { x: 30, y: 2, z: 0 },
    velocity: { x: 0, y: -1, z: 0 },
    gravity: { x: 0, y: -8, z: 0 },
  };
  const fixed = sweep(state, falling, 0, 0.875, false);
  const live = sweep(state, falling, 0, 0.875, true);
  TestValidator.equals(
    "the ordered scalar scan keeps the exact hit",
    fixed.hit,
    live.hit,
  );
  TestValidator.predicate(
    "the sphere meets the floor",
    fixed.hit?.collider === "ground",
  );
  TestValidator.equals(
    "one displayed read for the distant settled root",
    fixed.reads,
    1,
  );
  TestValidator.predicate(
    "the live display stays on the scan clock",
    live.reads > 1,
  );

  const turnout: IAutoMovieProjectile = {
    origin: { x: 0, y: 4, z: 0 },
    velocity: { x: 0, y: -16, z: 0 },
    gravity: { x: 0, y: 128 / 3, z: 0 },
  };
  const crossing = sweep(state, turnout, 0, 0.75, false);
  TestValidator.predicate(
    "an interior height extremum still strikes the body",
    crossing.hit?.collider === "person:actor" && crossing.reads > 1,
  );

  const cut = sweep(state, falling, 0.75, 0.875, false);
  TestValidator.equals(
    "cut-spanning flight retains the exact hit",
    cut.hit,
    live.hit,
  );
  TestValidator.predicate(
    "cut-spanning flight reads both displays",
    cut.reads > 1,
  );
}

function sweep(
  state: IHumanPerformanceState,
  projectile: IAutoMovieProjectile,
  zero: number,
  horizon: number,
  live: boolean,
): { hit: IAutoMovieHit | undefined; reads: number } {
  let reads: number = 0;
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const segments: IAutoMovieMotionHumanSegment[] = person.segments.map(
    (segment): IAutoMovieMotionHumanSegment => ({
      ...segment,
      composed: {
        ...segment.composed,
        read(...args) {
          ++reads;
          return segment.composed.read(...args);
        },
      },
    }),
  );
  const measured: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    people: [
      {
        ...person,
        segments,
        entered: prepareFindSettledHumanSegment(segments),
        ...(live ? { ready: (): undefined => undefined } : {}),
      },
    ],
  });
  const result: IHumanPropSweepResult = humanPropSweepPrepareSweep(
    measured,
    measured.props[0]!.prop,
    "launcher",
    0.15,
  )(zero, projectile, horizon, undefined);
  return { hit: result.meeting?.hit, reads };
}
