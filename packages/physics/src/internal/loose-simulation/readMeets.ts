import type { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";

import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { FRAME } from "../influence/FRAME";
import { turnInto } from "../influence/turnInto";
import { writeAttitude } from "../influence/writeAttitude";
import { CORNER } from "./CORNER";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseContact } from "./ILooseContact";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseSides } from "./ILooseSides";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseSunken } from "./ILooseSunken";
import { listContacts } from "./listContacts";
import { listLevels } from "./listLevels";
import { numberPressed } from "./numberPressed";
import { placeLooseLinks } from "./placeLooseLinks";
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
 * @param places Places of the points of cords.
 * @param states Thirteen numbers for each rigid body.
 * @param spots What the pairs keep of the step before.
 * @param near Metres beyond which a pair is left out. Absent, all are read.
 */
export function readMeets(
  one: ILooseCase,
  meets: readonly ILooseMeet[],
  places: Float64Array,
  states: Float64Array,
  second: number,
  spots: readonly ILooseSpot[],
  near?: number,
  sharedPoses?: Float64Array,
): readonly ILooseNear[] {
  const { links, solids, masses, lengths } = one;
  if (!links || meets.length === 0) return [];
  const poses: Float64Array = sharedPoses ?? placeLooseLinks(one, places, states, second);
  const read: readonly AutoMoviePhysicsClearanceReading.IReading[] = readGaps(
    one,
    {
      bodies: links,
      places: poses,
      ...(near === undefined ? {} : { near }),
      pairs: meets.map(({ a, b }) => ({ type: "apart", a, b, gap: 0 })),
    },
  );
  const pool: number = solids.length + masses.length + lengths.length;
  const found: ILooseNear[] = [];
  for (const [index, meet] of meets.entries()) {
    const reading: AutoMoviePhysicsClearanceReading.IReading = read[index];
    if (
      reading.distance === Infinity ||
      (near !== undefined &&
      reading.distance >= near)
    )
      continue;
    const { a, b } = meet;
    const [head, tail]: readonly (Separation.ISeparationCore | null)[] = [
      links.cores[a][0],
      links.cores[b][0],
    ];
    const levels: readonly number[] | null = meet.rule.layers.length > 0
      ? listLevels(meet.rule.layers)
      : null;
    let contacts: readonly ILooseContact[] = listContacts(
      head,
      frameOf(poses, a),
      tail,
      frameOf(poses, b),
      reading,
      levels,
    );
    const core: Separation.ISeparationCore | null = head ?? tail;
    const [carrier, other]: [number, number] = head ? [a, b] : [b, a];
    const { sheet } = solids[other];
    let side: ILooseSpot | null = null;
    if (
      (!head ||
      !tail) &&
      core &&
      (core.count > 1 ||
      (sheet &&
      reading.distance <= 0))
    ) {
      const frame: Float64Array = frameOf(poses, carrier);
      for (let corner: number = 0; corner < core.count; ++corner) {
        const [x, y, z]: readonly number[] = [0, 1, 2].map(
          (axis) => core.vertices[3 * corner + axis],
        );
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
      if (corners.some(({ distance }) => distance === Infinity)) {
        found.push({ meet, gap: reading.distance, contacts, side });
        continue;
      }
      const sign: 1 | -1 = head ? -1 : 1;
      let sides: ILooseSides | null = null;
      if (sheet && reading.distance <= 0) {
        const base: Float64Array = frameOf(poses, other);
        const kept: ILooseSpot | undefined = spots.find(
          (spot) => spot.a === a && spot.b === b && spot.kind === "side",
        );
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
          const [x, y, z]: readonly number[] = [
            turned * normal.x,
            turned * normal.y,
            turned * normal.z,
          ];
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
        ({ depth }) => depth >= -reading.distance - 2 * CORNER,
      )
        ? []
        : contacts.filter(
            ({ normal: [x, y, z] }) => !listed.some(({ normal }, corner) => sides?.through[corner] && normal[0] * x + normal[1] * y + normal[2] * z < 0),
          );
      contacts = levels ? numberPressed([...single, ...pressCorners(core, frame, listed, head ? 1 : -1, levels)])
        : [...single, ...listed.map((own, corner) => ({ ...own, id: 2 * corner, area: 0, growth: 0, part: 1, round: core.radius }))];
    }
    found.push({ meet, gap: reading.distance, contacts, side });
  }
  return found;
}

/** Place and attitude of one link as a frame that stands. */
function frameOf(poses: Float64Array, link: number): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  const at: number = 7 * link;
  out.set(poses.subarray(at, at + 3), 0);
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
