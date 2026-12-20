import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished } from "vitest";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { M_AVERAGE } from "../people/M_AVERAGE";
import { movementRig } from "./movementRig";

/** A located occurrence before binding it to the human in a test. */
export type IHumanPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "law" | "binding" | "name">;

/** The test owns the compiler until the last read or deliberately refused request. */
export function motionSession(): AutoMovieCompiler {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  return compiler;
}

/** A stationary interval with the requested length in film seconds. */
export function heldPose(name: string, seconds: number): IHumanPlay {
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [],
      policy: {},
    },
    binding: { timing: { phases: [{ name: "hold", length: seconds, fixed: true }] } },
  };
}

/** An independent subject with one occurrence for each named play. */
export function humanPerformer(
  location: IAutoMovieCompilerLocation,
  id: string,
  plays: readonly IHumanPlay[],
  frame: IAutoMovieRigidTransform = movementRig.ORIGIN,
): IAutoMovieMotionPerformance.IPerformer {
  let track = AutoMovieMotionHumanChain.subject(id);
  for (const play of plays)
    track = track.play({ id: play.name, location, ...play });
  return {
    id,
    location,
    source: {
      type: "spawn",
      subject: { type: "human", id: id + "-body", location, parameters: M_AVERAGE.params },
      frame,
    },
    actions: track.actions,
  };
}

/** Require a successful film sample and preserve every compiler finding on failure. */
export function readPerformance(
  reader: IAutoMoviePerformanceReader,
  filmSecond: number,
): IAutoMoviePerformanceReader.ISample {
  const result = reader.read({ filmSecond });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}
