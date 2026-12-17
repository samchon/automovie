import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanTerrain } from "../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { TRAVERSE_CUTS } from "./TRAVERSE_CUTS";
import { TRAVERSE_YIELDS } from "./TRAVERSE_YIELDS";

/** Take each authored footfall as the one before it ends, then stand. */
export function performTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.ITraverse>,
): ReturnType<typeof prepare> {
  const { steps, settle, lift, on }: AutoMovieMotionHumanTerrain.ITraverse =
    context.params;
  return prepare(context, {
    timing: {
      phases: [
        ...steps.map(({ seconds }, index) => ({
          name: `step${index + 1}`,
          length: seconds,
          fixed: true,
          event: false,
        })),
        { name: "arrived", length: settle, fixed: true },
      ],
    },
    operands: [
      AutoMovieMotionHumanBase.footwork<string>({
        start: "start",
        end: "arrived",
        steps: steps.map(({ seconds: _seconds, ...step }, index) => ({
          ...step,
          time: index + 1 === steps.length ? "arrived" : `step${index + 2}`,
        })),
        lift,
        on,
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<string>> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "footwork", index: 0 },
      parts: [],
      policy: {
        family: "traverseTerrain",
        decisive: "arrived",
        interrupts: TRAVERSE_CUTS,
        yields: TRAVERSE_YIELDS,
      },
    }),
  );
