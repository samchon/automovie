import type {
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../action-cuts/defineHumanCuts";
import type { IImplementAddress } from "../IImplementAddress";
import type { AddressMode } from "./AddressMode";

/**
 * Plant the feet, lean on them as a prerequisite whose refusal keeps only the
 * family, then place the hands over the settled stance. Operands are the
 * footwork, the optional lean, then the hands. A held implement is admitted
 * only when its move is reached, after the stance and lean succeed.
 */
export function compileAddress(
  family: IImplementAddress["family"],
  leaning: boolean,
  mode: AddressMode,
): ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  // The lean extends the hands' context, otherwise they layer on the stance.
  const first: number = leaning ? 2 : 1;
  const layer: Pick<Extract<IAutoMovieMotionHumanPart, { type: "input" }>, "over"> = leaning
    ? {}
    : { over: [0] };
  // The lean's published slot precedes the hands.
  const left: number = leaning ? 3 : 1;
  const hands: IAutoMovieMotionHumanPart[] =
    mode === "rehearse"
      ? [
          { type: "input", operation: "reachArm", index: first, ...layer },
          {
            type: "input",
            operation: "reachArm",
            index: first + 1,
            requires: [left],
            ...layer,
          },
        ]
      : mode === "move"
        ? [{ type: "input", operation: "moveHeld", index: first, ...layer }]
        : [];
  return AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "supported", index: 0 },
    base: { type: "input", operation: "footwork", index: 0 },
    ...(leaning ? { stages: [{ operation: "trunkLean", index: 1, over: [0], extend: [0, 1] } satisfies IAutoMovieMotionHumanStage] } : {}),
    parts: [
      ...(leaning ? [{ type: "slot", slot: 1 } satisfies IAutoMovieMotionHumanPart] : []),
      ...hands,
    ],
    policy: {
      family,
      decisive: "ready",
      yields: ["head"],
      interrupts: defineHumanCuts({
        rows: [
          { target: family, window: "fromRelax", blend: "deliberate" },
          { target: "stand", window: "fromRelax", blend: "deliberate" },
        ],
      }),
    },
  });
}
