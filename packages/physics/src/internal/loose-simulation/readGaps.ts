import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { ILooseCase } from "./ILooseCase";

/** A pair of which nothing can be read is so far apart that nothing happens between both. */
const FAR: AutoMoviePhysicsClearanceReading.IReading = {
  distance: Infinity, exact: false, pointA: { x: 0, y: 0, z: 0 }, pointB: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 },
};

/** Read the distances of some pairs. When they cannot be read it is told, and all count as far. */
export function readGaps({ report }: Pick<ILooseCase, "report">, props: AutoMoviePhysicsClearanceReading.IProps): readonly AutoMoviePhysicsClearanceReading.IReading[] {
  const read = AutoMoviePhysicsClearanceReading.read(props);
  if (read.success) return read.value;
  if (report.once("gaps")) report.take(read);
  return props.pairs.map(() => FAR);
}
