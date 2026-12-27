import type { IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { onPart } from "../../statement/onPart";
import { shifted } from "../../statement/shifted";
import { STAGE_START } from "./STAGE_START";
import { worldAt } from "./worldAt";

/** A palm strike from two planted soles, with an optional step onto the front foot. */
export function handStrike(
  front: IAutoMovieVector3,
  rear: IAutoMovieVector3,
  ahead: number,
  target: IAutoMovieVector3,
): IAutoMovieStagingGroup {
  const foothold: IAutoMovieVector3 = { ...front, y: 0, z: front.z + ahead };
  // The ground bears a whole sole. A bare place in the world has no border and bears a point of it.
  const stands = (end: string, { x, z }: IAutoMovieVector3) => ({ type: "on", end: onPart("person", end), on: shifted(onPart("ground", "top"), { x, z }) }) as const;
  return AutoMovieMotionStrike.strike({
    id: "blow", from: STAGE_START, end: onPart("person", "rightPalm"), target: worldAt(target), speed: null,
    windup: { type: "joints", joints: [
      { coordinate: { body: "person", of: "rightUpperArm", axis: "x" }, begins: 0.3, turn: -20, at: 65, share: 0.7 },
      { coordinate: { body: "person", of: "rightLowerArm", axis: "flexion" }, begins: 0.2, turn: 110, at: 40, share: 0.7 },
    ] },
    between: { a: { bodies: ["person"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.4, balanced: [], root: null, named: [], free: [],
    bearings: [
      // The foot that steps pushes off first.
      ...(ahead === 0 ? [] : [{ ...stands("leftSole", front), since: STAGE_START, until: { ...STAGE_START, offset: 0.3 } }]),
      { ...stands("leftSole", foothold), since: ahead === 0 ? STAGE_START : { type: "instant", id: "blow/turn" }, until: null },
      { ...stands("rightSole", rear), since: STAGE_START, until: null },
    ],
  });
}
