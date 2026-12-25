import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { createCast } from "../internal/createCast.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measureStaging } from "../internal/measureStaging.ts";

/** People, dogs and cars that move side by side in one staging. */
export const cast: IMotionWorkload<loadCast.ISource> = {
  name: "cast",
  inputs: [
    { subjects: ["person"], count: ["1", "10", "50", "100", "300"] },
    { subjects: ["dog"], count: ["100"] },
    { subjects: ["car"], count: ["40"] },
    { subjects: ["person+dog+car"], count: ["12"] },
  ],
  load: loadCast,
  async run(
    source: loadCast.ISource,
    { input, seed, report, observe }: IMotionWorkload.ITrial,
  ): Promise<void> {
    report(
      measureStaging({
        source,
        seed,
        observe,
        stage: (compiler) =>
          createCast(compiler, source, input.subjects!, Number(input.count)),
      }),
    );
  },
  required: () => PERFORMANCE_FIELDS,
};
