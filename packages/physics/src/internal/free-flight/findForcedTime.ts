import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightPass } from "./IFlightPass";
import type { IFlightTime } from "./IFlightTime";
import type { IFlown } from "./IFlown";
import { listPasses } from "./listPasses";
import { walkFlight } from "./walkFlight";

/**
 * Find how long a body that leaves with a given speed flies to a place, under forces that depend on its state.
 *
 * Only its flight tells it, so the body is followed over the time that it would need without these
 * forces, and over twice that time while it is not there yet. It arrives where it is nearest for the
 * first time within what counts as met. A body that only went away in the second half of its flight does
 * not come back as far as this search tells. Then the nearest place of its flight counts, and is told.
 *
 * @param state About the centre of mass at the begin.
 * @param guess Seconds of the flight without the forces, above 0.
 */
export function findForcedTime(
  given: IFlightCase,
  state: Float64Array,
  begins: number,
  { statement, at }: AutoMoviePhysicsFlight.IWishPlace,
  guess: number,
): IFlightTime {
  const { report, near } = given;
  const only = (seconds: number): IFlightTime => ({
    least: seconds,
    most: seconds,
    prefers: seconds,
    several: false,
  });
  let seconds: number = guess;
  for (let round: number = 0;; ++round) {
    const told: IFindingReport = report.open();
    const { move, end }: IFlown = walkFlight(
      { ...given, report: told },
      state,
      begins,
      begins + seconds,
    );
    const passes: readonly IFlightPass[] = listPasses(
      move.place,
      at,
      begins,
      end,
    );
    // One that begins at the place has to leave it before it can get there.
    let away: boolean = false;
    let met: number = passes.findIndex(({ distance }) => {
      away ||= distance > near;
      return away && distance <= near;
    });
    while (
      met >= 0 &&
      met + 1 < passes.length &&
      passes[met +
      1].distance <= passes[met].distance
    )
      ++met;
    const parts: boolean = passes.every(
      ({ second, distance }, index) => index === 0 || second <= begins + seconds / 2 || distance >= passes[index - 1].distance,
    );
    const ends: boolean = round === DOUBLINGS || (round > 0 && parts);
    if (met >= 0 ? met + 1 < passes.length || ends : ends) {
      report.join(told);
      if (met >= 0) return only(passes[met].second - begins);
      if (passes[0].distance <= near) {
        report.tell(
          "range",
          [statement, begins],
          "a place that it has to get to",
          `The body is at the place of statement ${statement} when it leaves, and with the speed that is given it does not come back to it. Its flight there takes no time.`,
          "Change the speed, or move the place.",
        );
        return only(0);
      }
      const nearest: IFlightPass = passes.reduce(
        (best, one) => (one.distance < best.distance ? one : best),
      );
      report.tell(
        "missed",
        [statement, nearest.distance, nearest.second - begins],
        `a distance of at most ${near} metres`,
        `With the speed that is given, and under the forces that act on it, the body passes the place of statement ${statement} at ${nearest.distance} metres, ${nearest.second - begins} seconds after it leaves.`,
        "Leave the speed open, or move the place.",
        [statement],
      );
      return only(nearest.second - begins);
    }
    seconds *= 2;
  }
}

/**
 * Greatest number of times that the flight is made twice as long. What falls slowly through air needs
 * more time than its weight alone would give it, and 256 times that is a leaf from a high tower.
 */
const DOUBLINGS: number = 8;
