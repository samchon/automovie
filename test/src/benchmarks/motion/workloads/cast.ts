import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { createCast } from "../internal/createCast.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measureStaging } from "../internal/measureStaging.ts";
import { sessionCounts } from "../internal/sessionCounts.ts";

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
    { input, seed, report, observe, progress }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const play = (): IMotionWorkload.IReport => measureStaging({
      source,
      seed,
      observe,
      progress,
      stage: (compiler) =>
        createCast(compiler, source, input.subjects!, Number(input.count), progress),
    });
    // Phase counts come from the instrumented bundle. Precise coverage disables optimization.
    if (observe === undefined || progress) return report(play());
    const { value, calls } = await sessionCounts(true, play);
    report({ ...value, calls });
  },
  required: () => PERFORMANCE_FIELDS,
};
