import type * as Compiler from "@automovie/compiler";
import type * as Kinematics from "@automovie/kinematics";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { measureStaging } from "../internal/measureStaging.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";

interface ISource extends measureStaging.ISource {
  readonly exercise: (
    compiler: Compiler.AutoMovieCompiler,
    props: { readonly kind: "plank" | "curl"; readonly count?: number },
  ) => IMotionStage;
}

/**
 * Exercises whose corrections cost very different numbers of looks and poses. The plank brings the
 * whole body to the floor on four supports, and the curl moves one arm twice.
 */
export const exercises: IMotionWorkload<ISource> = {
  name: "exercises",
  inputs: [{ kind: ["plank", "curl"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    compiler: read<typeof Compiler>("@automovie/compiler"),
    kinematics: read<typeof Kinematics>("@automovie/kinematics"),
    exercise: read<Pick<ISource, "exercise">>("./stages/exercise.ts").exercise,
  }),
  async run(
    source: ISource,
    { input, seed, report, observe }: IMotionWorkload.ITrial,
  ): Promise<void> {
    report(measureStaging({
      source, seed, observe,
      stage: (compiler) => source.exercise(compiler, input.kind === "plank" ? { kind: "plank" } : { kind: "curl", count: 2 }),
    }));
  },
  required: () => PERFORMANCE_FIELDS,
};
