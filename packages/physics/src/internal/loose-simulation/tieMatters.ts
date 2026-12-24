import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { findCarrier } from "./findCarrier";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readLinkFrames } from "./readLinkFrames";

/** All three directions of a hold. */
const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/** What a link carries by the rig itself. */
interface ITied {
  /** Points on something that leads, with their place in it. */
  readonly ties: readonly { readonly point: number; readonly mover: number; readonly at: IAutoMovieVector3 }[];

  /** Holds of points on rigid bodies. */
  readonly holds: readonly ILooseHold[];

  /** What carries each of these points and how the rest shape stands in it. Points of one link have the same one. */
  readonly carriers: ReadonlyMap<number, Omit<ILooseClamp, "piece">>;
}

/**
 * Fix the points of loose parts to the links that their rigs name.
 *
 * A link holds a point where the rig says, else where the rest shape puts it. Of two links that hold
 * one point the first counts.
 *
 * @param movers What leads so far. The carriers are added.
 */
export function tieMatters(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  matters: readonly ILooseMatter[],
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): ITied {
  const ties: { point: number; mover: number; at: IAutoMovieVector3 }[] = [];
  const holds: ILooseHold[] = [];
  const carriers: Map<number, Omit<ILooseClamp, "piece">> = new Map();
  for (const { index, part: { body, loose: part }, declared, first, count } of matters) {
    if (declared.fixed.length === 0) continue;
    const { rig: resolved } = props.bodies[index];
    // The rest shape is stated in the root, so a tie to another link needs where that rests.
    const rests: readonly Float64Array[] = readLinkFrames(resolved, resolved.coordinates.map(({ rest }) => rest));
    const fixed: Set<number> = new Set();
    for (const { link, points, at: places } of declared.fixed) {
      const place: number = resolved.links.findIndex(({ id }) => id === link);
      const carrier: ILooseCarrier = findCarrier(props, movers, seatOf, body, Math.max(0, place));
      if (place < 0 || !carrier.known)
        report.tell("reference", [body, place], "a link whose movement is given", `Loose part "${declared.id}" is fixed to link "${link}" of body ${body}, ${place < 0 ? "which that body does not have. The root carries it" : "whose movement in the world is not given. The link stands against its root as at the begin"}.`, "Name a link of the rig, and list it among the led ones.");
      const stand: Float64Array = rests[Math.max(0, place)];
      const [i, j, k, w] = readFrameTurn(stand);
      const clamp: Omit<ILooseClamp, "piece"> = { mover: carrier.mover, rigid: carrier.rigid, shift: carrier.shift, turn: multiplyTurns(readFrameTurn(carrier.frame), [-i, -j, -k, w]) };
      for (const [number, point] of points.entries()) {
        if (point >= count || fixed.has(point)) {
          if (point >= count) report.tell("reference", [body, part!, point], "a point of the part", `Loose part "${declared.id}" of body ${body} has no point ${point}, so nothing is fixed there.`, "Name a point of the part.");
          else report.tell("conflict", [body, part!, point], "a point that is fixed once", `Point ${point} of loose part "${declared.id}" of body ${body} is fixed twice. The first link that is named holds it.`, "Fix each point to one link.");
          continue;
        }
        fixed.add(point);
        const [x, y, z]: readonly number[] = places ? [...places.subarray(3 * number, 3 * number + 3)]
          : turnInto(stand, 0, declared.rest[3 * point] - stand[0], declared.rest[3 * point + 1] - stand[1], declared.rest[3 * point + 2] - stand[2]);
        const [a, b, c] = readPoint(carrier.frame, 0, { x, y, z });
        const own: number = first + point;
        carriers.set(own, clamp);
        if (carrier.rigid < 0) {
          ties.push({ point: own, mover: carrier.mover, at: { x: a, y: b, z: c } });
          continue;
        }
        const at: Float64Array = new Float64Array(FRAME);
        writeStillFrame({ position: { x: a, y: b, z: c }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, at, 0);
        holds.push({
          statement: -1, during: { start: -Infinity, end: Infinity }, directions: EVERY, turns: false, rows: [], breaks: null,
          a: { points: [own], weights: [1], mover: -1, rigid: -1, shift: -1, own: null, index },
          b: { points: [], weights: [], mover: -1, rigid: carrier.rigid, shift: carrier.shift, own: at, index: -1 },
        });
      }
    }
  }
  return { ties, holds, carriers };
}
