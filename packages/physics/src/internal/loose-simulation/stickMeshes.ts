import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseLever } from "./ILooseLever";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRun } from "./ILooseRun";
import { armOf } from "./armOf";
import { carryPlace } from "./carryPlace";
import { gatherPush } from "./gatherPush";
import { pushLever } from "./pushLever";
import { readSpeed } from "./readSpeed";
import { weighLever } from "./weighLever";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Hold what sticks where it came in touch, and let go what is pulled too much.
 *
 * The stated force is that of the whole touch. Each point bears its share of it by its surface, so what is pulled at
 * one side peels, and what is pulled evenly lets go at the stated force. What let go is free until it was once
 * apart.
 *
 * @param pairs Points and solids that are near.
 * @param readings Their distances.
 */
export function stickMeshes(
  run: ILooseRun,
  pairs: readonly ILoosePair[],
  readings: readonly AutoMoviePhysicsClearanceReading.IReading[],
): void {
  const { one, meshes: { crosses, walls }, sweep, from, frames, radii, glues, touches, laps, loosened, unlapped } = run;
  const { solids, matters, owners, meshes } = one;
  const { places } = sweep;
  if (glues.length === 0 && !pairs.some(({ rule }) => rule.kind === "sticks"))
    return;
  const near: ReadonlyMap<number, number> = new Map(
    pairs.map(({ slot }, index) => [slot, index]),
  );
  const known: ReadonlySet<number> = new Set(
    glues.flatMap(({ point, solid }) => (solid < 0
      ? []
      : [point * solids.length + solid])),
  );
  one.work?.debit("operations", pairs.length);
  for (const [index, { item, solid, slot, rule }] of pairs.entries()) {
    const { distance, normal } = readings[index];
    if (
      rule.kind !== "sticks" ||
      distance >= 0 ||
      known.has(slot) ||
      from.marks.get(slot)?.mark === 2
    )
      continue;
    const [, after] = frames[solid];
    const lead: readonly number[] = carryPlace(sweep, solids[solid].rigid, [
      places[3 * item],
      places[3 * item + 1],
      places[3 * item + 2],
    ]);
    // It is caught on the surface, however far the step had gone on behind it.
    const [x, y, z]: readonly number[] = [normal.x, normal.y, normal.z].map(
      (value, axis) => places[3 * item + axis] - distance * value - lead[axis] - after[axis],
    );
    glues.push({
      statement: rule.statement,
      point: item,
      solid,
      points: [],
      weights: [],
      anchor: turnInto(after, 0, x, y, z),
      bears: Infinity,
    });
  }

  /** The matter and the solid, or both matters, with those of matters behind all others. */
  function keyOf({ point, solid, points }: ILooseGlue): number {
    const own: number = owners[point];
    const other: number = solid < 0 ? owners[points[0]] : -1;
    return solid >= 0
      ? own * solids.length + solid
      : matters.length * solids.length + Math.min(own, other) * matters.length + Math.max(own, other);
  }
  function ruleOf(glue: ILooseGlue): ILooseRule | undefined {
    if (glue.solid < 0)
      return crosses.get(keyOf(glue) - matters.length * solids.length)?.rule;
    return walls.get(keyOf(glue))?.rule;
  }
  const areas: Map<number, number> = new Map();
  for (const glue of glues)
    if (glue.bears > 0)
    areas.set(keyOf(glue), (areas.get(keyOf(glue)) ?? 0) + meshes!.areas[glue.point]);
  const held: Map<number, number> = new Map();
  const torn: Map<number, readonly [ILooseGlue, readonly [number, number, number]]> = new Map();
  one.work?.debit("operations", glues.length);
  for (const [index, glue] of [...glues.entries()].reverse()) {
    const { point, solid, points, weights, anchor, statement } = glue;
    const rule: ILooseRule | undefined = ruleOf(glue);
    const key: number = keyOf(glue);
    const here: readonly [number, number, number] = [
      places[3 * point],
      places[3 * point + 1],
      places[3 * point + 2],
    ];
    if (glue.bears === 0 || rule?.kind !== "sticks") {
      if (isApart(glue, here)) glues.splice(index, 1);
      else if (glue.bears > 0) glues[index] = { ...glue, bears: 0 };
      continue;
    }
    const whole: number = areas.get(key)!;
    const bears: number = Math.min(
      glue.bears,
      rule.breaks === null
        ? Infinity
        : whole > 0
          ? (rule.breaks * meshes!.areas[point]) / whole
          : rule.breaks,
    );
    let target: readonly number[];
    let lever: ILooseLever;
    let approach: readonly number[];
    if (solid >= 0) {
      const { rigid } = solids[solid];
      const stood: readonly number[] = readPoint(frames[solid][1], 0, {
        x: anchor[0],
        y: anchor[1],
        z: anchor[2],
      });
      target =
        carryPlace(sweep, rigid, stood).map((value, axis) => stood[axis] + value);
      lever =
        { points: [point], shares: [1], rigid, arm: armOf(sweep, rigid, stood), still: null };
      approach =
        readSpeed(frames[solid][0], here).map((value, axis) => from.speeds[3 * point + axis] - value);
    } else {
      const [a, b, c]: readonly (readonly number[])[] = points.map((corner) => [
        places[3 * corner],
        places[3 * corner + 1],
        places[3 * corner + 2],
      ]);
      const [u, v]: readonly (readonly number[])[] = [b, c].map((corner) =>
        corner.map((value, axis) => value - a[axis]),
      );
      const out: readonly number[] = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const size: number = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2]) ||
        1;
      target =
        out.map((value, axis) => weights[0] * a[axis] + weights[1] * b[axis] + weights[2] * c[axis] + (anchor[2] * value) / size);
      lever =
        { points: [point, ...points], shares: [1, ...weights.map((
        share,
      ) => -share)], rigid: -1, arm: [0, 0, 0], still: null };
      approach =
        [0, 1, 2].map((axis) => from.speeds[3 * point + axis] - points.reduce((
        sum,
        corner,
        k,
      ) => sum + weights[k] * from.speeds[3 * corner + axis], 0));
    }
    const miss: readonly number[] = here.map(
      (value, axis) => value - target[axis],
    );
    const size: number = Math.sqrt(
      miss[0] * miss[0] + miss[1] * miss[1] + miss[2] * miss[2],
    );
    const light: number = size > 0
      ? weighLever(
          sweep,
          lever,
          miss.map((value) => value / size),
        )
      : 0;
    const pull: number = light > 0 ? size / light : 0;
    // What stops a point in the step that catches it is no lasting pull.
    if (pull > bears && glue.bears < Infinity) {
      glues[index] = { ...glue, bears: 0 };
      torn.set(key, [glue, here]);
      continue;
    }
    const force: readonly number[] = miss.map((value) => (size > 0
      ? (-pull * value) / size
      : 0));
    pushLever(sweep, lever, force);
    glues[index] =
      { ...glue, bears: bears === Infinity ? Number.MAX_VALUE : bears };
    held.set(key, statement);
    const first: boolean = solid >= 0 || owners[point] <= owners[points[0]];
    const push = {
      force: first ? force.map((value) => -value) : force,
      place: target,
      normal: miss.map((value) => (size > 0 ? value / size : 0)),
      approach: first ? approach : approach.map((value) => -value),
      depth: 0,
      strikes: false,
    };
    // What a statement lets stick does so alike for all materials.
    if (solid >= 0) gatherPush(touches, walls.get(key)!, push);
    else
      gatherPush(laps, crosses.get(key - matters.length * solids.length)!, push);
  }
  // Both let go once nothing holds them any more.
  for (const [key, [{ point, solid, statement }, place]] of torn) {
    if (held.has(key)) continue;
    if (solid >= 0)
      loosened.push({ cord: owners[point], solid, statement, place });
    else unlapped.push({ key: key - matters.length * solids.length, place });
  }

  /** Whether what let go is clear of the other side. */
  function isApart(
    { point, solid, points, anchor }: ILooseGlue,
    here: readonly number[],
  ): boolean {
    if (solid >= 0) {
      const index: number | undefined = near.get(point * solids.length + solid);
      return index === undefined || readings[index].distance > 0;
    }
    const corners: readonly number[] = points.flatMap((corner) => [
      places[3 * corner],
      places[3 * corner + 1],
      places[3 * corner + 2],
    ]);
    const [a, b, c, d, e, f, g, h, i]: readonly number[] = corners;
    const apart: number = closestPointOnTriangle(
      here[0],
      here[1],
      here[2],
      a,
      b,
      c,
      d,
      e,
      f,
      g,
      h,
      i,
      new Float64Array(3),
    );
    return Math.sqrt(apart) > Math.max(Math.abs(anchor[2]), radii[point]);
  }
}
