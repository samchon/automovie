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
  one: Pick<ILooseCase, "report"> & Partial<Pick<ILooseCase, "links" | "clearance">>,
  props: AutoMoviePhysicsClearanceReading.IProps,
): readonly AutoMoviePhysicsClearanceReading.IReading[] {
  if (one.clearance && one.links === props.bodies) {
    const raw = one.clearance.readBatch(props.pairs, props.places, props.near);
    const out: AutoMoviePhysicsClearanceReading.IReading[] = new Array(
      raw.length,
    );
    let hadNull: boolean = false;
    for (let i: number = 0; i < raw.length; ++i) {
      const entry = raw[i];
      if (entry === null) {
        hadNull = true;
        out[i] = FAR;
      } else {
        out[i] = entry;
      }
    }
    if (hadNull && one.report.once("gaps"))
      one.report.take(AutoMoviePhysicsClearanceReading.read(props));
    return out;
  }
  const read = AutoMoviePhysicsClearanceReading.read(props);
  if (!read.success && one.report.once("gaps")) one.report.take(read);
  return read.value.map((oneReading) => oneReading ?? FAR);
}
