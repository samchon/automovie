import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { ILooseCase } from "./ILooseCase";

/** A pair of which nothing can be read is so far apart that nothing happens between both. */
const FAR: AutoMoviePhysicsClearanceReading.IReading = {
  distance: Infinity,
  exact: false,
  pointA: { x: 0, y: 0, z: 0 },
  pointB: { x: 0, y: 0, z: 0 },
  normal: { x: 0, y: 1, z: 0 },
};

/** Read the distances of some pairs. One that cannot be read counts as far, which is told once. */
export function readGaps(
  { report }: Pick<ILooseCase, "report">,
  props: AutoMoviePhysicsClearanceReading.IProps,
): readonly AutoMoviePhysicsClearanceReading.IReading[] {
  const read = AutoMoviePhysicsClearanceReading.read(props);
  if (!read.success && report.once("gaps")) report.take(read);
  return read.value.map((one) => one ?? FAR);
}
