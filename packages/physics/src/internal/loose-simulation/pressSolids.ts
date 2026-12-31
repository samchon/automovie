import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { ILooseLever } from "./ILooseLever";
import type { ILooseMark } from "./ILooseMark";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseSum } from "./ILooseSum";
import type { ILooseWall } from "./ILooseWall";
import { RISES } from "./RISES";
import { armOf } from "./armOf";
import { carryPlace } from "./carryPlace";
import { countsSliding } from "./countsSliding";
import { gatherPush } from "./gatherPush";
import { holdSlip } from "./holdSlip";
import { isSoft } from "./isSoft";
import { pressDepth } from "./pressDepth";
import { pushLever } from "./pushLever";
import { readSpeed } from "./readSpeed";
import { staysSliding } from "./staysSliding";
import { wallOf } from "./wallOf";
import { weighLever } from "./weighLever";

/**
 * Keep the points of sheets and volumes out of the solids, with the friction there, and brake what passes
 * through one by the stated force.
 *
 * Friction holds a point where it came in touch, in the axes of the solid, until it slips. What overlapped at the
 * begin of the request pushes nothing.
 *
 * @param pairs What is near.
 * @param readings Its distances at the places that the small step has now. What moves behind them is added.
 */
export function pressSolids(
  run: ILooseRun,
  pairs: readonly ILoosePair[],
  readings: readonly AutoMoviePhysicsClearanceReading.IReading[],
): void {
  if (pairs.length === 0) return;
  const { one, meshes: { walls }, sweep, from, kept, frames, radii, left, glues, touches, bounces } = run;
  const { solids, masses, meshes, distance: tolerance, props: { gravity } } = one;
  const { length, places } = sweep;
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const slow: number = 2 * weight * RISES * tolerance;
  sweep.workspace?.doubles(places.length);
  one.work?.debit("traversed", 2 * places.byteLength);
  one.work?.debit("operations", 2 * pairs.length + glues.length);
  const read: Float64Array = places.slice();
  const stuck: ReadonlySet<number> = new Set(
    glues.flatMap(({ point, solid }) => (solid < 0
      ? []
      : [point * solids.length + solid])),
  );
  const inside: Map<number, number> = new Map();
  for (const [index, { item, solid, cord, rule }] of pairs.entries())
    if (rule.kind === "passes" && readings[index].distance < 0)
      inside.set(cord * solids.length + solid, (inside.get(cord * solids.length + solid) ?? 0) + masses[item]);

  for (const [index, { item, solid, cord, slot, rule }] of pairs.entries()) {
    const had: ILooseMark | undefined = from.marks.get(slot);
    const mark: number = had?.mark ?? 0;
    const { distance, normal, pointB } = readings[index];
    if (stuck.has(slot)) continue;
    const { rigid, clearance } = solids[solid];
    const wall: ILooseWall = wallOf(
      one,
      walls.get(cord * solids.length + solid)!,
      item,
    );
    const [before, after] = frames[solid];
    const up: readonly [number, number, number] = [
      normal.x,
      normal.y,
      normal.z,
    ];
    // Deep inside the nearest surface changes, so what passes is held at its middle.
    const middle: boolean = rule.kind === "passes";
    const at: readonly [number, number, number] = middle
      ? [places[3 * item], places[3 * item + 1], places[3 * item + 2]]
      : [pointB.x, pointB.y, pointB.z];
    const carried: readonly number[] = carryPlace(sweep, rigid, at);
    let depth: number = -distance;
    for (let axis: number = 0; axis < 3; ++axis)
      depth -= up[axis] * (places[3 * item +
      axis] -
      read[3 * item +
      axis] -
      carried[axis]);
    // What was let go stays free until it was once apart.
    if (mark === 2) {
      if (depth > 0)
        kept.marks.set(slot, { mark: 2, anchor: [0, 0, 0], sunk: 0 });
      continue;
    }
    if (middle && depth <= 0) continue;
    const lies: number = depth;
    const free: number = Math.max(0, Math.min(had?.sunk ?? 0, depth));
    if (free > 0)
      kept.marks.set(slot, { mark: 0, anchor: [0, 0, 0], sunk: free });
    depth -= free;
    if (depth <= 0) {
      if (lies > 0) left.set(slot, lies);
      continue;
    }

    const lever: ILooseLever = {
      points: [item],
      shares: [1],
      rigid,
      arm: armOf(sweep, rigid, at),
      still: rule.still,
    };
    const [u, v]: readonly (readonly number[])[] = [
      [
        from.speeds[3 * item],
        from.speeds[3 * item + 1],
        from.speeds[3 * item + 2],
      ],
      readSpeed(before, at),
    ];
    const slip: readonly number[] = u.map((value, axis) => value - v[axis]);
    const light: number = weighLever(sweep, lever, up);
    /** Where a place of the solid is that stood at some numbers in its axes. */
    function placeOf(own: readonly number[]): readonly number[] {
      const shift: readonly number[] = carryPlace(sweep, rigid, at);
      return readPoint(after, 0, { x: own[0], y: own[1], z: own[2] }).map(
        (value, axis) => value + shift[axis]!,
      );
    }
    const radius: number = middle ? 0 : Math.max(radii[item], clearance);
    const begun: readonly [number, number, number] = turnInto(
      before,
      0,
      ...([0, 1, 2].map((axis) => from.places[3 * item + axis] - radius * up[axis] - before[axis]) as [number, number, number]),
    );
    if (middle) {
      const target: readonly number[] = placeOf(begun);
      const { force } = holdSlip(
        sweep,
        lever,
        target.map((value, axis) => places[3 * item + axis] - value),
        (rule.resists * masses[item]) / inside.get(cord * solids.length + solid)!,
      );
      kept.marks.set(slot, { mark: 1, anchor: [0, 0, 0], sunk: free });
      gatherPush(touches, wall, {
        force: force.map((value) => -value),
        place: at,
        normal: up.map((value) => -value),
        approach: slip,
        depth: 0,
        strikes: false,
      });
      continue;
    }
    const meets: number = weight * length -
      up.reduce((sum, value, axis) => sum + value * slip[axis], 0);
    const strikes: boolean = mark === 0 &&
      !isSoft(rule) &&
      meets > 0 &&
      meets * meets > slow;
    const push: number = pressDepth(
      rule,
      from.give,
      meshes!.areas[item],
      depth,
      depth + (up[0] * slip[0] + up[1] * slip[1] + up[2] * slip[2]) * length,
      light,
      length,
      tolerance,
      one.report,
    );
    pushLever(
      sweep,
      lever,
      up.map((value) => push * value),
    );
    const rests: number = Math.max(0, depth - push * light);
    if (rests + free > 0) left.set(slot, rests + free);

    const slides: boolean = countsSliding(
      rule,
      mark === 0 ? null : mark === 5,
      slip,
      up,
      slow,
    );
    const anchor: readonly [number, number, number] = had && (mark === 1 || mark === 5)
      ? had.anchor
      : begun;
    const target: readonly number[] = placeOf(anchor);
    const way: readonly number[] = target.map(
      (value, axis) => places[3 * item + axis] - radius * up[axis] - value,
    );
    const rise: number = way[0] * up[0] + way[1] * up[1] + way[2] * up[2];
    const across: readonly number[] = way.map(
      (value, axis) => value - rise * up[axis],
    );
    const { force: drag, slips } = holdSlip(
      sweep,
      lever,
      across,
      (slides ? rule.sliding : rule.friction) * push,
    );
    const stays: number = staysSliding(rule, slides, slips, slip, across, up)
      ? 5
      : 1;
    if (slips) {
      const lead: readonly number[] = carryPlace(sweep, rigid, at);
      const caught: readonly [number, number, number] = turnInto(
        after,
        0,
        ...([0, 1, 2].map((axis) => places[3 * item + axis] - radius * up[axis] - lead[axis] - after[axis]) as [number, number, number]),
      );
      kept.marks.set(slot, { mark: stays, anchor: caught, sunk: free });
    } else kept.marks.set(slot, { mark: stays, anchor, sunk: free });
    const sum: ILooseSum = gatherPush(touches, wall, {
      force: up.map((value, axis) => -push * value - drag[axis]),
      place: at,
      normal: up.map((value) => -value),
      approach: slip,
      depth: rule.give === null ? rests : 0,
      strikes,
    });
    const parts: number = -rule.restitution *
      (up[0] * slip[0] +
      up[1] * slip[1] +
      up[2] * slip[2]);
    if (strikes && parts > 0 && parts * parts > slow)
      bounces.push({ lever, solid: rigid < 0 ? solid : -1, up, parts, sum, turned: false });
  }
}
