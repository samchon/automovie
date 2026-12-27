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
  { kind, count }: { readonly kind: "plank" | "curl"; readonly count?: number },
): IMotionStage {
  const human: IAutoMovieHumanInput = sdkBody("athlete");
  const { moment } = sdkFrames;
  const stage = (still: number): IMotionStage["staging"] =>
    sdkStage(compiler, {
      id: `${kind}-set`, end: moment("set/end"), people: [{ human, at: { x: 0, z: 0 } }],
      statements: [AutoMovieMotionExercise.exercise({
        id: "set", from: moment("start"), body: human.id, kind, side: "right", still,
        ...(count === undefined ? {} : { count }),
      })],
    });
  return { declarations: [human], staging: stage(0.2), edited: stage(0.25) };
}
