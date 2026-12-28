import type { ILooseArrival } from "./ILooseArrival";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseLever } from "./ILooseLever";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseSum } from "./ILooseSum";
import { RISES } from "./RISES";
import { countsSliding } from "./countsSliding";
import { crossOf } from "./crossOf";
import { gatherPush } from "./gatherPush";
import { holdSlip } from "./holdSlip";
import { isSoft } from "./isSoft";
import { pressDepth } from "./pressDepth";
import { pushLever } from "./pushLever";
import { weighLever } from "./weighLever";

/**
 * Keep sheets, volumes and cords apart by their thickness, with the friction between them, and begin to stick
 * where a statement says so.
 *
 * @param close What is near, by where both are nearest at the begin of the step.
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): points against triangles and edges against edges, with a thickness
 */
export function meetMeshes(
  { one, sweep, from, glues, laps, bounces }: ILooseRun,
  close: readonly ILooseClose[],
): void {
  const { owners, meshes, distance, props: { gravity } } = one;
  const { places, before, length } = sweep;
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const slow: number = 2 * weight * RISES * distance;
  for (
    const { points, shares, own, up, gap, need, still, cross: whole } of
    close
  ) {
    let nx: number = 0;
    let ny: number = 0;
    let nz: number = 0;
    for (let k: number = 0; k < points.length; ++k) {
      const s: number = shares[k]!;
      const p3: number = 3 * points[k]!;
      nx += s * places[p3]!;
      ny += s * places[p3 + 1]!;
      nz += s * places[p3 + 2]!;
    }
    const depth: number = need - (up[0]! * nx + up[1]! * ny + up[2]! * nz);
    const presses: boolean = depth > 0;
    const cross: ILooseCross | null =
      presses || (depth === 0 && gap > need && nx * nx + ny * ny + nz * nz === need * need)
        ? crossOf(one, whole, points, shares, own)
        : null;
    if (cross === null) continue;
    const { rule, first } = cross;
    // Ends pulled exactly to contact have a witness but no normal force.
    // Test the full separation too, as a tangential move can leave a gap.
    const arrives: boolean = !presses && rule.kind === "meets";
    if (!presses && !arrives) continue;
    function read(all: Float64Array): readonly number[] {
      let rx: number = 0;
      let ry: number = 0;
      let rz: number = 0;
      for (let k: number = 0; k < points.length; ++k) {
        const s: number = shares[k]!;
        const p3: number = 3 * points[k]!;
        rx += s * all[p3]!;
        ry += s * all[p3 + 1]!;
        rz += s * all[p3 + 2]!;
      }
      return [rx, ry, rz];
    }
    // The sum is that of the second matter. Within one matter both sides count alike.
    const turned: boolean = owners[points[0]] !== first;
    const sign: number = turned ? 1 : -1;
    function readPlace(): readonly number[] {
      return [0, 1, 2].map((axis: number): number =>
        points.slice(0, own).reduce(
          (sum: number, point: number, k: number): number => sum + shares[k] * places[3 * point + axis],
          0,
        ),
      );
    }
    if (arrives) {
      if (!laps.has(cross)) {
        const arrival: ILooseArrival = {
          place: readPlace(),
          normal: up.map((value: number): number => sign * value),
          approach: read(from.speeds).map(
            (value: number): number => -sign * value,
          ),
        };
        gatherPush(laps, cross, { ...arrival, force: [0, 0, 0], depth: 0, strikes: false }).arrival =
          arrival;
      }
      continue;
    }
    if (rule.kind === "sticks" && own === 1) {
      const [a, b, c]: readonly (readonly number[])[] = [1, 2, 3].map((k) =>
        [0, 1, 2].map((axis) => places[3 * points[k] + axis]),
      );
      const [u, v]: readonly (readonly number[])[] = [b, c].map((corner) =>
        corner.map((value, axis) => value - a[axis]),
      );
      const side: number = (u[1] * v[2] -
        u[2] * v[1]) * up[0] +
        (u[2] * v[0] -
        u[0] * v[2]) * up[1] +
        (u[0] * v[1] -
        u[1] * v[0]) * up[2];
      glues.push({
        statement: rule.statement,
        point: points[0],
        solid: -1,
        points: points.slice(1),
        weights: shares.slice(1).map((share) => -share),
        anchor: [0, 0, side < 0 ? -need : need],
        bears: Infinity,
      });
      continue;
    }
    const lever: ILooseLever = {
      points,
      shares,
      rigid: -1,
      arm: [0, 0, 0],
      still,
    };
    const area: number = points.slice(0, own).reduce((sum, point, k) => sum + shares[k] * meshes!.areas[point], 0) ||
      points.slice(own).reduce((
      sum,
      point,
      k,
    ) => sum - shares[own + k] * meshes!.areas[point], 0);
    const push: number = pressDepth(
      rule,
      from.give,
      area,
      depth,
      need - gap,
      weighLever(sweep, lever, up),
      length,
    );
    pushLever(
      sweep,
      lever,
      up.map((value) => push * value),
    );
    const slip: readonly number[] = read(from.speeds);
    const way: readonly number[] = [0, 1, 2].map((axis) =>
      points.reduce(
        (sum, point, k) => sum + shares[k]! * (places[3 * point + axis]! - before[3 * point + axis]!),
        0,
      ),
    );
    const rise: number = way[0] * up[0] + way[1] * up[1] + way[2] * up[2];
    const slides: boolean = countsSliding(rule, null, slip, up, slow);
    const { force: drag } = holdSlip(
      sweep,
      lever,
      way.map((value, axis) => value - rise * up[axis]),
      (slides ? rule.sliding : rule.friction) * push,
    );
    const closes: number = -(up[0] * slip[0] +
      up[1] * slip[1] +
      up[2] * slip[2]);
    const strikes: boolean = gap > need &&
      !isSoft(rule) &&
      closes > 0 &&
      closes * closes > slow;
    const sum: ILooseSum = gatherPush(laps, cross, {
      force: up.map((value, axis) => sign * (push * value + drag[axis])),
      place: readPlace(),
      normal: up.map((value) => sign * value),
      approach: slip.map((value) => -sign * value),
      depth: 0,
      strikes,
    });
    const parts: number = rule.restitution * closes;
    if (strikes && parts * parts > slow)
      bounces.push({ lever, solid: -1, up, parts, sum, turned });
  }
}
