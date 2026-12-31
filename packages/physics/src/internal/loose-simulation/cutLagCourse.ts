import type { ILagCourse } from "./ILagCourse";

/**
 * Take a part of a cubic way. It is the same cubic, so no place is read again.
 *
 * Within the way a held point goes on the cubic too. At both ends of the whole one it keeps what was read of its link.
 *
 * @param length Seconds of the whole way.
 * @param begin Seconds from its begin to that of the part.
 * @param end The same to the end of the part.
 */
export function cutLagCourse(course: ILagCourse, length: number, begin: number, end: number): ILagCourse {
  if (begin === 0 && end === length) return course;
  const { from, speeds, gains, jerks } = course;
  const placeAt = (t: number): Float64Array =>
    from.map((place, k) => place + t * (speeds[k]! + t * (gains[k]! / 2 + (t * jerks[k]!) / 6)));
  const speedAt = (t: number): Float64Array =>
    speeds.map((speed, k) => speed + t * (gains[k]! + (t * jerks[k]!) / 2));
  const first: Float64Array = begin === 0 ? speeds : speedAt(begin);
  return {
    from: begin === 0 ? from : placeAt(begin),
    to: end === length ? course.to : placeAt(end),
    speeds: first,
    gains: begin === 0 ? gains : gains.map((gain, k) => gain + begin * jerks[k]!),
    jerks,
    rates: course.rates,
    leads: begin === 0 ? course.leads : first,
    leaves: end === length ? course.leaves : speedAt(end),
  };
}
