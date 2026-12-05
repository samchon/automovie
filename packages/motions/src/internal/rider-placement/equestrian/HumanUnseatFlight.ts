import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanUnseatFlightFlight } from "./IHumanUnseatFlightFlight";
import { HUMAN_UNSEAT_FLIGHT_TAKE } from "./HUMAN_UNSEAT_FLIGHT_TAKE";
import { preparePosition } from "./preparePosition";
import { HUMAN_UNSEAT_FLIGHT_FRICTION } from "./HUMAN_UNSEAT_FLIGHT_FRICTION";

/**
 * Solve a flight from its release to the height `floor`.
 * Parameter origin: The root at the release.
 * Parameter velocity: Its velocity then.
 * Parameter push: The velocity the fall adds.
 * Parameter floor: The root's height when it lands.
 * Returns: The flight.
 */
export function HumanUnseatFlight(
  origin: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  push: IAutoMovieVector3,
  floor: number,
): IHumanUnseatFlightFlight {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const drop: number = origin.y - floor;
  // In the push phase the height above the landing is drop + vy t + (py / (2 TAKE) - g / 2) t^2.
  const a: number = push.y / (2 * HUMAN_UNSEAT_FLIGHT_TAKE) - g / 2;
  const early: number | undefined = first(a, velocity.y, drop);
  const position: (t: number) => IAutoMovieVector3 = preparePosition(
    origin,
    velocity,
    push,
  );
  let land: number;
  if (drop <= 0) land = 0;
  else if (early !== undefined && early <= HUMAN_UNSEAT_FLIGHT_TAKE) land = early;
  else {
    const top: IAutoMovieVector3 = position(HUMAN_UNSEAT_FLIGHT_TAKE);
    const rise: number = velocity.y + push.y - g * HUMAN_UNSEAT_FLIGHT_TAKE;
    land =
      HUMAN_UNSEAT_FLIGHT_TAKE +
      (rise + Math.sqrt(rise * rise + 2 * g * (top.y - floor))) / g;
  }
  const landed: IAutoMovieVector3 = {
    ...position(land),
    y: floor,
  };
  const level: IAutoMovieVector3 = {
    x: velocity.x + push.x * Math.min(1, land / HUMAN_UNSEAT_FLIGHT_TAKE),
    y: 0,
    z: velocity.z + push.z * Math.min(1, land / HUMAN_UNSEAT_FLIGHT_TAKE),
  };
  return {
    origin,
    velocity,
    push,
    land,
    landed,
    slide: level,
    stop: AutoMovieEngineVector3.length(level) / (HUMAN_UNSEAT_FLIGHT_FRICTION * g),
  };
}

/**
 * The least positive root of a t^2 + b t + c = 0, if any.
 */
function first(a: number, b: number, c: number): number | undefined {
  if (Math.abs(a) < 1e-12) return b < 0 ? -c / b : undefined;
  const d: number = b * b - 4 * a * c;
  if (d < 0) return undefined;
  const near: number = (-b + Math.sqrt(d)) / (2 * a);
  const far: number = (-b - Math.sqrt(d)) / (2 * a);
  if (near > 0) return far > 0 ? Math.min(near, far) : near;
  return far > 0 ? far : undefined;
}

export { HUMAN_UNSEAT_FLIGHT_TAKE } from "./HUMAN_UNSEAT_FLIGHT_TAKE";

export { HUMAN_UNSEAT_FLIGHT_FRICTION } from "./HUMAN_UNSEAT_FLIGHT_FRICTION";

export type { IHumanUnseatFlightFlight } from "./IHumanUnseatFlightFlight";

export { prepareHumanUnseatFlightAt } from "./prepareHumanUnseatFlightAt";
