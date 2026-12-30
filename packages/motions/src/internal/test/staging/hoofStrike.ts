import type { IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { held } from "../../statement/held";
import { onPart } from "../../statement/onPart";
import { shifted } from "../../statement/shifted";
import { sum } from "../../statement/sum";
import { STAGE_START } from "./STAGE_START";

/** Keep the initial contact point, with world axes even when the hoof or shank is tilted. */
export function hindTarget(height: number): IAutoMovieFrameReference {
  return shifted({
    type: "aligned", place: held(onPart("horse", "leftHind"), STAGE_START), attitude: { type: "world" },
  }, {
    y: sum({ value: height, factor: 0.35 }), z: sum({ value: height, factor: -0.5 }),
  });
}

/**
 * A backward kick while the other three hooves keep their initial purchase.
 *
 * @param given When it begins, and further wishes for the body. Absent, it begins with the staging and has none.
 */
export function hoofStrike(
  target: IAutoMovieFrameReference,
  { from = STAGE_START, free = [] }: Partial<Pick<AutoMovieMotionStrike.IStrike, "from" | "free">> = {},
): IAutoMovieStagingGroup {
  const stands = ["leftFore", "rightFore", "rightHind"] as const;
  return AutoMovieMotionStrike.strike({
    id: "kick", from, end: onPart("horse", "leftHind"), target, speed: { along: { x: 0, y: 0, z: -1 }, value: 4, tolerance: 0.3 },
    windup: { type: "place", turn: { x: 0, y: 0, z: 0.4 } }, between: { a: { bodies: ["horse"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
    preparation: 0.6, delivery: 0.2, finish: 0.4, balanced: [], root: null, named: [], free,
    bearings: stands.map((end) => ({ type: "stays" as const, end: onPart("horse", end), on: onPart("ground", "top") })),
  });
}
