import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Compiler from "@automovie/compiler";
import type * as Gallery from "@automovie/gallery";
import type * as Checks from "@automovie/gallery/checks";
import type * as Compute from "@automovie/gallery/compute";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";
import { measurePerformance } from "../internal/measurePerformance.ts";
import { withCompiler } from "../internal/withCompiler.ts";

interface ISource {
  readonly compiler: typeof Compiler;
  readonly gallery: typeof Gallery;
  readonly compute: typeof Compute;
  readonly checks: typeof Checks;
}

/**
 * Every take of the named gallery scenes: its performance, then its bake and
 * the scene checks' judgment of it, which must accept it.
 *
 * The scenes are content. Any id of the catalog can be named, and a changed
 * scene changes the input hash.
 *
 * @todo Waits for the gallery to give the stagings of its takes. Then this times them
 *   through `measureStaging`, and `measurePerformance` goes.
 */
export const scenes: IMotionWorkload<ISource> = {
  name: "scenes",
  inputs: [{
    scene: [
      "office", "supported-chair-to-bed", "wardrobe-change", "dojo",
      "a-bicycle-ride", "a-scooter-ride", "a-motorcycle-ride",
    ],
  }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    compiler: read<typeof Compiler>("@automovie/compiler"),
    gallery: read<typeof Gallery>("@automovie/gallery"),
    compute: read<typeof Compute>("@automovie/gallery/compute"),
    checks: read<typeof Checks>("@automovie/gallery/checks"),
  }),
  async run(
    source: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const { BakedTake, SCENE_FPS } = source.gallery;
    const { PlaygroundPerformance, TakeCompute } = source.compute;
    const { checkSceneTakes, sceneChecks } = source.checks;
    for (const job of checkSceneTakes.list([input.scene!])) {
      const compose = measure(() => checkSceneTakes.compose(job));
      const composition: Gallery.IPlaygroundComposition = compose.value;
      const inputHash: string = digest(composition);
      const label: string = `${job.index} ${job.label}`;
      const performed: IMotionWorkload.IReport = measurePerformance({
        case: label,
        inputHash,
        seed,
        props: (composition.objects ?? []).map(({ subject }) => subject),
        prepare: () => {
          const result: ReturnType<typeof PlaygroundPerformance.prepare> = PlaygroundPerformance.prepare(composition);
          return result.success
            ? { ...result, value: result.value.performance }
            : { ...result, value: null };
        },
      });
      if (performed.outcome !== "measured") {
        report(performed);
        continue;
      }
      // The bake plays and judges a take in one session.
      withCompiler(source.compiler, (compiler: AutoMovieCompiler): void => {
        let observed: object | undefined;
        let built: IAutoMoviePerformanceReader | undefined;
        const take = measure(() => TakeCompute.take(
          composition,
          SCENE_FPS,
          (performance, preparationMs, samplingMs, packingMs) => {
            built = performance;
            observed = { preparationMs, samplingMs, packingMs };
          },
          undefined,
          undefined,
          undefined,
          compiler,
        ));
        const result = take.value;
        const encode = measure(() => "track" in result ? BakedTake.encode(result) : undefined);
        const judge = measure(() => sceneChecks.judge(
          compiler,
          job,
          checkSceneTakes.prepareAdmission(composition, result, built, encode.value)(job),
        ));
        report({
          ...performed,
          ...(judge.value === null ? {} : { outcome: "refused" as const, errors: [judge.value] }),
          compose: compose.timing,
          take: take.timing,
          encode: encode.timing,
          judge: judge.timing,
          observed,
          ...(encode.value === undefined ? {} : { bakeHash: digest(encode.value) }),
        });
      });
    }
  },
  required: (_: IMotionRow): readonly string[] =>
    [...PERFORMANCE_FIELDS, "compose", "take", "encode", "judge", "bakeHash"],
};
