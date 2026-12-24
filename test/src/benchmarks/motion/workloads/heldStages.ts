import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";
import type * as Kinematics from "@automovie/kinematics";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { measureStaging } from "../internal/measureStaging.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";

type Stage = (compiler: AutoMovieCompiler) => IMotionStage;

interface ISource extends measureStaging.ISource {
  read(stage: string): Stage;
}

/**
 * Stagings whose holds overlap: supports that take turns, and two things in one hand. Each
 * demands what it promises, so a promise that is not kept stands among the findings.
 *
 * @todo The stages gain a quadruped on stepping stones and a gripper of three fingers.
 */
export const heldStages: IMotionWorkload<ISource> = {
  name: "held-stages",
  inputs: [{ stage: ["ropeTraverse", "selectiveSetDown"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    compiler: read<typeof Compiler>("@automovie/compiler"),
    kinematics: read<typeof Kinematics>("@automovie/kinematics"),
    read: (stage: string): Stage => read<Readonly<Record<string, Stage>>>(`./stages/${stage}.ts`)[stage]!,
  }),
  async run(
    source: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    report(
      measureStaging({
        source,
        seed,
        stage: (compiler) => source.read(input.stage!)(compiler),
      }),
    );
  },
  required: () => PERFORMANCE_FIELDS,
};
