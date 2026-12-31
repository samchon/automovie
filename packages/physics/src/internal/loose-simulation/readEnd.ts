import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FRAME } from "../influence/FRAME";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseReader } from "./ILooseReader";
import { placeEndSite } from "./placeEndSite";
import { readMade } from "./readMade";
import { readSeat } from "./readSeat";
import { spotEnd } from "./spotEnd";
import { squared } from "./squared";

/**
 * Read where one end of a hold is at a second, and its frame when it has one.
 *
 * Points whose matter tells no single attitude, such as a cord that points straight back, have that of the
 * root of their body, which is told.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param side Whether something that leads counts as it was before a jump at the second or as it goes on.
 */
export function readEnd(
  one: ILooseReader,
  given: ILooseEnd,
  places: Float64Array,
  states: Float64Array,
  second: number,
  side: "left" | "right" = "right",
): ILooseEndReading {
  const end: ILooseEnd = spotEnd(given, second, side);
  const { points, weights, mover, rigid, own: at, site, made } = end;
  if (made)
    return readMade(readEnd, one, { made, own: at }, places, states, second, side);
  if (mover >= 0 || rigid >= 0) {
    const frame: Float64Array = readSeat(one, end, states, second, side);
    return {
      place: [frame[0], frame[1], frame[2]],
      frame,
      line: null,
      reach: Infinity,
    };
  }
  const place: [number, number, number] = [0, 0, 0];
  for (const [k, point] of points.entries())
    for (let axis: number = 0; axis < 3; ++axis)
      place[axis] += weights[k] * places[3 * point +
      axis];
  if (!site) return { place, frame: null, line: null, reach: Infinity };

  const { statement, site: { tangent, rotation: rest }, offset } = site;
  const { rotation: root, own, place: ask } = placeEndSite(
    one,
    site,
    places,
    states,
    second,
    side,
  );
  const placed = ask(new Float64Array(own.length), { x: 0, y: 0, z: 0 });
  if (!placed && one.report.once(`site/${statement}`))
    one.report.tell("undecided", [statement, second], "matter that tells one attitude", `The points of a frame of statement ${statement} tell no single attitude at second ${second}, because they lie on one place or point straight back. It has the attitude of the root of its body then.`, "Name points that lie apart, or hold the place alone.", [statement]);
  const rotation: IAutoMovieQuaternion = placed?.at.rotation ??
    AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(root, rest));
  const beside: IAutoMovieVector3 = offset
    ? AutoMovieGeometryQuaternion.rotateVector(rotation, offset)
    : { x: 0, y: 0, z: 0 };
  const position: IAutoMovieVector3 = {
    x: place[0] + beside.x,
    y: place[1] + beside.y,
    z: place[2] + beside.z,
  };
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame({ position, rotation }, frame, 0);
  const whole: ILooseEndReading = {
    place: [position.x, position.y, position.z],
    frame,
    line: null,
    reach: one.distance,
  };
  if (!placed) return whole;
  if (!tangent) {
    let far: number = 0;
    for (let at: number = 0; at < own.length; at += 3)
      far =
        Math.max(far, squared(own[at] - place[0]) + squared(own[at + 1] - place[1]) + squared(own[at + 2] - place[2]));
    return { ...whole, reach: Math.sqrt(far) };
  }
  const along: [number, number, number] = [0, 0, 0];
  for (const [k, share] of tangent.entries())
    for (
    let axis: number = 0;
    axis < 3;
    ++axis
  )
    along[axis] += share * own[3 * k +
    axis];
  const reach: number = Math.sqrt(
    along[0] * along[0] + along[1] * along[1] + along[2] * along[2],
  );
  return {
    ...whole,
    line: [along[0] / reach, along[1] / reach, along[2] / reach],
    reach,
  };
}
