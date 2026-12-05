import {
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeTrajectory,
  type AutoMovieArchetypeQuadrupedGait,
} from "@automovie/archetypes";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { EquineTuckTuck } from "../../../../../packages/archetypes/src/internal/equine-footing/EquineTuckTuck";
import { prepareEquineTuck } from "../../../../../packages/archetypes/src/internal/equine-footing/prepareEquineTuck";
import { prepareWeightEquineTuck } from "../../../../../packages/archetypes/src/internal/equine-footing/prepareWeightEquineTuck";
import type { IQuadrupedHoofTrackStance } from "../../../../../packages/archetypes/src/internal/quadruped-gait/IQuadrupedHoofTrackStance";
import { footprintQuadrupedHoofTrack } from "../../../../../packages/archetypes/src/internal/quadruped-gait/footprintQuadrupedHoofTrack";
import { stancesQuadrupedHoofTrack } from "../../../../../packages/archetypes/src/internal/quadruped-gait/stancesQuadrupedHoofTrack";
import type { IQuadrupedStridePlanPlan } from "../../../../../packages/archetypes/src/internal/quadruped-gait/IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "../../../../../packages/archetypes/src/internal/quadruped-gait/IQuadrupedStridePlanPreparedStride";
import type { QuadrupedSwingGoalRead } from "../../../../../packages/archetypes/src/internal/quadruped-gait/QuadrupedSwingGoalRead";
import { prepareQuadrupedSwingGoal } from "../../../../../packages/archetypes/src/internal/quadruped-gait/prepareQuadrupedSwingGoal";
import { nclose } from "../../internal/nclose";

/** Roundoff for transforming a point on the rotated footprint. */
const ROTATION_ROUNDOFF: number = 16 * Number.EPSILON;

/** Roundoff for the two-metre trajectory's 16 quadrature pieces and frame transforms. */
const TRACK_ROUNDOFF: number = 32 * Number.EPSILON;

/** One prepared trajectory state with an independently specified stationary frame. */
const STATE: AutoMovieArchetypeTrajectory.IState = {
  distance: 0,
  progress: 0,
  speed: 0,
  curvature: 0,
  reverse: false,
  placement: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
};

/**
 * One prepared hoof stance selects its fixed footprint and exact release.
 *
 * Scenarios:
 * 1. A half-stride stance holds only up to lift-off. At the normalized swing
 *    midpoint, rest-to-rest symmetry gives half travel and the apex.
 * 2. An initial standing request substitutes the initial placement and zero
 *    travel only for its preceding touchdown; the next stance is ordinary.
 * 3. A declared cross-step moves the opposite hoof toward the figure. The
 *    neutral fore offset is clamped to half the stance travel before rotation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States ordinary touchdown, lift-off, swing midpoint, initial standing and the proposed cross-step.
 * @evidence contracts/development/testing.md#behavioral-verification Reads prepared hoof goals immediately around lift-off and at swing midpoint and touchdown. Observes the initial standing world footprint, its release and which side crosses for the declared step.
 * @evidence contracts/development/testing.md#independent-expectations One metre per second and one second per stride give fixed footprints one metre apart. A half-stride duty places each footprint one quarter metre ahead of the landing frame. Swing symmetry gives half travel and full authored height at midpoint. Stance travel limits the fore offset before rotation.
 */
export function test_archetypes_animals_hoof_stance_boundary(): void {
  const plan: AutoMovieArchetypeTrajectory.IPlan =
    AutoMovieArchetypeTrajectory.timed("hoof", [
      { time: 0, x: 0, z: 0 },
      { time: 2, x: 0, z: 2 },
    ]);
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const stock: AutoMovieArchetypeQuadruped.ISpecies =
    AutoMovieArchetypeQuadruped.species(horse);
  const reference: number = stock.table.reference;
  const walk: AutoMovieArchetypeQuadrupedGait.IGait = {
    ...stock.table.gaits.walk!,
    lift: { fore: 1 / 8, hind: 1 / 8 },
  };
  const species: AutoMovieArchetypeQuadruped.ISpecies = {
    ...stock,
    table: { ...stock.table, gaits: { ...stock.table.gaits, walk } },
  };
  const rest: readonly IAutoMovieVector3[] = [
    { x: 1 / 2, y: 1, z: 0 },
    { x: 1 / 2, y: 3 / 4, z: -1 / 8 },
    { x: 1 / 2, y: 1 / 2, z: 1 / 8 },
    { x: 1 / 2, y: 1 / 4, z: 0 },
    { x: 1 / 2, y: 0, z: 0 },
  ];
  const stance: ReturnType<typeof stancesQuadrupedHoofTrack> = stancesQuadrupedHoofTrack(
    plan,
    (phase: number): number => phase,
  );
  const stride: IQuadrupedStridePlanPreparedStride = {
    gait: "walk",
    lead: "left",
    timing: (): AutoMovieArchetypeQuadrupedGait.ITiming => ({
      stride: 1,
      duty: 1 / 2,
      deviation: 0,
    }),
  };
  const tuck: EquineTuckTuck = prepareEquineTuck(rest);
  const tuckWeight: ReturnType<typeof prepareWeightEquineTuck> =
    prepareWeightEquineTuck();

  function prepare(
    phase: number,
    departure?: AutoMovieArchetypeTrajectory.IState,
  ): (t: number) => ReturnType<QuadrupedSwingGoalRead> {
    const strides: IQuadrupedStridePlanPlan = {
      total: 2,
      strideOf: (): IQuadrupedStridePlanPreparedStride => stride,
      phaseAt: (t: number): number => t,
      secondsAt: (at: number): number => at,
      landing: (_limb, index: number): number => phase + index,
      latest: (_limb, at: number): number => Math.floor(at - phase),
    };
    const goal: QuadrupedSwingGoalRead = prepareQuadrupedSwingGoal(
      {
        species,
        withers: reference,
        strides,
        stance,
        departure,
        worldAnchors: departure !== undefined,
        ground: undefined,
        trial: false,
        flight: undefined,
        takeoff: 0,
        landing: 0,
        shown: plan.at,
        liveLean: false,
        tuckWeight,
      },
      {
        limb: "leftFore",
        rest,
        clear: (point: IAutoMovieVector3): IAutoMovieVector3 => point,
        crossings: undefined,
        goal: (_t, demand) => demand,
        tuck,
      },
    );
    return (t: number): ReturnType<QuadrupedSwingGoalRead> =>
      goal(plan.at(t), t, t);
  }

  const ordinary = prepare(1 / 4);
  const before = ordinary(5 / 8);
  const release = ordinary(3 / 4);
  const middle = ordinary(1);
  const next = ordinary(5 / 4);
  TestValidator.predicate(
    "the ordinary stance holds its initial footprint strictly before lift-off",
    nclose(before.z + 5 / 8, 1 / 2, TRACK_ROUNDOFF) &&
      nclose(before.lift, 0, 0) &&
      before.load === 1,
  );
  TestValidator.predicate(
    "lift-off starts at the fixed footprint with zero clearance",
    nclose(release.z + 3 / 4, 1 / 2, TRACK_ROUNDOFF) &&
      nclose(release.lift, 0, 0) &&
      ordinary(3 / 4 + Number.EPSILON).lift > 0,
  );
  TestValidator.predicate(
    "the swing midpoint is half travel at maximum lift",
    nclose(middle.z + 1, 1, TRACK_ROUNDOFF) &&
      nclose(middle.lift, reference / 8, TRACK_ROUNDOFF),
  );
  TestValidator.predicate(
    "the next touchdown starts a new stance",
    nclose(next.z + 5 / 4, 3 / 2, TRACK_ROUNDOFF) &&
      nclose(next.lift, 0, 0) &&
      next.load === 1,
  );

  const standing: AutoMovieArchetypeTrajectory.IState = {
    ...STATE,
    placement: { ...STATE.placement, translation: { x: 2, y: 0, z: 3 } },
  };
  const departing = prepare(-3 / 8, standing);
  const first = departing(0);
  const startingRelease = departing(1 / 8);
  const afterStarting = departing(5 / 8);
  TestValidator.predicate(
    "standing holds the actual initial frame with zero rolling travel",
    first.x !== undefined &&
      nclose(first.x, 5 / 2, 0) &&
      nclose(first.z, 3, 0) &&
      nclose(first.lift, 0, 0) &&
      first.load === 1,
  );
  TestValidator.predicate(
    "standing releases at its remaining eighth-stride",
    nclose(startingRelease.z + 1 / 8, 3, TRACK_ROUNDOFF) &&
      nclose(startingRelease.lift, 0, 0) &&
      departing(1 / 8 + Number.EPSILON).lift > 0,
  );
  TestValidator.predicate(
    "ordinary touchdown restores the authored travel",
    afterStarting.x !== undefined &&
      nclose(afterStarting.x, 1 / 2, 0) &&
      nclose(afterStarting.z + 5 / 8, 7 / 8, TRACK_ROUNDOFF) &&
      nclose(afterStarting.lift, 0, 0) &&
      afterStarting.load === 1,
  );

  const turn: IAutoMovieTransform = {
    ...standing.placement,
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  };
  const crossed: IQuadrupedHoofTrackStance = {
    duty: 1 / 2,
    touchdown: 1 / 4,
    release: 3 / 4,
    travel: 1 / 2,
    landed: { ...standing, placement: turn },
    across: { toward: 1, shift: 1 / 8 },
  };
  const point: IAutoMovieVector3 = footprintQuadrupedHoofTrack(
    { x: -1 / 2, y: 1 / 8, z: 1 },
    crossed,
    -10,
  );
  TestValidator.predicate(
    "the rotated footprint preserves the authored X-side and clamped forward coordinates",
    nclose(point.x, 3, ROTATION_ROUNDOFF) &&
      nclose(point.y, 0, 0) &&
      nclose(point.z, 27 / 8, ROTATION_ROUNDOFF),
  );
}
