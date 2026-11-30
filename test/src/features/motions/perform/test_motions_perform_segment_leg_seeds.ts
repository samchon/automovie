import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { readHumanSegmentLegs } from "../../../../../packages/motions/src/perform/internal/readHumanSegmentLegs";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";

/**
 * `readHumanSegmentLegs` hands every goaled leg of a displayed second the
 * plan's prepared leg chain seed, so no sample sweeps a leg: a free leg, a
 * planted one and one holding a contact alike, under the plain leaf's fit
 * name.
 *
 * Scenarios, on the standing fixture's first stand with a prepared chain that
 * answers a left seed (with a contact aim) and a right seed at every second:
 *
 * 1. A free, a planted and a contact left leg each take the chain's left seed, the
 *    same record, beside the free right leg's right seed.
 * 2. A leg the read gives no goal takes no seed, and a read without leg goals
 *    takes none at all.
 */
export async function test_motions_perform_segment_leg_seeds(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson =
    state.people.get("actor")!;
  const left: IAutoMovieSwivelSeed = {
    swivel: 12,
    branch: 0,
    aim: { x: 0.001, y: 0, z: -0.002 },
  };
  const right: IAutoMovieSwivelSeed = { swivel: -7, branch: 1 };
  const chain: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map<
    AutoMovieHumanLimb,
    IAutoMovieSwivelSeed
  >([
    ["leftLeg", left],
    ["rightLeg", right],
  ]);
  const segment: IAutoMovieMotionHumanSegment = {
    ...person.segments[0]!,
    prepared: {
      legs: (): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> => chain,
      swivels: (): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =>
        new Map(),
      anchors: [],
      stops: new Map(),
    },
  };
  const bare: IAutoMovieMotionHumanSegment.IPerson = {
    ...person,
    overlays: [],
  };
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0.1, y: 0.08, z: 0 },
    bend: { x: 0, y: 0, z: 1 },
  };

  // 1. Free, planted and in contact alike.
  for (const [name, leftLeg] of [
    ["free", goal],
    ["planted", { ...goal, planted: true }],
    ["contact", { ...goal, contact: { x: 0, y: -0.04, z: 0.12 } }],
  ] as const) {
    const seeds: Map<string, IAutoMovieSwivelSeed> = readHumanSegmentLegs(
      bare,
      segment,
      1,
      1,
      { leftLeg, rightLeg: goal },
    );
    TestValidator.predicate(
      `a ${name} left leg continues the chain`,
      seeds.size === 2 &&
        seeds.get("leaf::leftLeg") === left &&
        seeds.get("leaf::rightLeg") === right,
    );
  }

  // 2. Only goaled legs.
  const one: Map<string, IAutoMovieSwivelSeed> = readHumanSegmentLegs(
    bare,
    segment,
    1,
    1,
    { leftLeg: { ...goal, planted: true } },
  );
  TestValidator.predicate(
    "a leg without a goal takes no seed",
    one.size === 1 && one.get("leaf::leftLeg") === left,
  );
  TestValidator.predicate(
    "a read without leg goals takes none",
    readHumanSegmentLegs(bare, segment, 1, 1, {}).size === 0,
  );
}
