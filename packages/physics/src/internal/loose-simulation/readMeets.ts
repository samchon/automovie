import type { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { FRAME } from "../influence/FRAME";
import { writeAttitude } from "../influence/writeAttitude";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseContact } from "./ILooseContact";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseSunken } from "./ILooseSunken";
import { CORNER } from "./CORNER";
import { listContacts } from "./listContacts";
import { listLevels } from "./listLevels";
import { numberPressed } from "./numberPressed";
import { placeLooseLinks } from "./placeLooseLinks";
import { pressCorners } from "./pressCorners";

/**
 * Read how solids of rigid bodies lie on other solids.
 *
 * Two convex solids are cut against each other. Against a surface of triangles or a ground
 * each corner of the convex one is read by itself, because such a surface has no one face
 * and may end below the solid.
 *
 * An open surface has two sides, and a corner that went through it is near the wrong one. It
 * lies on the other side than the middle of its solid, and no farther from the surface than
 * the solid lies deep in it. A corner beside the end of the surface lies farther.
 *
 * @param places Places of the points of cords.
 * @param states Thirteen numbers for each rigid body.
 * @param near Metres beyond which a pair is left out. Absent, all are read.
 */
export function readMeets(
  one: ILooseCase,
  meets: readonly ILooseMeet[],
  places: Float64Array,
  states: Float64Array,
  second: number,
  near?: number,
): IAutoMovieStagingResult<readonly ILooseNear[]> {
  const { links, solids, masses, lengths } = one;
  if (!links || meets.length === 0) return { success: true, value: [] };
  const poses: Float64Array = placeLooseLinks(one, places, states, second);
  const read = AutoMoviePhysicsClearanceReading.read({
    bodies: links, places: poses, ...(near === undefined ? {} : { near }),
    pairs: meets.map(({ a, b }) => ({ type: "apart", a, b, gap: 0 })),
  });
  if (!read.success) return read;
  const pool: number = solids.length + masses.length + lengths.length;
  const found: ILooseNear[] = [];
  for (const [index, meet] of meets.entries()) {
    const reading = read.value[index];
    if (near !== undefined && reading.distance >= near) continue;
    const { a, b } = meet;
    const [head, tail]: readonly (Separation.ISeparationCore | null)[] = [links.cores[a][0], links.cores[b][0]];
    const levels: readonly number[] | null = meet.rule.layers.length > 0 ? listLevels(meet.rule.layers) : null;
    let contacts: readonly ILooseContact[] = listContacts(head, frameOf(poses, a), tail, frameOf(poses, b), reading, levels);
    const core: Separation.ISeparationCore | null = head ?? tail;
    if ((!head || !tail) && core && core.count > 1) {
      const [carrier, other]: [number, number] = head ? [a, b] : [b, a];
      const frame: Float64Array = frameOf(poses, carrier);
      for (let corner: number = 0; corner < core.count; ++corner) {
        const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => core.vertices[3 * corner + axis]);
        for (let axis: number = 0; axis < 3; ++axis)
          poses[7 * (pool + corner) + axis] = frame[axis] + frame[3 + 3 * axis] * x + frame[4 + 3 * axis] * y + frame[5 + 3 * axis] * z;
      }
      const corners = AutoMoviePhysicsClearanceReading.read({
        bodies: links, places: poses, pairs: Array.from({ length: core.count }, (_, corner) => ({ type: "apart", a: other, b: pool + corner, gap: 0 })),
      });
      if (!corners.success) return corners;
      const sign: 1 | -1 = head ? -1 : 1;
      const middle: readonly number[] = [0, 1, 2].map((axis) =>
        frame[axis] + frame[3 + 3 * axis] * core.centre[0] + frame[4 + 3 * axis] * core.centre[1] + frame[5 + 3 * axis] * core.centre[2]);
      const listed: readonly ILooseSunken[] = corners.value.map(({ distance, normal, pointA }): ILooseSunken => {
        const away: number = distance + CORNER;
        const through: boolean = away >= 0 && away <= 2 * CORNER - reading.distance
          && (middle[0] - pointA.x) * normal.x + (middle[1] - pointA.y) * normal.y + (middle[2] - pointA.z) * normal.z < 0;
        const side: 1 | -1 = through ? -1 : 1;
        const depth: number = core.radius - side * away;
        const [x, y, z]: readonly number[] = [side * normal.x, side * normal.y, side * normal.z];
        return {
          depth, normal: [sign * x, sign * y, sign * z],
          place: [pointA.x - (depth / 2) * x, pointA.y - (depth / 2) * y, pointA.z - (depth / 2) * z],
        };
      });
      // The nearest point counts by itself only where no corner is as deep.
      const single: readonly ILooseContact[] = listed.some(({ depth }) => depth >= -reading.distance - 2 * CORNER) ? [] : contacts;
      contacts = levels ? numberPressed([...single, ...pressCorners(core, frame, listed, head ? 1 : -1, levels)])
        : [...single, ...listed.map((own, corner) => ({ ...own, id: 2 * corner, area: 0, growth: 0, part: 1 }))];
    }
    found.push({ meet, gap: reading.distance, contacts });
  }
  return { success: true, value: found };
}

/** Place and attitude of one link as a frame that stands. */
function frameOf(poses: Float64Array, link: number): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  const at: number = 7 * link;
  out.set(poses.subarray(at, at + 3), 0);
  writeAttitude(poses[at + 3], poses[at + 4], poses[at + 5], poses[at + 6], out, 3);
  return out;
}
