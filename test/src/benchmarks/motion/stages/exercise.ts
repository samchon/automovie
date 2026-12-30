import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { AutoMovieMotionExercise } from "@automovie/motions";

import { sdkBody } from "../internal/sdkBody";
import { sdkFrames } from "../internal/sdkFrames";
import { sdkStage } from "../internal/sdkStage";
import type { IMotionStage } from "./IMotionStage";

/** One set of an exercise by a person who stands on the floor. The edit stands still a little longer at first. */
export function exercise(
  compiler: AutoMovieCompiler,
  does: { readonly kind: "plank" } | { readonly kind: "curl"; readonly count: number },
): IMotionStage {
  const human: IAutoMovieHumanInput = sdkBody("athlete");
  const { beside, moment, on } = sdkFrames;
  const stage = (still: number): IMotionStage["staging"] => {
    // Both soles stand 4 cm ahead of the middle of the floor.
    const start = { id: "set", from: moment("start"), body: human.id, ground: beside(on("floor", "top"), { z: 0.04 }), side: "right", still } as const;
    return sdkStage(compiler, {
      id: `${does.kind}-set`, end: moment("set/end"), people: [{ human, at: { x: 0, z: 0 } }],
      statements: [AutoMovieMotionExercise.exercise(does.kind === "plank" ? { ...start, kind: does.kind } : { ...start, kind: does.kind, count: does.count, overlap: 0.2 })],
    });
  };
  return { declarations: [human], staging: stage(0.2), edited: stage(0.25) };
}
