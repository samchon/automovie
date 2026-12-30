import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { findCarrier } from "./findCarrier";
import { measurePair } from "./measurePair";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readLinkFrames } from "./readLinkFrames";

/** All three directions of a hold. */
const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/**
 * Fix the points of loose parts to the links or other points that their rigs name.
 *
 * A link holds a point where the rig says, else where the rest shape puts it. Of two links that hold
 * one point the first counts. A point that a cut has made is held where all points between which it was
 * born are held by one link, so both sides of a cut through a held point stay held.
 *
 * @param movers What leads so far. The carriers are added.
 * @param radii For ties that pull surfaces together, each point's contact radius in metres.
 */
export function tieMatters(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  matters: readonly ILooseMatter[],
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
  radii?: Float64Array,
): ITied {
  const ties: { point: number; mover: number; at: IAutoMovieVector3 }[] = [];
  const holds: ILooseHold[] = [];
  const carriers: Map<number, Omit<ILooseClamp, "piece">> = new Map();
  const restFrames: Map<number, readonly Float64Array[]> = new Map();
  const beginFrames: Map<number, readonly Float64Array[]> = new Map();
  for (
    const { index, part: { body, loose: part }, declared, first, count, mesh } of
    matters
  ) {
    const known: number = declared.rest.length / 3;
    if (declared.type === "sheet" && declared.ties) {
      function end(number: number): ILooseEnd {
        return {
          points: [first + number],
          weights: [1],
          mover: -1,
          rigid: -1,
          shift: -1,
          own: null,
          index,
        };
      }
      for (let at: number = 0; at < declared.ties.length; at += 2) {
        const a: number = declared.ties[at]!;
        const b: number | undefined = declared.ties[at + 1];
        if (b === undefined || a >= known || b >= known || a === b) {
          report.tell(
            "reference",
            [body, part!, at / 2],
            "two distinct points of the sheet",
            `Tie ${at / 2} of sheet "${declared.id}" of body ${body} does not name two distinct points. It is left out.`,
            "Name both points by their numbers in the rest shape.",
          );
          continue;
        }
        const gap: number = radii
          ? radii[first + a]! + radii[first + b]!
          : measurePair(declared.rest, a, b);
        // Detect overflow of the contact diameter or squared rest separation.
        if (gap === Infinity) {
          report.tell(
            "range",
            [body, part!, at / 2],
            "a finite tie length in metres",
            `The length of tie ${at / 2} of sheet "${declared.id}" of body ${body} overflows. It is left out.`,
            "Keep the rest coordinates within range.",
          );
          continue;
        }
        holds.push({
          statement: -1,
          during: { start: -Infinity, end: Infinity },
          directions: EVERY,
          turns: false,
          rows: [],
          breaks: null,
          a: end(a),
          b: end(b),
          gap,
          ...(radii && { contactGap: true as const }),
        });
      }
    }
    if (declared.fixed.length === 0) continue;
    const { rig: resolved } = props.bodies[index];
    // The rest shape is stated in the root, so a tie to another link needs where that rests.
    let rests: readonly Float64Array[] | undefined = restFrames.get(index);
    if (!rests) {
      rests = readLinkFrames(
        resolved,
        resolved.coordinates.map(({ rest }) => rest),
      );
      restFrames.set(index, rests);
    }
    const fixed: Set<number> = new Set();
    for (const { link, points, at: places } of declared.fixed) {
      const place: number = resolved.links.findIndex(({ id }) => id === link);
      const carrier: ILooseCarrier = findCarrier(
        props,
        movers,
        seatOf,
        body,
        Math.max(0, place),
        beginFrames,
      );
      if (place < 0 || !carrier.known)
        report.tell("reference", [body, place], "a link whose movement is given", `Loose part "${declared.id}" is fixed to link "${link}" of body ${body}, ${place < 0 ? "which that body does not have. The root carries it" : "whose movement in the world is not given. The link stands against its root as at the begin"}.`, "Name a link of the rig, and list it among the led ones.");
      const stand: Float64Array = rests[Math.max(0, place)];
      const [i, j, k, w] = readFrameTurn(stand);
      const clamp: Omit<ILooseClamp, "piece"> = {
        mover: carrier.mover,
        rigid: carrier.rigid,
        shift: carrier.shift,
        turn: multiplyTurns(readFrameTurn(carrier.frame), [-i, -j, -k, w]),
      };
      /** Where in the link each point is that this one holds. */
      const held: Map<number, readonly number[]> = new Map();
      for (const [number, point] of points.entries()) {
        if (point >= known || fixed.has(point)) {
          if (point >= known)
            report.tell("reference", [body, part!, point], "a point of the part", `Loose part "${declared.id}" of body ${body} has no point ${point}, so nothing is fixed there.`, "Name a point of the part.");
          else report.tell("conflict", [body, part!, point], "a point that is fixed once", `Point ${point} of loose part "${declared.id}" of body ${body} is fixed twice. The first link that is named holds it.`, "Fix each point to one link.");
          continue;
        }
        fixed.add(point);
        held.set(
          point,
          places
            ? [...places.subarray(3 * number, 3 * number + 3)]
            : turnInto(
                stand,
                0,
                declared.rest[3 * point] - stand[0],
                declared.rest[3 * point + 1] - stand[1],
                declared.rest[3 * point + 2] - stand[2],
              ),
        );
      }
      for (let point: number = known; point < count; ++point) {
        const own: readonly number[] = [3 * point, 3 * point + 1, 3 * point + 2].filter(
          (at) => mesh.weights[at] > 0,
        );
        if (
          own.every((at) => mesh.points[at] < known && held.has(mesh.points[at]))
        )
          held.set(point, [0, 1, 2].map((axis) => own.reduce((sum, at) => sum + mesh.weights[at] * held.get(mesh.points[at])![axis], 0)));
      }
      for (const [point, [x, y, z]] of held) {
        const [a, b, c] = readPoint(carrier.frame, 0, { x, y, z });
        const own: number = first + point;
        carriers.set(own, clamp);
        if (carrier.rigid < 0) {
          ties.push({
            point: own,
            mover: carrier.mover,
            at: { x: a, y: b, z: c },
          });
          continue;
        }
        const at: Float64Array = new Float64Array(FRAME);
        writeStillFrame(
          {
            position: { x: a, y: b, z: c },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          at,
          0,
        );
        holds.push({
          statement: -1,
          during: { start: -Infinity, end: Infinity },
          directions: EVERY,
          turns: false,
          rows: [],
          breaks: null,
          a: {
            points: [own],
            weights: [1],
            mover: -1,
            rigid: -1,
            shift: -1,
            own: null,
            index,
          },
          b: {
            points: [],
            weights: [],
            mover: -1,
            rigid: carrier.rigid,
            shift: carrier.shift,
            own: at,
            index: -1,
          },
        });
      }
    }
  }
  return { ties, holds, carriers };
}

/** What a link carries by the rig itself. */
interface ITied {
  /** Points on something that leads, with their place in it. */
  readonly ties: readonly { readonly point: number; readonly mover: number; readonly at: IAutoMovieVector3 }[];

  /** Holds of points on rigid bodies or at a distance from other points. */
  readonly holds: readonly ILooseHold[];

  /** What carries each of these points and how the rest shape stands in it. Points of one link have the same one. */
  readonly carriers: ReadonlyMap<number, Omit<ILooseClamp, "piece">>;
}
