import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "@automovie/motions";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { digest } from "../internal/digest.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measurePerformance } from "../internal/measurePerformance.ts";
import { withCompiler } from "../internal/withCompiler.ts";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/workloads/longChain.ts", line: 1, column: 1,
};

/** One performer whose actions follow each other, which costs what the chain costs and nothing else. */
export const longChain: IMotionWorkload<loadCast.ISource> = {
  name: "long-chain",
  inputs: [{ actions: ["40"] }],
  load: loadCast,
  async run(source: loadCast.ISource, { input, seed, report }: IMotionWorkload.ITrial): Promise<void> {
    const { AutoMovieMotionHumanChain, AutoMovieMotionHumanEveryday } = source.motions;
    const subject: string = "performer";
    let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject(subject);
    for (let index: number = 0; index < Number(input.actions); ++index)
      chain = chain.play({
        id: `stand-${index}`, location: LOCATION,
        ...AutoMovieMotionHumanEveryday.stand({ hold: 1, sway: 0 }),
      });
    const declaration: IAutoMovieMotionPerformance = {
      type: "performance", id: "long-chain", location: LOCATION,
      performers: [{
        id: subject, location: LOCATION, seed: String(seed),
        source: {
          type: "spawn", subject: source.person,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: chain.actions,
      }],
    };
    withCompiler(source.compiler, (compiler: AutoMovieCompiler): void => report(measurePerformance({
      inputHash: digest(declaration),
      seed,
      props: [],
      prepare: () => compiler.motion.author.prepare(declaration, { keypoints: [subject] }),
    })));
  },
  required: () => PERFORMANCE_FIELDS,
};
