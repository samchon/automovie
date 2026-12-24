import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsFlightTiming } from "../../services/AutoMoviePhysicsFlightTiming";
import { refuseInfluence } from "../influence/refuseInfluence";
import { aimFlight } from "./aimFlight";
import { prepareFlightCase } from "./prepareFlightCase";

/** Find how long a body flies to its last place, whose second is not stated. */
export function timeFlight(props: AutoMoviePhysicsFlightTiming.IProps): IAutoMovieStagingResult<AutoMoviePhysicsFlightTiming.ITime> {
  const producer: string = "AutoMoviePhysicsFlightTiming.time";
  const { body: { body }, start, wishes, begins, tolerance } = props;
  if (!(tolerance.distance > 0 && tolerance.angle > 0))
    return refuseInfluence(producer, "range", [tolerance.distance, tolerance.angle], "tolerances above 0", "Without an error that counts as met no search ends.", "Give a distance and an angle above 0.");
  // A place with a second is no question of the time. An attitude decides where the root lies.
  const open = wishes.filter((wish) => wish.type !== "place" || wish.second === null);
  if (!open.some(({ type }) => type === "place"))
    return refuseInfluence(producer, "missing", body, "a place without a second", `Nothing tells where the flight of body ${body} ends.`, "State the place that it gets to, or the second at which the flight ends.");
  // How long it lasts is not known yet, so forces are taken as changing at every second.
  const prepared = prepareFlightCase(producer, { ...props, solids: [] }, begins, Infinity);
  if (!prepared.success) return prepared;
  const aimed = aimFlight(producer, prepared.value, start, open, begins);
  if (!aimed.success) return aimed;
  const { time } = aimed.value;
  if (!time)
    return refuseInfluence(producer, "unsupported", body, "an open speed at the begin", `Body ${body} leaves with a given speed, and forces that depend on its state act on it. Only its flight tells when it is at its place.`, "State the second at which the flight ends, or leave the speed open.");
  const { least, most, prefers } = time;
  return { success: true, value: { least, most, prefers } };
}
