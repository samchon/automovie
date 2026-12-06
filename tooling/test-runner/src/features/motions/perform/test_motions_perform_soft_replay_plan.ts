import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceBones,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  solveHumanPerformanceSoft,
} from "../../../../../../packages/motions/src/internal/soft-prop-boundary/solveHumanPerformanceSoft";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { softPanel } from "../../../support/engine/softPanel";
import { vclose } from "../../../support/numeric/vclose";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * Reuse a rounded observation only while its provisional state still applies.
 *
 * Scenarios:
 * 1. Three closes round to tick 2. The first supersedes an authored anchor,
 *    changing the next observation. The second changes no boundary through tick
 *    2, so the third can reuse that observation.
 * 2. Two closes exactly at tick 3 need separate observations. The second sees
 *    the first grip's newly held position at tick 3.
 * 3. A later close on an already selected particle needs another observation
 *    and shares solver preparation with the final solve. The body capsule's
 *    fixed parameters are read once per settlement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the two reasons a grip can invalidate a rounded observation, along with the safe reuse case and the capsule preparation cost.
 * @evidence contracts/development/testing.md#behavioral-verification Settles typed two-particle props and checks the saved positions. The supplied gravity and capsule getters count the native steps and boundary preparations.
 * @evidence contracts/development/testing.md#independent-expectations With zero gravity and stiffness the free particles retain their initial positions. Socket distances of one half, three quarters, and one hand separation determine each choice. The rounded or exact close times determine which prefixes change.
 */
export async function test_motions_perform_soft_replay_plan(): Promise<void> {
  const dt: number = 1 / 64;
  const count: number = 6;
  const tolerance: number = 1e-12;
  const frame: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "panel",
    { affordances: [] },
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  const { state } = await standingPerformanceState([frame]);
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    end: count * dt,
  });
  const bones: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(self, "actor");
  const { sockets } = self.people[0]!.performer.body.surfaces;
  const socket = (side: AutoMovieHumanSide, t: number): IAutoMovieVector3 => {
    const hand: IAutoMovieResolvedBone = bones(t)[
      AutoMovieEngineBoneIndex[`${side}Hand`]
    ]!;
    return AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        hand.worldRotation,
        sockets[side === "left" ? "gripLeft" : "gripRight"].point,
      ),
    );
  };
  const left: IAutoMovieVector3 = socket("left", 2 * dt);
  const right: IAutoMovieVector3 = socket("right", 2 * dt);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    right,
    left,
  );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    left,
    AutoMovieEngineVector3.scale(across, 0.5),
  );
  const beyond: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    right,
    AutoMovieEngineVector3.scale(across, 0.75),
  );
  let ticks: number = 0;
  let capsuleReads: number = 0;
  let solverPreparations: number = 0;
  const base: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 1 });
  const domain: IAutoMovieSoftBodyDomain = {
    ...base,
    rest: [left.x, left.y, left.z, beyond.x, beyond.y, beyond.z],
    anchors: [{ id: "hold", particle: 0, position: middle }],
    colliders: [
      {
        kind: "body-capsule",
        id: "feet",
        actor: "actor",
        capsule: {
          from: "leftFoot",
          to: "rightFoot",
          get radius(): number {
            ++capsuleReads;
            return 0.01;
          },
        },
      },
    ],
    solver: {
      ...base.solver,
      fixedStepDuration: dt,
      stiffness: {
        get structural(): number {
          ++solverPreparations;
          return 0;
        },
        shear: 0,
        bend: 0,
      },
      gravity: {
        get x(): number {
          ++ticks;
          return 0;
        },
        y: 0,
        z: 0,
      },
    },
  };
  const settled: IAutoMovieMotionHumanPerformanceSoft.ISolved =
    solveHumanPerformanceSoft(self, {
      ...self.props[0]!,
      prop: { ...frame, soft: domain },
      grips: [
        { subject: "actor", side: "left", start: 2.125 * dt, end: 5 * dt },
        { subject: "actor", side: "right", start: 2.25 * dt, end: 5 * dt },
        { subject: "actor", side: "right", start: 2.375 * dt, end: 4 * dt },
        { subject: "actor", side: "right", start: 4.25 * dt, end: 6 * dt },
      ],
    });
  TestValidator.predicate(
    "a selected authored anchor is superseded at rest",
    () => vclose(particle(settled.steps[0]!, 0), left, tolerance),
  );
  TestValidator.predicate("late closes bear from the following tick", () =>
    vclose(particle(settled.steps[2]!, 1), beyond, tolerance) &&
    vclose(particle(settled.steps[3]!, 0), socket("left", 3 * dt), tolerance) &&
    vclose(particle(settled.steps[3]!, 1), socket("right", 3 * dt), tolerance),
  );
  TestValidator.equals(
    "only the replaced authored anchor restarts integration",
    ticks,
    count + 2,
  );
  TestValidator.equals(
    "only the replaced authored anchor prepares again",
    solverPreparations,
    2,
  );
  TestValidator.equals(
    "one capsule preparation for the settlement",
    capsuleReads,
    1,
  );

  ticks = 0;
  const simultaneous: IAutoMovieMotionHumanPerformanceSoft.ISolved =
    solveHumanPerformanceSoft(self, {
      ...self.props[0]!,
      prop: {
        ...frame,
        soft: {
          ...domain,
          rest: [middle.x, middle.y, middle.z, beyond.x, beyond.y, beyond.z],
          anchors: [],
        },
      },
      grips: [
        { subject: "actor", side: "left", start: 3 * dt, end: 5 * dt },
        { subject: "actor", side: "right", start: 3 * dt, end: 5 * dt },
      ],
    });
  TestValidator.predicate(
    "the second exact close sees the first hand's binding",
    () =>
      vclose(particle(simultaneous.steps[2]!, 0), middle, tolerance) &&
      vclose(particle(simultaneous.steps[3]!, 0), socket("left", 3 * dt), tolerance) &&
      vclose(particle(simultaneous.steps[3]!, 1), socket("right", 3 * dt), tolerance),
  );
  TestValidator.equals(
    "each exact close repeats only its affected tick",
    ticks,
    count + 2,
  );
  TestValidator.equals(
    "a new settlement prepares its own capsule",
    capsuleReads,
    2,
  );
}

/** Read one particle from row-major positions. */
function particle(positions: ArrayLike<number>, index: number): IAutoMovieVector3 {
  return {
    x: positions[3 * index]!,
    y: positions[3 * index + 1]!,
    z: positions[3 * index + 2]!,
  };
}
