import type { IAutoMovieNumberLength } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { sized } from "./sized";

/** The spans of a body with arms and legs that places are counted in, so that a child and a tall person share one table. */
export function limbsOf(body: IAutoMovieMotionBody) {
  /** From the hips to a sole: how far a body steps, stands apart and sinks. */
  const legSpan: sized.ISpan = { body, to: "leftSole" };
  /** From the shoulder joint to the palm: how far a hand is from the trunk. */
  const armSpan: sized.ISpan = { body, from: "leftUpperArm", to: "leftPalm" };
  return {
    legSpan, armSpan,
    leg: (share: sized.INumber): IAutoMovieNumberLength => sized.of(legSpan, share),
    arm: (share: sized.INumber): IAutoMovieNumberLength => sized.of(armSpan, share),
    /** From one sole to the other one, as the body stands. */
    stance: (share: sized.INumber): IAutoMovieNumberLength => sized.of({ body, from: "leftSole", to: "rightSole" }, share),
    /** So many legs to the left, up and ahead. An axis that is not stated stays so. */
    legs: (place: sized.IPlace<sized.INumber>): sized.IShift => sized.place(legSpan, place),
    /** A place of the scene, or so many legs, as an author counts footfalls. */
    ways: (
      by: "leg" | "scene",
      place: sized.IPlace<sized.INumber>,
    ): sized.IShift => sized.place(by === "leg" ? legSpan : null, place),
    /** So many arms to the left, up and ahead. An axis that is not stated stays so. */
    arms: (place: sized.IPlace<sized.INumber>): sized.IShift => sized.place(armSpan, place),
  };
}
