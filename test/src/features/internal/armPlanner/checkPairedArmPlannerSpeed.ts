import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { prepareAdmittedHumanArmTrajectory } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareAdmittedHumanArmTrajectory";
import type { IHumanArmBase } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmBase";
import { motionHumanBody } from "../motionHumanBody";
import { armPlannerAuthored } from "./armPlannerAuthored";
import { armPlannerPlayback } from "./armPlannerPlayback";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";
import type { IProblem as IHumanArmTrajectoryProblem } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IProblem";
import { solve as humanArmTrajectorySolve } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/solve";

/** Check fixed-clock speed repair with external or arm-relative sites. */
export function checkPairedArmPlannerSpeed(target: "partner" | "forearm"): void {
  const body = motionHumanBody("m-average");
  const sides = ["right", "left"] as const;
  const arms = sides.map((side) => armPlannerAuthored(body, side, false));
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [0, 25, 0],
    lower: [85, 0, -25],
    hand: [0, 10, 0],
  };
  const overshot: IAutoMovieMotionHumanArmClearance.IArm = {
    ...rest,
    lower: [89, 0, -25],
  };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rate = 30;
  const intervals = 18;
  const spike = 9;
  const grid = Array.from({ length: intervals + 1 }, (_, i) => i / rate);
  const knots = [0, 6, 12, intervals].map((i) => grid[i]!);
  const pace = 0.2;
  const travel = 0.06;
  const end = grid[intervals]!;
  const disc = 0.03;
  const start = arms[0]!.base();
  const frames = arms.map((arm) => arm.place(start)(arm.encode(rest)));
  const right = frames[0]!;
  const left = frames[1]!;
  const relative: IHumanArmTrajectoryModelSite["on"] =
    target === "forearm"
      ? {
          arm: 1,
          owner: "lower",
          point: AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(left.lower),
            AutoMovieEngineVector3.subtract(right.wrist, left.elbow),
          ),
        }
      : undefined;
  const marker: IAutoMovieVector3 = {
    x: (right.wrist.x + left.wrist.x) / 2,
    y: (right.wrist.y + left.wrist.y) / 2,
    z: Math.max(right.wrist.z, left.wrist.z) + 0.25,
  };
  const identity = AutoMovieEngineQuaternion.identity();
  const displacement = (t: number): IAutoMovieVector3 => ({
    ...zero,
    x: (travel * t) / end,
  });
  function base(t: number): IHumanArmBase {
    const offset = displacement(t);
    return {
      ...arms[0]!.base(offset),
      externals: [
        {
          subject: target === "partner" ? "partner" : "ringStand",
          part: "clearanceMarker",
          rigid: true,
          pose: {
            position: AutoMovieEngineVector3.add(marker, offset),
            rotation: identity,
          },
          shapes: [
            {
              id: "clearance-marker",
              kind: "sphere",
              material: "wood",
              radius: 0.04,
              transform: { position: zero, rotation: identity },
            },
          ],
        },
      ],
    };
  }
  function site(a: number, t: number): IHumanArmTrajectoryModelSite {
    const { wrist, hand } = frames[a]!;
    return a === 0 && relative !== undefined
      ? {
          point: wrist,
          contact: zero,
          disc,
          on: relative,
        }
      : {
          point: AutoMovieEngineVector3.add(wrist, displacement(t)),
          rotation: hand,
          contact: zero,
          disc,
        };
  }
  const problem = (times: readonly number[]): IHumanArmTrajectoryProblem => ({
    body,
    times,
    bases: times.map(base),
    arms: sides.map((side, a) => ({
      side,
      rest,
      guess: rest,
      sites: times.map((t) => site(a, t)),
    })),
    ratio: () => 1,
  });
  const whole = problem(grid);
  const held = [
    grid.map((_, i) => (i === spike ? overshot : rest)),
    grid.map(() => rest),
  ];
  const laid = prepareAdmittedHumanArmTrajectory(whole, held, 1, () => pace);
  const previous = arms[0]!.place(base(grid[spike - 1]!))(
    arms[0]!.encode(rest),
  ).wrist;
  const overshotWrist = arms[0]!.place(base(grid[spike]!))(
    arms[0]!.encode(overshot),
  ).wrist;
  const seconds = grid[spike]! - grid[spike - 1]!;
  TestValidator.predicate(
    "the authored overshoot exceeds the speed limit but stays within its site disc",
    AutoMovieEngineVector3.distance(previous, overshotWrist) / seconds > pace &&
      AutoMovieEngineVector3.distance(
        AutoMovieEngineVector3.add(right.wrist, displacement(grid[spike]!)),
        overshotWrist,
      ) < disc,
  );
  TestValidator.equals(
    "the paired laid route refuses speed",
    laid.refused,
    "speed",
  );

  // The offending frame is between two knots. The regular fixed-clock solve
  // must recover the grasp without being handed another solution.
  const solved = humanArmTrajectorySolve(problem, knots, laid);
  const clock = solved.state.times;
  TestValidator.predicate(
    "the paired solve keeps the authored clock",
    Math.abs(clock[0]! - grid[0]!) <= 1e-12 &&
      Math.abs(clock[clock.length - 1]! - end) <= 1e-12,
  );
  const wrists = grid.map((t, k) => {
    const placed = arms.map((arm, a) =>
      arm.place(whole.bases[k]!)(arm.encode(solved.trajectories[a]!(t))),
    );
    placed.forEach((value, a) => {
      const expected =
        a === 0 && relative !== undefined
          ? AutoMovieEngineVector3.add(
              placed[1]!.elbow,
              AutoMovieEngineQuaternion.rotateVector(
                placed[1]!.lower,
                relative.point,
              ),
            )
          : AutoMovieEngineVector3.add(frames[a]!.wrist, displacement(t));
      TestValidator.predicate(
        `${sides[a]} wrist keeps its authored site at frame ${k}`,
        AutoMovieEngineVector3.distance(value.wrist, expected) <= disc + 0.001,
      );
    });
    return placed.map(({ wrist }) => wrist);
  });
  if (relative !== undefined)
    TestValidator.predicate(
      "the relative site cannot be replaced by the stationary start site",
      AutoMovieEngineVector3.distance(wrists[intervals]![0]!, right.wrist) >
        disc + 0.001,
    );
  for (let k = 1; k < grid.length; ++k)
    wrists[k]!.forEach((point, a) =>
      TestValidator.predicate(
        `${sides[a]} wrist travels within the speed limit on frame ${k}`,
        AutoMovieEngineVector3.distance(wrists[k - 1]![a]!, point) <=
          pace * (grid[k]! - grid[k - 1]!) + 1e-9,
      ),
    );

  TestValidator.equals(
    "the solved arms satisfy the site, range, sweep and C2 oracles",
    armPlannerPlayback.model(whole, solved, () => pace),
    [],
  );
}
