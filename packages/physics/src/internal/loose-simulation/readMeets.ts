import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { FRAME } from "../influence/FRAME";
import { turnInto } from "../influence/turnInto";
import { writeAttitude } from "../influence/writeAttitude";
import { CORNER } from "./CORNER";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseContact } from "./ILooseContact";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseSides } from "./ILooseSides";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseSunken } from "./ILooseSunken";
import { listContacts } from "./listContacts";
import { listLevels } from "./listLevels";
import { numberPressed } from "./numberPressed";
import { pressCorners } from "./pressCorners";
import { readGaps } from "./readGaps";
import { readSides } from "./readSides";

/**
 * Read how solids of rigid bodies lie on other solids.
 *
 * Two convex solids are cut against each other. Against a surface of triangles or a ground
 * each corner of the convex one is read by itself, because such a surface has no one face
 * and may end below the solid.
 *
 * An open surface has two sides, and a corner that went through it is near the wrong one. The
 * pair remembers from which side the solid came, and no depth tells it.
 *
 * @param gaps The pairs with their distance, from {@link readMeetGaps}.
 * @param poses Where everything is that has a distance, from {@link placeLooseLinks}. The places of
 *   the corners behind the links are written anew.
 * @param spots What the pairs keep of the step before.
 */
export function readMeets(
  one: ILooseCase,
  gaps: readonly ILooseGap[],
  poses: Float64Array,
  spots: readonly ILooseSpot[],
  sidesByPair?: ReadonlyMap<number, ILooseSpot>,
): readonly ILooseNear[] {
  const { links, solids, masses, lengths } = one;
  if (!links || gaps.length === 0) return [];
  one.work?.debit("operations", gaps.length);
  const pool: number = solids.length + masses.length + lengths.length;
  /** The frames of the links that were read. One link often lies in several pairs. */
  const frames: (Float64Array | undefined)[] = [];
  function frameAt(link: number): Float64Array {
    const known: Float64Array | undefined = frames[link];
    if (known !== undefined) return known;
    const read: Float64Array = frameOf(poses, link);
    frames[link] = read;
    return read;
  }
  return gaps.map(({ meet, gap, reading }): ILooseNear => {
    const { a, b } = meet;
    const head: AutoMovieGeometrySeparationOperations.ISeparationCore | null = links.cores[a][0];
    const tail: AutoMovieGeometrySeparationOperations.ISeparationCore | null = links.cores[b][0];
    const levels: readonly number[] | null = meet.rule.layers.length > 0
      ? meet.rule.preparedLayers?.levels ?? listLevels(meet.rule.layers)
      : null;
    const contacts: readonly ILooseContact[] = listContacts(
      head,
      frameAt(a),
      tail,
      frameAt(b),
      reading,
      levels,
    );
    const core: AutoMovieGeometrySeparationOperations.ISeparationCore | null = head ?? tail;
    const [carrier, other]: [number, number] = head ? [a, b] : [b, a];
    const { sheet } = solids[other];
    if (
      (head && tail) ||
      !core ||
      !(core.count > 1 ||
      (sheet &&
      gap <= 0))
    )
      return { meet, gap, contacts, side: null };

    const frame: Float64Array = frameAt(carrier);
    for (let corner: number = 0; corner < core.count; ++corner) {
      const x: number = core.vertices[3 * corner];
      const y: number = core.vertices[3 * corner + 1];
      const z: number = core.vertices[3 * corner + 2];
      for (let axis: number = 0; axis < 3; ++axis)
        poses[7 * (pool +
          corner) +
          axis] =
          frame[axis] + frame[3 +
          3 * axis] * x + frame[4 +
          3 * axis] * y + frame[5 +
          3 * axis] * z;
    }
    const corners: readonly AutoMoviePhysicsClearanceReading.IReading[] = readGaps(
      one,
      {
        bodies: links,
        places: poses,
        pairs: Array.from({ length: core.count }, (_, corner) => ({
          type: "apart",
          a: other,
          b: pool + corner,
          gap: 0,
        })),
      },
    );
    if (corners.some(({ distance }) => distance === Infinity))
      return { meet, gap, contacts, side: null };
    const sign: 1 | -1 = head ? -1 : 1;
    let side: ILooseSpot | null = null;
    let sides: ILooseSides | null = null;
    if (sheet && gap <= 0) {
      const base: Float64Array = frameAt(other);
      const kept = sidesByPair
        ? sidesByPair.get(a * solids.length + b)
        : spots.find((spot) => spot.a === a && spot.b === b && spot.kind === "side");
      sides = readSides(
        sheet, corners.map((_, corner) => {
          const at: number = 7 * (pool + corner);
          return turnInto(base, 0, poses[at] - base[0], poses[at + 1] - base[1], poses[at + 2] - base[2]);
        }), corners.map(({ distance }) => distance), kept ? { corner: kept.id, foot: kept.foot, through: kept.slip[0] > 0 } : null);
      side =
        { a, b, id: sides.kept.corner, kind: "side", slip: [Number(sides.kept.through), 0, 0], foot: sides.kept.foot, sunk: 0, slides: false };
    }
    const listed: readonly ILooseSunken[] = corners.map(
      ({ distance, normal, pointA }, corner): ILooseSunken => {
        const turned: 1 | -1 = sides?.through[corner] ? -1 : 1;
        const depth: number = core.radius - turned * (distance + CORNER);
        const x: number = turned * normal.x;
        const y: number = turned * normal.y;
        const z: number = turned * normal.z;
        return {
          depth,
          normal: [sign * x, sign * y, sign * z],
          place: [
            pointA.x - (depth / 2) * x,
            pointA.y - (depth / 2) * y,
            pointA.z - (depth / 2) * z,
          ],
        };
      },
    );
    // The nearest point counts by itself only where no corner is as deep.
    // Behind the middle of a solid it leads out on the wrong side, against the corners that went through.
    const single: readonly ILooseContact[] = listed.some(
      ({ depth }) => depth >= -gap - 2 * CORNER,
    )
      ? []
      : contacts.filter(
          ({ normal: [x, y, z] }) => !listed.some(({ normal }, corner) => sides?.through[corner] && normal[0] * x + normal[1] * y + normal[2] * z < 0),
        );
    return {
      meet, gap, side,
      contacts: levels ? numberPressed([...single, ...pressCorners(core, frame, listed, head ? 1 : -1, levels)])
        : [...single, ...listed.map((own, corner) => ({ ...own, id: 2 * corner, area: 0, growth: 0, part: 1, round: core.radius }))],
    };
  });
}

/** Place and attitude of one link as a frame that stands. */
function frameOf(poses: Float64Array, link: number): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  const at: number = 7 * link;
  out[0] = poses[at];
  out[1] = poses[at + 1];
  out[2] = poses[at + 2];
  writeAttitude(
    poses[at + 3],
    poses[at + 4],
    poses[at + 5],
    poses[at + 6],
    out,
    3,
  );
  return out;
}
