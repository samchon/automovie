import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILagCourse } from "./ILagCourse";
import type { ILagMiss } from "./ILagMiss";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLagged } from "./ILooseLagged";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { cutLagCourse } from "./cutLagCourse";
import { lagFrame } from "./lagFrame";
import { swingLag } from "./swingLag";

/**
 * Let everything follow over a step in as many equal parts as it takes to prove that each of them stays within the tolerance.
 *
 * Where points hang and how they swing back is exact over a step of any length, once it is read. Only the distances between points
 * ask for a shorter time, because the lines between them turn. So the parts share the four readings of the step and read nothing.
 *
 * @param course Where all points would hang over the step.
 * @param count Parts with which it begins.
 * @param most Greatest number of parts.
 * @param miss Bounds each part. Without it the step is made in `count` parts, and `metres` is 0.
 * @returns The frames with the way of each and where its points would hang, and the greatest bound of a part, metres.
 */
export function lagParts(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  from: ILooseState,
  start: number,
  end: number,
  course: ILagCourse,
  count: number,
  most: number = count,
  miss: ILagMiss | null = null,
): {
  readonly frames: readonly ILooseFrame[];
  readonly ways: readonly ILooseLagged[];
  readonly courses: readonly ILagCourse[];
  readonly metres: number;
} {
  const length: number = end - start;
  const tolerance: number = one.distance;
  let before: number = Infinity;
  for (let parts: number = count, ends: boolean = miss === null || !miss.divides || count >= most;;) {
    const frames: ILooseFrame[] = [];
    const ways: ILooseLagged[] = [];
    const courses: ILagCourse[] = [];
    let [state, metres]: [ILooseState, number] = [from, 0];
    for (let part: number = 0; part < parts; ++part) {
      // A failed bound still costs this subdivision, but skips its point updates.
      one.work?.debit("operations");
      const first: number = part === 0 ? 0 : (length * part) / parts;
      const last: number = part + 1 === parts ? length : (length * (part + 1)) / parts;
      const [begin, stop]: readonly [number, number] = [start + first, part + 1 === parts ? end : start + last];
      const own: ILagCourse = cutLagCourse(course, length, first, last);
      if (miss !== null) metres = Math.max(metres, miss.part(state, own, stop - begin));
      if (metres > tolerance && !ends) break;
      const way: ILooseLagged = swingLag(one, span, lag, state, begin, stop, own);
      ways.push(way);
      courses.push(own);
      frames.push(lagFrame(one, span, lag, [], state, begin, stop, way));
      ({ state } = frames.at(-1)!);
    }
    if (ends || metres <= tolerance) return { frames, ways, courses, metres };
    // What the readings of the step miss does not fall with its parts, so more of them are of no use then.
    if (metres < Infinity && metres > FALLS * before) {
      ends = true;
      continue;
    }
    if (metres < Infinity) before = metres;
    // The bound falls with the third power of a part at least, and one that does not exist yet tells no number.
    const wanted: number = metres < Infinity && tolerance > 0
      ? Math.ceil(SPARES * parts * AutoMovieGeometryMath.pow(metres / tolerance, 1 / 3))
      : 2 * parts;
    parts = Math.min(most, 4 * parts, Math.max(parts + 1, wanted));
    ends = parts === most;
  }
}

/** Share of the bound before to which a greater number of parts has to bring it down. */
const FALLS: number = 0.8;

/** Factor on the number of parts that would just come out at the tolerance. */
const SPARES: number = 1.1;
