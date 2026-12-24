import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { IFlightWay } from "./IFlightWay";
import { aimBounce } from "./aimBounce";
import { aimFlight } from "./aimFlight";
import { checkFlight } from "./checkFlight";
import { prepareFlightCase } from "./prepareFlightCase";
import { prepareForcedWay } from "./prepareForcedWay";
import { readTop } from "./readTop";
import { walkFlight } from "./walkFlight";
import { writeRoot } from "./writeRoot";

/** Find the begin that the wishes ask for, and follow the body from there. */
export function flyBody(props: AutoMoviePhysicsFlight.IProps): IAutoMovieStagingResult<AutoMoviePhysicsFlight.IFlight> {
  const producer: string = "AutoMoviePhysicsFlight.fly";
  const { body: { body: number }, interval, start, wishes, tolerance } = props;
  const { start: begins, end } = interval;
  if (!(end > begins))
    return refuseInfluence(producer, "range", [begins, end], "an end behind the begin", `The flight of body ${number} begins at second ${begins} and ends at ${end}.`, "Give the flight a length.");
  if (!(tolerance.distance > 0 && tolerance.angle > 0))
    return refuseInfluence(producer, "range", [tolerance.distance, tolerance.angle], "tolerances above 0", "Without an error that counts as met no search ends.", "Give a distance and an angle above 0.");
  const prepared = prepareFlightCase(producer, props, begins, end);
  if (!prepared.success) return prepared;
  const given = prepared.value;
  const aimed = aimFlight(producer, given, start, wishes, begins);
  if (!aimed.success) return aimed;
  const { arrival, sensitivity } = aimed.value;
  let { state, decides, chosen } = aimed.value;
  // The timing does not know the end, so its flights may differ by the time that counts as met.
  if (arrival !== null && begins + arrival > end + tolerance.time)
    return refuseInfluence(producer, "range", [begins + arrival, end], `an arrival up to second ${end}`, `Body ${number} gets to its last place at second ${begins + arrival}, and the flight ends at ${end}.`, "Let the flight last as long as its timing says, or state the second of the arrival.");

  const [touch, further] = wishes.filter((wish) => wish.type === "touch");
  const places = wishes.filter((wish) => wish.type === "place");
  if (touch && start.velocity === null) {
    const last = places.find(({ second }) => second !== null) ?? places[places.length - 1];
    if (further)
      return refuseInfluence(producer, "unsupported", [touch.statement, further.statement], "one touch on the way", `Statements ${touch.statement} and ${further.statement} ask for two touches of one flight.`, "State the place that it reaches after the first touch, and begin another flight there.");
    if (arrival === null)
      return refuseInfluence(producer, "missing", touch.statement, "a place behind the touch", `Statement ${touch.statement} asks for a touch, and nothing tells where the body goes from there.`, "State the place that it gets to, or its speed.");
    const bounced = aimBounce(producer, given, state, begins, touch, last, arrival);
    if (!bounced.success) return bounced;
    ({ state } = bounced.value);
    decides = { ...decides, speed: [...decides.speed, touch.statement] };
    if (bounced.value.several && !chosen.includes("speed")) chosen = ["speed", ...chosen];
  }

  const flown = walkFlight(producer, given, state, begins, end);
  if (!flown.success) return flown;
  const { move, stretches, touches, exits, stopped, end: last, distance, angle } = flown.value;
  const { body, gravity, outside } = given;
  let top: number = 0;
  if (wishes.some(({ type }) => type === "height")) {
    // The height is that of the free flight, whatever it meets on the way up.
    const weight: number = Vector.length(gravity);
    const up: IAutoMovieVector3 = weight === 0 ? { x: 0, y: 0, z: 0 } : Vector.scale(gravity, -1 / weight);
    const rise: number = Math.max(0, state[7] * up.x + state[8] * up.y + state[9] * up.z);
    const way: IFlightWay | null = outside && prepareForcedWay(body, body.mass!, gravity, outside, state, begins, end, given.distance, given.angle);
    top = way ? readTop(way, up) : weight === 0 ? 0 : (rise * rise) / (2 * weight);
  }
  const fault = checkFlight(producer, given, wishes, decides, state, begins, top, flown.value);
  if (fault) return fault;
  const [, , , , , , , x, y, z, a, b, c] = writeRoot(body, begins, state, 1);
  return {
    success: true,
    value: {
      pieces: { body: number, interval: { start: begins, end: last }, holder: -1, place: move.place, attitude: move.attitude, coordinates: [], still: new Float64Array() },
      stretches, touches, exits, stopped, chosen, sensitivity,
      start: { linear: { x, y, z }, angular: { x: Math3.degrees(a), y: Math3.degrees(b), z: Math3.degrees(c) } },
      error: { distance, angle: Math3.degrees(angle) },
    },
  };
}
