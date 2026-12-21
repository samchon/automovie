import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, onTestFinished } from "vitest";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { analyticHuman } from "./analyticHuman";
import { movementRig } from "./movementRig";

/** A located occurrence before binding it to the human in a test. */
export type IHumanPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "law" | "binding" | "name">;

/** The test owns the compiler until the last read or deliberately refused request. */
export function motionSession(): AutoMovieCompiler {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  return compiler;
}

export namespace motionSession {
  /** One bounded memo store per test file. Each request owns a fresh declaration entry. */
  export function file(): () => AutoMovieCompiler {
    let owner: AutoMovieCompiler | undefined;
    let next = 0;
    afterAll(() => {
      owner?.close();
      owner = undefined;
    });
    return () => {
      owner ??= new AutoMovieCompiler();
      const entry = owner.open(`test/${++next}`);
      onTestFinished(() => {
        const cleared = entry.replace([]);
        if (!cleared.success) assert.fail(JSON.stringify(cleared.errors));
      });
      return entry;
    };
  }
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
      subject: analyticHuman({ id: id + "-body", location }),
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
