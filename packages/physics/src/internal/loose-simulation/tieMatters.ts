import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import { refuseInfluence } from "../influence/refuseInfluence";
import { turnInto } from "../influence/turnInto";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { LOOSE } from "./LOOSE";
import { findLooseMover } from "./findLooseMover";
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
 * A link holds a point where the rig says, else where the rest shape puts it.
 * A cut through a fixed point leaves a point on both sides, and both stay fixed.
 *
 * @param movers What leads so far. The carriers are added.
 */
export function tieMatters(
  props: AutoMoviePhysicsLooseSimulation.IProps,
  matters: readonly ILooseMatter[],
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): IAutoMovieStagingResult<ITied> {
  const ties: { point: number; mover: number; at: IAutoMovieVector3 }[] = [];
  const holds: ILooseHold[] = [];
  const carriers: Map<number, Omit<ILooseClamp, "piece">> = new Map();
  for (const { index, part: { body, loose: part }, declared, first, mesh } of matters) {
    if (declared.fixed.length === 0) continue;
    const { rig: resolved } = props.bodies[index];
    const count: number = declared.rest.length / 3;
    // The rest shape is stated in the root, so a tie to another link needs where that rests.
    const rests: readonly Float64Array[] = readLinkFrames(resolved, resolved.coordinates.map(({ rest }) => rest));
    const twins: Map<number, number[]> = new Map();
    for (let point: number = 0; point < mesh.count; ++point) {
      if (mesh.weights[3 * point] !== 1) continue;
      const born: number = mesh.points[3 * point];
      twins.set(born, [...(twins.get(born) ?? []), first + point]);
    }
    const fixed: Set<number> = new Set();
    for (const { link, points, at: places } of declared.fixed) {
      const place: number = resolved.links.findIndex(({ id }) => id === link);
      const seat: ILooseSeat | null = place < 0 ? null : seatOf(body, place);
      const mover: number = place < 0 || seat ? -1 : findLooseMover(props, movers, { type: "link", body, link: place });
      if (!seat && mover < 0)
        return refuseInfluence(LOOSE, "missing", [body, place], "the movement of the link", `Loose part "${declared.id}" is fixed to link "${link}" of body ${body}, whose movement in the world is not given.`, "Name the link among the led ones.");
      const stand: Float64Array = rests[place];
      const [i, j, k, w] = readFrameTurn(stand);
      const back: [number, number, number, number] = [-i, -j, -k, w];
      const carrier: Omit<ILooseClamp, "piece"> = { mover, rigid: seat ? seat.rigid : -1, turn: seat ? multiplyTurns(readFrameTurn(seat.frame), back) : back };
      for (const [number, point] of points.entries()) {
        if (point >= count || fixed.has(point))
          return refuseInfluence(LOOSE, point >= count ? "reference" : "conflict", [body, part!, point], "a point of the part, fixed once", point >= count ? `Loose part "${declared.id}" has no point ${point}.` : `Point ${point} of loose part "${declared.id}" is fixed twice.`, "Fix each point to one link.");
        fixed.add(point);
        const [x, y, z]: readonly number[] = places ? [...places.subarray(3 * number, 3 * number + 3)]
          : turnInto(stand, 0, declared.rest[3 * point] - stand[0], declared.rest[3 * point + 1] - stand[1], declared.rest[3 * point + 2] - stand[2]);
        for (const own of twins.get(point) ?? []) {
          carriers.set(own, carrier);
          if (!seat) {
            ties.push({ point: own, mover, at: { x, y, z } });
            continue;
          }
          const [a, b, c] = readPoint(seat.frame, 0, { x, y, z });
          const at: Float64Array = new Float64Array(FRAME);
          writeStillFrame({ position: { x: a, y: b, z: c }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, at, 0);
          holds.push({
            statement: -1, during: { start: -Infinity, end: Infinity }, directions: EVERY, turns: false, breaks: null,
            a: { points: [own], weights: [1], mover: -1, rigid: -1, own: null, site: null, index },
            b: { points: [], weights: [], mover: -1, rigid: seat.rigid, own: at, site: null, index: -1 },
          });
        }
      }
    }
  }
  return { success: true, value: { ties, holds, carriers } };
}
