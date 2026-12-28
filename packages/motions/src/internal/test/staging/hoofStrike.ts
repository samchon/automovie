import type { IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { onPart } from "../../statement/onPart";
import { STAGE_START } from "./STAGE_START";
import { worldAt } from "./worldAt";

/**
 * A backward kick while the other three hooves keep their initial purchase.
 *
 * @param given When it begins, and further wishes for the body. Absent, it begins with the staging and has none.
 */
export function hoofStrike(
  target: IAutoMovieVector3,
  { from = STAGE_START, free = [] }: Partial<Pick<AutoMovieMotionStrike.IStrike, "from" | "free">> = {},
): IAutoMovieStagingGroup {
  const stands = ["leftFore", "rightFore", "rightHind"] as const;
  return AutoMovieMotionStrike.strike({
    id: "kick", from, end: onPart("horse", "leftHind"), target: worldAt(target), speed: { along: { x: 0, y: 0, z: -1 }, value: 4, tolerance: 0.3 },
    windup: { type: "place", turn: { x: 0, y: 0, z: 0.4 } }, between: { a: { bodies: ["horse"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
    preparation: 0.6, delivery: 0.2, finish: 0.4, balanced: [], root: null, named: [], free,
    bearings: stands.map((end) => ({ type: "stays" as const, end: onPart("horse", end), on: onPart("ground", "top") })),
  });
}
