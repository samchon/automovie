import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IFlightWay } from "../free-flight/IFlightWay";
import { STATE } from "../free-flight/STATE";
import { fallFreely } from "../free-flight/fallFreely";
import { readWays } from "../free-flight/readWays";
import { writeRootInto } from "../free-flight/writeRootInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { leavesOf } from "./leavesOf";
import { listNearPairs } from "./listNearPairs";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { turnsEvenly } from "./turnsEvenly";

/**
 * Partition independent free-flying rigid bodies in mixed scenes (where cloth
 * or meshes are also present) and precompute their analytical `fallFreely`
 * trajectories across `[start, end]`.
 *
 * Returns a reader `(second, outRigids) => void` when every rigid body is an
 * independent free-flight island (no active joint, hold, push, watch, contact,
 * or mesh wall coupling during `[start, end]`), or `null` when rigid stepping
 * is still required.
 */
export function flyIndependentRigids(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
): ((second: number, outRigids: Float64Array) => void) | null {
  const { rigids, joints, solids, movers, carriers, props: { gravity } } = one;
  if (
    rigids.length === 0 ||
    joints.some(({ off }) => off === null) ||
    rigids.some(({ watch }) => watch) ||
    span.system.holds.some((node) => node >= 0) ||
    (start === span.start && span.pushes.length > 0) ||
    !turnsEvenly(one, from, start, end)
  )
    return null;
  // Reject if any solid of a rigid body interacts with a mesh wall, mesh hold, or cord pair.
  if (span.meshes) {
    for (const wall of span.meshes.walls.values())
      if (solids[wall.solid]!.rigid >= 0) return null;
    for (const holdIndex of span.meshes.holds) {
      const { a, b, over } = one.holds[holdIndex]!;
      for (const end of [a, ...(over ?? []), b])
        for (const leaf of leavesOf(end))
          if (
            leaf.rigid >= 0 ||
            (leaf.site !== undefined && leaf.site.root.rigid >= 0) ||
            (leaf.along?.axes !== undefined && leaf.along.axes.root.rigid >= 0)
          )
            return null;
    }
  }
  if (span.pairs.some(({ solid }) => solids[solid]!.rigid >= 0)) return null;
  const frames: readonly Float64Array[] = solids.map(
    ({ rigid, shift }, solid) =>
      rigid < 0
        ? readMover(movers[carriers[solid]!]!, null, start, "right")
        : readRigidFrame(one, from.rigids, rigid, start, shift),
  );
  const near = listNearPairs(one, span, from, frames, start, end - start, {
    pointStart: 0,
    pointEnd: one.strung,
    includeRigids: true,
  });
  if (near.meets.length > 0 || near.pairs.length > 0) return null;

  const ways: (readonly IFlightWay[])[] = [];
  const probe: Float64Array = new Float64Array(STATE);
  const shapeBuf: Float64Array = new Float64Array(15);
  const turnBuf: Float64Array = new Float64Array(9);
  const rootBuf: Float64Array = new Float64Array(STATE);
  const stop: number = Math3.adjacentFloat64(end, false);
  const dt: number = end - start;
  const checkSteps: number = Math.max(
    1,
    Math.ceil(Math.max(480, Math.min(960, 1 / one.time)) * dt - 1 / 1_024),
  );
  for (let number: number = 0; number < rigids.length; ++number) {
    const { mass, shape } = rigids[number]!;
    const own: Float64Array = from.rigids.slice(
      STATE * number,
      STATE * (number + 1),
    );
    const flown: readonly IFlightWay[] = fallFreely(
      { body: shape, mass, gravity, outside: span.outside[number] ?? null },
      own,
      start,
      end,
    );
    // Reject if any active breaking tie limit trips at any nominal substep across [start, end].
    const limits = span.outside[number]?.limits;
    if (limits && limits.length > 0) {
      const activeLimits = limits.filter(
        ({ type, statement }) => type === "parts" && !from.gone.includes(statement),
      );
      if (activeLimits.length > 0) {
        // turnsEvenly certified shape.stands(start, end), so the body shape is constant across [start, end].
        shape.read(start, shapeBuf);
        for (let turn: number = 1; turn <= checkSteps; ++turn) {
          const sampleAt: number =
            turn === checkSteps ? end : start + (dt * turn) / checkSteps;
          const evalAt: number = turn === checkSteps ? stop : sampleAt;
          readWays(flown, sampleAt, probe);
          writeRootInto(shape, evalAt, probe, 1, shapeBuf, turnBuf, rootBuf, false);
          for (const { over } of activeLimits)
            if (over(evalAt, rootBuf) > 0) return null;
        }
      }
    }
    ways.push(flown);
  }
  const scratch: Float64Array = new Float64Array(STATE);
  return (second: number, outRigids: Float64Array): void => {
    for (let number: number = 0; number < ways.length; ++number) {
      readWays(ways[number]!, second, scratch);
      outRigids.set(scratch, STATE * number);
    }
  };
}
