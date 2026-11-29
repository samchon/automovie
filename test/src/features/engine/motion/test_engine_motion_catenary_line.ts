import { AutoMovieEngineMotionCatenary } from "@automovie/engine";
import type {
  IAutoMovieMotionCatenary,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionCatenary.solve` hangs a line of a given length between
 * two points: a catenary when slack, straight when taut.
 *
 * Scenarios:
 *
 * 1. A 12 m line over a level 10 m span satisfies the catenary's length
 *    equation `2a sinh(h / 2a) = L` for its parameter, sags at mid-length to
 *    `a (cosh(h / 2a) − 1)` below its ends, has every point on
 *    `y = a cosh((x − x_m) / a)`, and its sampled polyline is 12 m long.
 * 2. A 15 m line between ends 10 m apart in plan and 3 m apart in height ends
 *    on both points, lies in their vertical plane, satisfies
 *    `sqrt(L² − v²) = 2a sinh(h / 2a)`, keeps equal shares of length equal,
 *    and has unit tangents matching a central difference of its points.
 * 3. Swapping the ends reverses the line; rotating and translating the ends
 *    moves the line rigidly; scaling ends and length scales the line and its
 *    parameter; repeated solves agree bitwise.
 * 4. A line no longer than the distance between its ends is taut and
 *    straight, with an infinite parameter and its lower end lowest.
 * 5. A slack line with vertically aligned ends hangs doubled: down from the
 *    higher end by `(L − v) / 2` and back up to the lower one, parameter 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the length equation, sag, curve, arc-length sampling, tangents, end swap, rigid motion, scale, taut and doubled cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `solve` directly on literal ends and lengths and reads its points, tangents, lowest point and parameter.
 * @evidence contracts/development/testing.md#independent-expectations Expectations are the catenary's defining equations from Routh's statics, polyline length, finite differences and the literal geometry of taut and doubled lines, each to 1e-9 or 1e-6 for sampled quantities.
 */
export function test_engine_motion_catenary_line(): void {
  // 1. A level span.
  const level: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({
      from: { x: 0, y: 2, z: 0 },
      to: { x: 10, y: 2, z: 0 },
      length: 12,
    });
  const a: number = level.parameter;
  TestValidator.predicate(
    "the level span's length equation",
    !level.taut && nclose(2 * a * Math.sinh(5 / a), 12, 1e-9),
  );
  TestValidator.predicate(
    "the level span sags at mid-length",
    vclose(level.lowest, { x: 5, y: 2 - a * (Math.cosh(5 / a) - 1), z: 0 }, 1e-9) &&
      vclose(level.point(0.5), level.lowest, 1e-12),
  );
  TestValidator.predicate(
    "every point lies on the catenary",
    Array.from({ length: 41 }, (_: unknown, i: number): number => i / 40).every(
      (share: number): boolean => {
        const p: IAutoMovieVector3 = level.point(share);
        return nclose(
          p.y - level.lowest.y,
          a * (Math.cosh((p.x - 5) / a) - 1),
          1e-9,
        );
      },
    ),
  );
  TestValidator.predicate(
    "the sampled line is 12 m long",
    nclose(polyline(level, 20000), 12, 1e-6),
  );

  // 2. An inclined span.
  const from: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const to: IAutoMovieVector3 = { x: 6, y: 3, z: 8 };
  const inclined: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({ from, to, length: 15 });
  const b: number = inclined.parameter;
  TestValidator.predicate(
    "the inclined span's ends and length equation",
    vclose(inclined.point(0), from, 1e-12) &&
      vclose(inclined.point(1), to, 1e-9) &&
      nclose(Math.sqrt(15 * 15 - 9), 2 * b * Math.sinh(10 / (2 * b)), 1e-9),
  );
  TestValidator.predicate(
    "the inclined span lies in its vertical plane",
    [0.1, 0.4, 0.8].every((share: number): boolean => {
      const p: IAutoMovieVector3 = inclined.point(share);
      return nclose(p.x * 8 - p.z * 6, 0, 1e-12);
    }),
  );
  TestValidator.predicate(
    "equal shares are equal lengths",
    nclose(
      polyline(inclined, 10000, 0, 0.5),
      polyline(inclined, 10000, 0.5, 1),
      1e-6,
    ),
  );
  const delta: number = 1e-6;
  TestValidator.predicate(
    "tangents are unit and match the points",
    [0.05, 0.3, 0.62, 0.95].every((share: number): boolean => {
      const t: IAutoMovieVector3 = inclined.tangent(share);
      const ahead: IAutoMovieVector3 = inclined.point(share + delta);
      const behind: IAutoMovieVector3 = inclined.point(share - delta);
      return (
        nclose(Math.hypot(t.x, t.y, t.z), 1, 1e-12) &&
        vclose(
          t,
          {
            x: (ahead.x - behind.x) / (2 * delta * 15),
            y: (ahead.y - behind.y) / (2 * delta * 15),
            z: (ahead.z - behind.z) / (2 * delta * 15),
          },
          1e-6,
        )
      );
    }),
  );

  // 3. Swap, rigid motion, scale and determinism.
  const swapped: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({ from: to, to: from, length: 15 });
  const turn: number = 0.6;
  function moved(p: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: p.x * Math.cos(turn) + p.z * Math.sin(turn) + 1,
      y: p.y + 2,
      z: -p.x * Math.sin(turn) + p.z * Math.cos(turn) + 3,
    };
  }
  const rigid: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({
      from: moved(from),
      to: moved(to),
      length: 15,
    });
  const scaled: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({
      from,
      to: { x: 15, y: 7.5, z: 20 },
      length: 37.5,
    });
  for (const share of [0, 0.2, 0.5, 0.77, 1]) {
    const p: IAutoMovieVector3 = inclined.point(share);
    TestValidator.predicate(
      `swapped ends at share ${share}`,
      vclose(swapped.point(1 - share), p, 1e-9),
    );
    TestValidator.predicate(
      `rigid motion at share ${share}`,
      vclose(rigid.point(share), moved(p), 1e-9),
    );
    TestValidator.predicate(
      `scale at share ${share}`,
      vclose(
        scaled.point(share),
        { x: p.x * 2.5, y: p.y * 2.5, z: p.z * 2.5 },
        1e-9,
      ),
    );
  }
  TestValidator.predicate(
    "the parameter scales with the line",
    nclose(scaled.parameter, b * 2.5, 1e-9),
  );
  const again: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({ from, to, length: 15 });
  TestValidator.predicate(
    "repeated solves agree bitwise",
    again.parameter === b &&
      [0.13, 0.5, 0.91].every(
        (share: number): boolean =>
          JSON.stringify(again.point(share)) ===
          JSON.stringify(inclined.point(share)),
      ),
  );

  // 4. A taut line.
  const taut: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({
      from: { x: 0, y: 1, z: 0 },
      to: { x: 10, y: 0, z: 0 },
      length: 9,
    });
  TestValidator.predicate(
    "a short line is taut and straight",
    taut.taut &&
      taut.parameter === Infinity &&
      vclose(taut.point(0.3), { x: 3, y: 0.7, z: 0 }, 1e-15) &&
      vclose(taut.lowest, { x: 10, y: 0, z: 0 }, 0),
  );

  // 5. A doubled vertical line.
  const doubled: IAutoMovieMotionCatenary.ICurve =
    AutoMovieEngineMotionCatenary.solve({
      from: { x: 1, y: 2, z: 3 },
      to: { x: 1, y: 0, z: 3 },
      length: 4,
    });
  TestValidator.predicate(
    "a vertical slack line hangs doubled",
    doubled.parameter === 0 &&
      vclose(doubled.lowest, { x: 1, y: -1, z: 3 }, 1e-15) &&
      vclose(doubled.point(0.25), { x: 1, y: 1, z: 3 }, 1e-15) &&
      vclose(doubled.point(0.875), { x: 1, y: -0.5, z: 3 }, 1e-15) &&
      vclose(doubled.point(1), { x: 1, y: 0, z: 3 }, 1e-15),
  );
}

/*
 * The length of a line's polyline through `count` equal shares between two
 * shares.
 */
function polyline(
  curve: IAutoMovieMotionCatenary.ICurve,
  count: number,
  from: number = 0,
  to: number = 1,
): number {
  let sum: number = 0;
  let previous: IAutoMovieVector3 = curve.point(from);
  for (let i: number = 1; i <= count; ++i) {
    const next: IAutoMovieVector3 = curve.point(from + ((to - from) * i) / count);
    sum += Math.hypot(
      next.x - previous.x,
      next.y - previous.y,
      next.z - previous.z,
    );
    previous = next;
  }
  return sum;
}
