import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { motionClock } from "../../../../../packages/motions/src/compose/internal/motionClock";
import { crutchStairsFlight } from "../../../../../packages/motions/src/lexicon/internal/crutchStairsFlight";
import { climbStairsPelvis } from "../../../../../packages/motions/src/compose/stairs/climbStairsPelvis";
import { climbStairsPlants } from "../../../../../packages/motions/src/compose/stairs/climbStairsPlants";
import { climbStairsToes } from "../../../../../packages/motions/src/compose/stairs/climbStairsToes";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { HumanFootRotation } from "../../../../../packages/motions/src/posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../../../../packages/motions/src/posture/internal/prepareHumanFootPoint";
import { placeClimbStairsToes } from "../../../../../packages/motions/src/compose/stairs/climbStairsToes";
import { climbStairsFlightFlight } from "../../../../../packages/motions/src/compose/stairs/climbStairsFlight";
import { climbStairsFlightSurface } from "../../../../../packages/motions/src/compose/stairs/climbStairsFlight";
import type { IHumanFootOffsetBody } from "../../../../../packages/motions/src/posture/internal/IHumanFootOffsetBody";
import type { IClimbStairsToesFrame } from "../../../../../packages/motions/src/compose/stairs/climbStairsToes";
import type { IClimbStairsToesScope } from "../../../../../packages/motions/src/compose/stairs/climbStairsToes";
import { humanFootHeadingPitch } from "../../../../../packages/motions/src/posture/internal/humanFootHeadingPitch";

namespace part_climb_stairs_pelvis {
  /** Rounding of a few minimum-jerk products, metres. */
  const ROUNDING: number = 1e-9;

  /**
   * `climbStairsPelvis` is a stair climb's root: its height rises by each
   * step's riser from the step's toe-off to its tread contact on the clock's
   * own progress, and its ground point travels from one stance root to the next
   * by a minimum-jerk share between the middles of neighbouring tread contacts,
   * the first from the start and the last to the end.
   *
   * Scenarios, two steps over 3 s from (0, 0.9, 0) through (0, 1.07, 0.3) to
   * (0, 1.24, 0.6), toe-offs at 0.2 and 1.2 s and tread contacts at 1 and 2 s:
   *
   * 1. At 0 s the root stands on the first stance, and from 2 s on at the last
   *    one's height, at 3 s on the last stance.
   * 2. Between the first tread contact and the second toe-off, at 1.1 s, the root
   *    has risen the first riser to 1.07 m.
   * 3. Its ground point is half way between the first two stances at 1 s, the
   *    middle of its span from 0.5 s, half way to the first tread contact, to
   *    1.5 s, half way between the two.
   */
  export function verify(): void {
    const stance: IAutoMovieVector3[] = [
      { x: 0, y: 0.9, z: 0 },
      { x: 0, y: 1.07, z: 0.3 },
      { x: 0, y: 1.24, z: 0.6 },
    ];
    const root: (seconds: number) => IAutoMovieVector3 = climbStairsPelvis(
      stance,
      motionClock(3, [
        { name: "toeOff1", seconds: 0.2 },
        { name: "treadContact1", seconds: 1 },
        { name: "toeOff2", seconds: 1.2 },
        { name: "treadContact2", seconds: 2 },
      ]),
      2,
      3,
    );
    TestValidator.predicate(
      "the ends",
      vclose(root(0), stance[0]!, ROUNDING) &&
        vclose(root(3), stance[2]!, ROUNDING) &&
        Math.abs(root(2.2).y - 1.24) < ROUNDING,
    );
    TestValidator.predicate(
      "the first riser",
      Math.abs(root(1.1).y - 1.07) < ROUNDING,
    );
    const half: IAutoMovieVector3 = root(1);
    TestValidator.predicate(
      "half way along",
      Math.abs(half.x) < ROUNDING && Math.abs(half.z - 0.15) < ROUNDING,
    );
  }
}

namespace part_climb_stairs_plants {
  /**
   * `climbStairsPlants` plants each foot of a stair climb between its swings:
   * from the tread contact that brings it to a print to the next toe-off that
   * leaves it, on the floor at level 0 and on the flight above it, a flight on
   * a named prop bearing on that prop.
   *
   * Scenarios, a 2 s climb (toe-off 0.2 s, tread contact 1 s) whose right foot
   * steps from the floor to level 1 of a flight of 0.17 m risers rising from
   * 0.05 m, the left foot staying on the floor:
   *
   * 1. The left foot bears on the floor over the whole climb.
   * 2. The right foot bears on the floor until 0.1 of the climb, then from 0.5 on
   *    the flight at 0.05 + 0.17 = 0.22 m.
   * 3. On a prop named `deck` the right foot's second plant bears on it.
   */
  export function verify(): void {
    const clock: IAutoMovieMotionClock = motionClock(2, [
      { name: "toeOff1", seconds: 0.2 },
      { name: "treadContact1", seconds: 1 },
    ]);
    const prints: Parameters<typeof climbStairsPlants>[0] = {
      left: [{ print: { level: 0 }, step: 0 }],
      right: [
        { print: { level: 0 }, step: 0 },
        { print: { level: 1 }, step: 1 },
      ],
    };
    const fixed: IAutoMovieMotionHumanContactWindow[] = climbStairsPlants(
      prints,
      clock,
      2,
      { floor: 0.05, riser: 0.17, sign: 1 },
    );
    TestValidator.equals(
      "the plants",
      fixed.map((w: IAutoMovieMotionHumanContactWindow): unknown[] => [
        w.part,
        w.from,
        w.to,
        w.support,
      ]),
      [
        ["leftFoot", 0, 1, { kind: "ground" }],
        ["rightFoot", 0, 0.1, { kind: "ground" }],
        ["rightFoot", 0.5, 1, { kind: "ground", height: 0.05 + 0.17 }],
      ],
    );
    const carried: IAutoMovieMotionHumanContactWindow[] = climbStairsPlants(
      prints,
      clock,
      2,
      { floor: 0.05, riser: 0.17, sign: 1, on: "deck" },
    );
    TestValidator.equals("on a prop", carried[2]!.support, {
      kind: "prop",
      subject: "deck",
    });
  }
}

namespace part_climb_stairs_toes {
  /** Rounding of a pivot and its read-back, metres and degrees. */
  const ROUNDING: number = 1e-9;

  /**
   * `climbStairsToes` trajectories a stair climb's toe extension: the rocker's
   * heel-rise search runs at knots AutoKnots places, each foot's trajectory split
   * at its own toe-offs and tread contacts; `place` pivots a scheduled foot
   * about its ball by the extension.
   *
   * Scenarios:
   *
   * 1. `place` with no extension keeps the scheduled foot; with 25 degrees it
   *    pitches the foot 25 degrees heel-up about its ball, which keeps its
   *    place.
   * 2. A one-step climb of 2 s (toe-off 0.2 s, tread contact 1 s), the right foot
   *    stepping, with a rocker whose extension is the hip's height in degrees
   *    and a frame whose hips stand at `10 t` for the right foot and `5 t` for
   *    the left: each trajectory passes the exact extension at every second the
   *    rocker read, the climb's two ends among them, and the right foot's
   *    trajectory also at its toe-off and tread contact, 0.2 and 1 s, where it is
   *    split.
   */
  export function verify(
    surfaces: IAutoMovieMotionHumanBody["surfaces"],
  ): void {
    const body: IHumanFootOffsetBody = {
      rest: new Map<AutoMovieHumanoidBone, IAutoMovieVector3>([
        ["leftFoot", { x: 0.09, y: 0.08, z: 0 }],
        ["leftToes", { x: 0.09, y: 0.02, z: 0.13 }],
      ]),
      surfaces,
    };

    // 1. The placement.
    const scheduled: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: { x: 0.1, y: 0.25, z: 0.4 },
      rotation: HumanFootRotation(0, 0),
    };
    const raised: IAutoMovieMotionHumanFoot.IPlacement = placeClimbStairsToes(
      body,
      "left",
      scheduled,
      25,
    );
    TestValidator.predicate(
      "no extension",
      placeClimbStairsToes(body, "left", scheduled, 0) === scheduled,
    );
    TestValidator.predicate(
      "about the ball",
      nclose(humanFootHeadingPitch(raised.rotation).pitch, -25, ROUNDING) &&
        vclose(
          prepareHumanFootPoint(body, "left", "mtp")(raised),
          prepareHumanFootPoint(body, "left", "mtp")(scheduled),
          ROUNDING,
        ),
    );

    // 2. The trajectory.
    const standing: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    function at(y: number): IAutoMovieVector3 {
      return { x: 0, y, z: 0 };
    }
    const reads: number[] = [];
    const toes: ReturnType<typeof climbStairsToes> = climbStairsToes({
      duration: 2,
      clock: motionClock(2, [
        { name: "toeOff1", seconds: 0.2 },
        { name: "treadContact1", seconds: 1 },
      ]),
      steps: [{ side: "right" }],
      frameAt: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IClimbStairsToesFrame => {
        reads.push(seconds);
        return {
          placed: posture,
          feet: {
            left: { placement: scheduled, planted: true },
            right: { placement: scheduled, planted: true },
          },
          root: posture.root,
          hips: { left: at(5 * seconds), right: at(10 * seconds) },
        };
      },
      rightLoad: (): number => 0.5,
      rock: (
        _side: "left" | "right",
        placement: IAutoMovieMotionHumanFoot.IPlacement,
        hip: IAutoMovieVector3,
      ): ReturnType<IClimbStairsToesScope["rock"]> => ({
        placement,
        flexion: hip.y,
      }),
      standing,
    });
    TestValidator.predicate(
      "exact at the knots",
      [0, 0.2, 1, 2].every((t: number): boolean =>
        reads.some((r: number): boolean => nclose(r, t, ROUNDING)),
      ) &&
        [0, 0.2, 1, 2].every((t: number): boolean =>
          nclose(toes.right(t)[0]!, 10 * t, ROUNDING),
        ) &&
        [0, 2].every((t: number): boolean =>
          nclose(toes.left(t)[0]!, 5 * t, ROUNDING),
        ),
    );
  }
}

namespace part_climb_stairs_flight {
  /** The first nosing's distance ahead of the toes, metres (`stairs.start`). */
  const START: number = 0.05;

  /**
   * A flight's last tread and the crutches' last move use the same count.
   *
   * Scenarios:
   *
   * 1. An authored 2.5 treads rounds to three, so 1/8 m risers put the last tread
   *    at 3/8 m. Three two-second moves end at 6.5 s after the opening
   *    half-second.
   * 2. The half-tread rounding boundary and a one-tread control each finish at 1/8
   *    m and complete their only move at 2.5 s.
   */
  export function verify(
    surfaces: IAutoMovieMotionHumanBody["surfaces"],
  ): void {
    const left: IAutoMovieVector3 = { x: 0.125, y: 0, z: 0 };
    const right: IAutoMovieVector3 = { x: -0.125, y: 0, z: 0 };
    const body: Parameters<typeof climbStairsFlightFlight>[0] = {
      surfaces,
      rest: new Map<AutoMovieHumanoidBone, IAutoMovieVector3>([
        ["leftFoot", left],
        ["rightFoot", right],
        ["leftToes", { ...left, z: 0.125 }],
        ["rightToes", { ...right, z: 0.125 }],
      ]),
      measure: { hipHeight: 0.75, footLength: 0.25 },
    };
    const posture: Parameters<typeof climbStairsFlightFlight>[1] = {
      yaw: 0,
      limbs: {
        leftLeg: { point: left, bend: left },
        rightLeg: { point: right, bend: right },
      },
    };
    const cases: readonly (readonly [number, number, number, number])[] = [
      [2.5, 3, 0.375, 6.5],
      [0.5, 1, 0.125, 2.5],
      [1, 1, 0.125, 2.5],
    ];
    for (const [count, treads, height, end] of cases) {
      const stairs: IAutoMovieMotionHumanClimbStairsFlight.IStairs = {
        count,
        riser: 0.125,
        tread: 0.25,
      };
      const flight: IAutoMovieMotionHumanClimbStairsFlight.IFlight =
        climbStairsFlightFlight(body, posture, stairs, START);
      const crutches: crutchStairsFlight.IClimb = crutchStairsFlight.resolve(
        { ...stairs, left: "left", right: "right", seconds: 2 },
        body.measure.hipHeight,
        body.measure.footLength,
      );
      TestValidator.predicate(
        `both readers finish after ${treads} whole treads`,
        flight.count === treads &&
          climbStairsFlightSurface(flight, flight.first + 1) === height &&
          crutches.moves.length === treads &&
          crutches.moves.at(-1)?.to === end,
      );
    }
  }
}

/**
 * The stair solver's unit contract behind `AutoMovieMotionHumanStep.climb`:
 * its plants, pelvis, toes and flight.
 *
 * Its parts, each documented with its own scenarios:
 *
 * - `climb_stairs_pelvis`: `climbStairsPelvis` is a stair climb's root:
 * - `climb_stairs_plants`: `climbStairsPlants` plants each foot of a stair climb
 *   between its swings:
 * - `climb_stairs_toes`: `climbStairsToes` trajectories a stair climb's toe extension:
 * - `climb_stairs_flight`: The flight and crutch clock share the rounded count.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines stair pelvis, planted phases, toe articulation, hand rail and coordinated flight-scale timing.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the individual stair law helpers on a fixed flight, both limb plants, an authored rail and matching crutch and stair phase records.
 * @evidence contracts/development/testing.md#independent-expectations Fixed riser and tread coordinates supply pelvis and plant reference positions. Toe pivot keeps its ball, the rail samples match its given knots and the two clocks reach the same whole-tread count.
 */
export async function test_motions_compose_stairs(): Promise<void> {
  const { surfaces } = await humanFixture("m-average");
  part_climb_stairs_pelvis.verify();
  part_climb_stairs_plants.verify();
  part_climb_stairs_toes.verify(surfaces);
  part_climb_stairs_flight.verify(surfaces);
}
