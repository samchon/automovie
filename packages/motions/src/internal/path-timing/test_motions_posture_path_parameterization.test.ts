import { assert } from "../../../../../test/src/support/unit";

import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationResult } from "./IHumanPathParameterizationResult";
import type { IHumanPathParameterizationTimed } from "./IHumanPathParameterizationTimed";
import { parametrizeHumanPath } from "./parametrizeHumanPath";
import { timeHumanPath } from "./timeHumanPath";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

/** Rounding of the stage programs' two-variable vertices, (m/s)² and m/s². */
const ROUNDING: number = 1e-9;

/** The straight path's length, metres. */
const LENGTH: number = 2;

/** Its gridpoint spacing, metres: a power of two, so every gridpoint is exact. */
const SPACING: number = 1 / 16;

export function test_motions_posture_path_parameterization(): void {
  // 1. The straight path.
  const grid: number[] = Array.from(
    { length: LENGTH / SPACING + 1 },
    (_: unknown, i: number): number => i * SPACING,
  );
  const line: IHumanPathParameterizationProblem = {
    path: {
      gridpoints: grid,
      first: grid.map((): number[] => [1]),
      second: grid.map((): number[] => [0]),
    },
    velocities: [
      {
        first: grid.map((): number[] => [1]),
        lower: grid.map((): number[] => [-1]),
        upper: grid.map((): number[] => [1]),
      },
    ],
    accelerations: [{ lower: [-1], upper: [1] }],
    start: 0,
    end: 0,
  };
  const straight: IHumanPathParameterizationResult =
    parametrizeHumanPath(line);
  assert.deepEqual(straight.status, "ok", "the straight path is solved");
  assert.ok(
    grid.every((s: number, i: number): boolean => nclose(straight.controllable[i]![0], 0, ROUNDING) &&
    nclose(straight.controllable[i]![1], Math.min(1, 2 * (LENGTH - s)), ROUNDING) &&
    nclose(straight.parametrization[i]!, Math.min(1, 2 * s, 2 * (LENGTH - s)), ROUNDING)),
    "the controllable sets and the bang-coast-bang profile",
  );

  // 2. Its time map.
  const timed: IHumanPathParameterizationTimed =
    timeHumanPath(grid, straight.parametrization);
  assert.ok(
    nclose(timed.times.at(-1)!, 3, ROUNDING) &&
    timed.accelerations.every((u: number): boolean => nclose(u, 1, ROUNDING) ||
        nclose(u, 0, ROUNDING) ||
        nclose(u, -1, ROUNDING)),
    "the time-optimal duration and the bang-coast-bang accelerations",
  );

  // 3. A circle.
  const arc: number[] = Array.from(
    { length: 41 },
    (_: unknown, i: number): number => i / 40,
  );
  function first(s: number): number[] {
    return [-Math.sin(s / RADIUS), Math.cos(s / RADIUS)];
  }
  function second(s: number): number[] {
    return [-Math.cos(s / RADIUS) / RADIUS, -Math.sin(s / RADIUS) / RADIUS];
  }
  const circle: IHumanPathParameterizationResult =
    parametrizeHumanPath({
      path: { gridpoints: arc, first: arc.map(first), second: arc.map(second) },
      velocities: [
        {
          first: arc.map(first),
          lower: arc.map((): number[] => [-1, -1]),
          upper: arc.map((): number[] => [1, 1]),
        },
      ],
      accelerations: [{ lower: [-1, -1], upper: [1, 1] }],
      start: 0,
      end: 0,
    });
  const x: number[] = circle.parametrization;
  function accelerated(at: number, u: number): boolean {
    return [0, 1].every(
      (k: number): boolean =>
        Math.abs(first(arc[at]!)[k]! * u + second(arc[at]!)[k]! * x[at]!) <=
        1 + ROUNDING,
    );
  }
  function interval(i: number): boolean {
    const u: number = (x[i + 1]! - x[i]!) / (2 * (arc[i + 1]! - arc[i]!));
    return accelerated(i, u) && accelerated(i + 1, u);
  }
  assert.deepEqual(circle.status, "ok", "the circle is solved");
  assert.ok(
    arc.every((s: number, i: number): boolean => first(s).every((v: number): boolean => Math.abs(v) * Math.sqrt(x[i]!) <= 1 + ROUNDING) &&
    x[i]! >= circle.controllable[i]![0] - ROUNDING &&
    x[i]! <= circle.controllable[i]![1] + ROUNDING &&
    (i + 1 === arc.length || interval(i))) &&
    x[0] === 0 &&
    nclose(x.at(-1)!, 0, ROUNDING),
    "every gridpoint within its boxes and its controllable set",
  );

  // 4. The time map's closed form.
  assert.deepEqual(
    timeHumanPath([0, 1, 2], [0, 1, 1]),
    { times: [0, 2, 3], velocities: [0, 1, 1], accelerations: [0.5, 0] },
    "the constant-acceleration time map",
  );

  // 5. An unreachable end.
  assert.deepEqual(
    parametrizeHumanPath({ ...line, end: 10 }).status,
    "controllable",
    "an unreachable end velocity",
  );

  // 6. Refusals.
  const still: IHumanPathParameterizationProblem = {
    path: { gridpoints: [0, 1], first: [[1], [1]], second: [[0], [0]] },
    velocities: [
      {
        first: [[0], [0]],
        lower: [[0.5], [0.5]],
        upper: [[1], [1]],
      },
    ],
    accelerations: [],
    start: 0,
    end: 0,
  };
  assert.ok(
    throwsError((): IHumanPathParameterizationResult => parametrizeHumanPath(still), "BoxConstraint is infeasible") &&
    throwsError((): IHumanPathParameterizationResult => parametrizeHumanPath({
        ...still,
        path: { ...still.path, gridpoints: [1, 1] },
        velocities: [],
    }), "Invalid times."),
    "an infeasible box and descending gridpoints are refused",
  );

  // 7. The first state stores squared path velocity.
  const moving: IHumanPathParameterizationResult =
    parametrizeHumanPath({ ...line, start: 0.5 });
  assert.ok(
    moving.status === "ok" &&
    nclose(moving.parametrization[0]!, 0.25, ROUNDING) &&
    nclose(moving.parametrization[1]!, 0.25 + 2 * SPACING, ROUNDING),
    "nonzero entry speed seeds the squared state",
  );
}

/** The circle's radius, metres. */
const RADIUS: number = 0.5;
