import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { digest } from "../internal/digest.ts";
import { measurePerformance } from "../internal/measurePerformance.ts";
import { withCompiler } from "../internal/withCompiler.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";

/** A stage that declares its performance and judges it. */
interface IHeldStage {
  stage(compiler: AutoMovieCompiler): IMotionStage;
  judge(compiler: AutoMovieCompiler): void;
}

interface ISource {
  readonly compiler: typeof Compiler;
  read(stage: string): IHeldStage;
}

/**
 * Performances whose holds overlap: supports that take turns, and two things
 * in one hand. Preparing and reading are timed apart from the judgment, and a
 * stage whose judgment fails is refused.
 */
export const heldStages: IMotionWorkload<ISource> = {
  name: "held-stages",
  inputs: [{ stage: ["ropeTraverse", "selectiveSetDown"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    compiler: read<typeof Compiler>("@automovie/compiler"),
    read: (stage: string): IHeldStage => read<Readonly<Record<string, IHeldStage>>>(`./stages/${stage}.ts`)[stage]!,
  }),
  async run(source: ISource, { input, seed, report }: IMotionWorkload.ITrial): Promise<void> {
    const held: IHeldStage = source.read(input.stage!);
    withCompiler(source.compiler, (compiler: AutoMovieCompiler): void => {
      const { declaration, request, props }: IMotionStage = held.stage(compiler);
      const row: IMotionWorkload.IReport = measurePerformance({
        inputHash: digest(declaration),
        seed,
        props,
        prepare: () => compiler.motion.author.prepare(declaration, request),
      });
      if (row.outcome === "measured")
        try {
          held.judge(compiler);
        } catch (error: unknown) {
          report({ ...row, outcome: "refused", errors: [error instanceof Error ? error.message : String(error)] });
          return;
        }
      report(row);
    });
  },
  required: () => PERFORMANCE_FIELDS,
};
