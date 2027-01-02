import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { FRAME } from "../influence/FRAME";
import { boundAttitude } from "../influence/boundAttitude";
import { boundMove } from "../influence/boundMove";
import { carryBound } from "../influence/carryBound";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { readMoveFrame } from "../influence/readMoveFrame";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { SPARE } from "./SPARE";
import { boundSolidStep } from "./boundSolidStep";
import { placeMove } from "./placeMove";

/**
 * Give the movement of a body that stays at one place of a solid.
 *
 * @param state About the centre of mass at the begin. Its speeds are not read.
 */
export function rideSolid(
  solid: AutoMoviePhysicsInfluencePreparing.IMove,
  state: Float64Array,
  start: number,
  end: number,
): IFlightWay {
  const values = new Float64Array(7);
  const rates = new Float64Array(7);
  const frame: Float64Array = new Float64Array(FRAME);
  const read = (
    second: number,
    initial: boolean = false,
    side?: "left" | "right",
  ): { readonly place: IAutoMovieVector3; readonly attitude: IAutoMovieQuaternion } => {
    const own = values;
    if (initial) placeMove(solid, second, own, 0);
    else {
      readMoveFrame(solid, second, frame, 0, side ?? (second < end ? "right" : "left"), own, rates);
      const x = own[3];
      const y = own[4];
      const z = own[5];
      const w = own[6];
      const size = Math.sqrt(x * x + y * y + z * z + w * w);
      for (let k = 3; k < 7; ++k) own[k] /= size;
    }
    return {
      place: { x: own[0], y: own[1], z: own[2] },
      attitude: { x: own[3], y: own[4], z: own[5], w: own[6] },
    };
  };
  const first = read(start, true);
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(first.attitude);
  const lever: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    back,
    AutoMovieGeometryVector3.subtract({ x: state[0], y: state[1], z: state[2] }, first.place),
  );
  const held: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(back, {
    x: state[3],
    y: state[4],
    z: state[5],
    w: state[6],
  });
  // A constant attitude makes the carried offset constant. Between place
  // knots the result is exactly cubic, including its two endpoint rates.
  // cutWay separately limits any changing centre of mass to a picture.
  const fixed = standsWithin(solid.attitude, start, end);
  const marks = listFrameSeconds(fixed ? solid.place : solid, start, end);
  const offset = upperProduct(upperHypot3(lever.x, lever.y, lever.z), 1 + SPARE);
  let saved: { from: number; to: number; spin: ReturnType<typeof boundAttitude> } | undefined;
  function bounds(from: number, to: number): ReturnType<typeof boundAttitude> {
    if (!saved || saved.from !== from || saved.to !== to)
      saved = { from, to, spin: boundAttitude(solid.attitude, from, to) };
    return saved.spin;
  }
  return {
    start,
    end,
    knots: [...new Set(marks)].filter((second) => second > start && second < end).sort((a, b) => a - b),
    step: fixed ? Infinity : PICTURE,
    cubicCentre: fixed,
    offsetJerk(from, to) {
      // For w = 2 Im(q' q^-1), differentiate the inverse twice.
      // With a,b,c bounding |q'|, |q''|, |q'''| divided by |q|,
      // |w''| <= 2(c + 3ab + 2a³). Three derivatives of the offset
      // add 3|w||w'| + |w|³, giving 2c + 18ab + 24a³ in total.
      const spin = bounds(from, to);
      if (!(spin.shortest > 0 && spin.shortest < Infinity)) return Infinity;
      const a = upperDiv(spin.speed, spin.shortest);
      const b = upperDiv(spin.acceleration, spin.shortest);
      const c = upperDiv(upperProduct(6, spin.cubic), spin.shortest);
      return upperProduct(offset, upperSum(2 * c, upperProduct(a,
        upperSum(upperProduct(18, b), upperProduct(24, upperProduct(a, a))))));
    },
    attitudeFourth(from, to) {
      const spin = bounds(from, to);
      if (!(spin.shortest > 0 && spin.shortest < Infinity)) return Infinity;
      const a = upperDiv(spin.speed, spin.shortest);
      const b = upperDiv(spin.acceleration, spin.shortest);
      const c = upperDiv(upperProduct(6, spin.cubic), spin.shortest);
      // For u=q/|q|, u'=Im(q' q^-1)u. Differentiate three times,
      // using (q^-1)'=-q^-1 q' q^-1 and q''''=0 between knots.
      const square = upperProduct(a, a);
      return upperSum(
        upperSum(upperProduct(8, upperProduct(a, c)), upperProduct(6, upperProduct(b, b))),
        upperProduct(square, upperSum(upperProduct(36, b), upperProduct(24, square))),
      );
    },
    carry: (from, to, reach) => boundSolidStep(solid, from, to, upperSum(reach, offset)),
    // Its place rests in the axes of the solid.
    pace: (from, to) =>
      carryBound(boundMove(solid, from, to), {
        reach: offset, speed: 0, turning: 0, acceleration: 0, twist: 0,
      }),
    read: (second, out, side): void => {
      const { place, attitude } = read(second, false, side);
      const far: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(attitude, lever);
      const now: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(attitude, held);
      const [a, b, c]: [number, number, number] = [
        frame[15],
        frame[16],
        frame[17],
      ];
      out.set([
        place.x + far.x,
        place.y + far.y,
        place.z + far.z,
        now.x,
        now.y,
        now.z,
        now.w,
        frame[12] + b * far.z - c * far.y,
        frame[13] + c * far.x - a * far.z,
        frame[14] + a * far.y - b * far.x,
        a,
        b,
        c,
      ]);
    },
  };
}
