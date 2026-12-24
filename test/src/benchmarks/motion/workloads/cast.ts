import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { createCast } from "../internal/createCast.ts";
import { digest } from "../internal/digest.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measurePerformance } from "../internal/measurePerformance.ts";
import { withCompiler } from "../internal/withCompiler.ts";

/** People, dogs and cars that move side by side in one performance. */
export const cast: IMotionWorkload<loadCast.ISource> = {
  name: "cast",
  inputs: [
    { subjects: ["person"], count: ["1", "10", "50", "100", "300"] },
    { subjects: ["dog"], count: ["100"] },
    { subjects: ["car"], count: ["40"] },
    { subjects: ["person+dog+car"], count: ["12"] },
  ],
  load: loadCast,
  async run(source: loadCast.ISource, { input, seed, report }: IMotionWorkload.ITrial): Promise<void> {
    const { declaration, models, people }: createCast.ICast =
      createCast(source, input.subjects!, Number(input.count), seed);
    withCompiler(source.compiler, (compiler: AutoMovieCompiler): void => report(measurePerformance({
      inputHash: digest([declaration, models]),
      seed,
      props: [],
      prepare: () => {
        const roots: ReturnType<AutoMovieCompiler["replace"]> =
          compiler.replace(models as IAutoMovieModelDeclaration[]);
        if (!roots.success) return { ...roots, value: null };
        return compiler.motion.author.prepare(declaration, { keypoints: [...people] });
      },
    })));
  },
  required: () => PERFORMANCE_FIELDS,
};
