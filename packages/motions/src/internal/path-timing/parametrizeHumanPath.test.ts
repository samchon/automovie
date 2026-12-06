import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import { parametrizeHumanPath } from "./parametrizeHumanPath";

const SPACING: number = 1 / 16;
const ROUNDING: number = 1e-9;
const LENGTH: number = 2;

test("meets the forward speed ramp and the backward controllable sets", (): void => {
  const line = straightLine();
  const solved = parametrizeHumanPath(line);
  assert.equal(solved.status, "ok");
  assert.equal(solved.controllable.length, line.path.gridpoints.length);
  assert.equal(solved.parametrization.length, line.path.gridpoints.length);

  for (const [i, station] of line.path.gridpoints.entries()) {
    const braking: number = Math.min(1, 2 * (LENGTH - station));
    const [lower, upper] = solved.controllable[i]!;
    close(lower, 0);
    close(upper, braking);
    close(solved.parametrization[i]!, Math.min(2 * station, braking));
  }
});

test("satisfies the velocity boxes and both ends of each curved acceleration interval", (): void => {
  const radius: number = 0.5;
  const grid: number[] = Array.from({ length: 41 }, (_, i) => i / 40);
  const first: number[][] = grid.map((s) => [-Math.sin(s / radius), Math.cos(s / radius)]);
  const second: number[][] = grid.map((s) => [
    -Math.cos(s / radius) / radius,
    -Math.sin(s / radius) / radius,
  ]);
  const solved = parametrizeHumanPath({
    path: { gridpoints: grid, first, second },
    velocities: [{
      first,
      lower: grid.map(() => [-1, -1]),
      upper: grid.map(() => [1, 1]),
    }],
    accelerations: [{ lower: [-1, -1], upper: [1, 1] }],
    start: 0,
    end: 0,
  });
  assert.equal(solved.status, "ok");
  const speedSquared = solved.parametrization;
  assert.equal(speedSquared.length, grid.length);
  assert.equal(solved.controllable.length, grid.length);
  assert.equal(speedSquared[0], 0);
  close(speedSquared.at(-1)!, 0);

  for (const [i, station] of grid.entries()) {
    const squared = speedSquared[i]!;
    const [lower, upper] = solved.controllable[i]!;
    assert.ok(squared >= lower - ROUNDING && squared <= upper + ROUNDING);
    for (const derivative of first[i]!)
      assert.ok(Math.abs(derivative * Math.sqrt(squared)) <= 1 + ROUNDING);

    if (i + 1 === grid.length) continue;
    const ds: number = grid[i + 1]! - station;
    const pathAcceleration: number = (speedSquared[i + 1]! - squared) / (2 * ds);
    for (const sample of [i, i + 1]) {
      for (const axis of [0, 1]) {
        const acceleration: number =
          first[sample]![axis]! * pathAcceleration +
          second[sample]![axis]! * speedSquared[sample]!;
        assert.ok(Math.abs(acceleration) <= 1 + ROUNDING);
      }
    }
  }
});

test("reports when the endpoint speed is unreachable under the boxes", (): void => {
  assert.equal(parametrizeHumanPath({ ...straightLine(), end: 10 }).status, "controllable");
});

test("refuses a stationary derivative whose velocity box excludes zero", (): void => {
  const line = straightLine();
  const grid = line.path.gridpoints;
  assert.throws(
    () => parametrizeHumanPath({
      ...line,
      velocities: [{
        first: grid.map(() => [0]),
        lower: grid.map(() => [0.5]),
        upper: grid.map(() => [1]),
      }],
    }),
    /BoxConstraint is infeasible/,
  );
});

test("refuses duplicate path stations", (): void => {
  assert.throws(
    () => parametrizeHumanPath({
      path: { gridpoints: [1, 1], first: [[1], [1]], second: [[0], [0]] },
      velocities: [],
      accelerations: [],
      start: 0,
      end: 0,
    }),
    /Invalid times/,
  );
});

test("starts the forward ramp at the square of the supplied speed", (): void => {
  const solved = parametrizeHumanPath({ ...straightLine(), start: 0.5 });
  assert.equal(solved.status, "ok");
  close(solved.parametrization[0]!, 0.25);
  close(solved.parametrization[1]!, 0.25 + 2 * SPACING);
});

function straightLine(): IHumanPathParameterizationProblem {
  const gridpoints: number[] = Array.from({ length: LENGTH / SPACING + 1 }, (_, i) => i * SPACING);
  const first: number[][] = gridpoints.map(() => [1]);
  return {
    path: { gridpoints, first, second: gridpoints.map(() => [0]) },
    velocities: [{
      first,
      lower: gridpoints.map(() => [-1]),
      upper: gridpoints.map(() => [1]),
    }],
    accelerations: [{ lower: [-1], upper: [1] }],
    start: 0,
    end: 0,
  };
}

function close(actual: number, expected: number): void {
  assert.ok(
    Math.abs(actual - expected) <= ROUNDING,
    "expected " + expected + ", received " + actual,
  );
}
