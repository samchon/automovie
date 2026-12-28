import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlown } from "./IFlown";
import { findPass } from "./findPass";

/**
 * Judge each wish on the finished flight, and tell every one that it does not meet.
 *
 * All wishes share one begin, so those that did not decide it are met by chance or are in
 * the way of the others. What lies behind a stop is not judged, because the flight goes on
 * from there with another begin. What was told while the begin was found is not told again.
 *
 * @param decides Statements that decided the begin. A finding names them beside the missed one.
 * @param begin State about the centre of mass at the begin.
 * @param top Metres that it rises above the begin.
 */
export function checkFlight(
  { report, near, close }: IFlightCase,
  wishes: readonly AutoMoviePhysicsFlight.IWish[],
  decides: IFlightAim["decides"],
  begin: Float64Array,
  begins: number,
  top: number,
  { move, end, stopped, touches }: IFlown,
): void {
  const read = (curve: IAutoMovieStagedCurve, second: number): Float64Array => {
    const out: Float64Array = new Float64Array(4);
    Cubic.readStagedCurve(curve, second, "left", out);
    return out;
  };
  const speed: IAutoMovieVector3 = { x: begin[7], y: begin[8], z: begin[9] };
  const miss = (
    statement: number,
    value: number,
    expected: string,
    reason: string,
    by: readonly number[] = decides.speed,
  ): void => {
    const others: readonly number[] = [...new Set(by)].filter(
      (other) => other !== statement,
    );
    report.tell(
      others.length === 0 ? "missed" : "conflict",
      [statement, ...others, value],
      expected,
      `${reason}${others.length === 0 ? "" : ` The begin is decided by statement ${others.join(" and ")}.`}`,
      "Drop or change one of the statements that bind its begin, or leave it open.",
    );
  };
  for (const wish of wishes) {
    const { statement } = wish;
    if (report.left.has(statement)) continue;
    if (
      (wish.type === "place" || wish.type === "attitude") &&
      wish.second !== null &&
      wish.second > end
    ) {
      if (!stopped)
        report.tell("range", [statement, wish.second], `a second up to ${end}`, `Statement ${statement} asks for something at second ${wish.second}, and the flight ends at ${end}.`, "Let the flight last longer, or state an earlier second.");
    } else if (wish.type === "place") {
      if (wish.second === null) {
        const { nearest: { distance: far } } = findPass(
          (second, out) =>
            Cubic.readStagedCurve(
              move.place,
              second,
              "left",
              out,
              out.subarray(3),
            ),
          wish.at,
          begins,
          end,
          near,
        );
        if (far > near && !stopped)
          miss(statement, far, `at most ${near} metres`, `The body passes the place of statement ${statement} at ${far} metres.`);
        continue;
      }
      const [own, wanted]: [Float64Array, Float64Array] = [
        read(move.place, wish.second),
        read(wish.at, wish.second),
      ];
      const dx: number = own[0] - wanted[0];
      const dy: number = own[1] - wanted[1];
      const dz: number = own[2] - wanted[2];
      const far: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (far > near)
        miss(statement, far, `at most ${near} metres`, `At second ${wish.second} the body is ${far} metres from the place of statement ${statement}.`);
    } else if (wish.type === "attitude") {
      const [own, wanted]: readonly IAutoMovieQuaternion[] = [move.attitude, wish.at].map(
        (curve) => {
          const [x, y, z, w] = read(curve, wish.second);
          return Quaternion.normalize({ x, y, z, w });
        },
      );
      const far: number = Vector.length(
        Rotation.rotationVectorLog(
          Quaternion.multiply(wanted, Quaternion.inverse(own)),
        ),
      );
      if (far > close)
        miss(statement, Math3.degrees(far), `at most ${Math3.degrees(close)} degrees`, `At second ${wish.second} the body misses the attitude of statement ${statement} by ${Math3.degrees(far)} degrees.`, decides.turning);
    } else if (wish.type === "speed") {
      const own: number = Vector.length(speed);
      // A speed that shifts the end by less than what counts as met is the same speed.
      const free: number = near / (end - begins);
      if (own < wish.least - free || own > wish.most + free)
        miss(statement, own, `${wish.least} to ${wish.most} metres per second`, `The body leaves with ${own} metres per second, which statement ${statement} does not admit.`);
    } else if (wish.type === "direction") {
      const along: number = Vector.dot(speed, wish.direction);
      const across: number = Vector.length(
        Vector.addScaled(speed, wish.direction, -along),
      );
      if (along < 0 || across * (end - begins) > near)
        miss(statement, Math3.degrees(Math3.atan2(across, along)), "the stated direction", `The body leaves ${Math3.degrees(Math3.atan2(across, along))} degrees off the direction of statement ${statement}.`);
    } else if (wish.type === "height") {
      if (Math.abs(top - wish.above) > near)
        miss(statement, top, `${wish.above} metres`, `The highest place of the flight lies ${top} metres above its begin, and statement ${statement} asks for ${wish.above}.`);
    } else if (
      !touches.some(({ solid }) => solid === wish.solid) &&
      stopped?.solid !== wish.solid
    )
      miss(statement, wish.solid, "a touch", `The body never meets solid ${wish.solid} of statement ${statement}.`);
  }
}
