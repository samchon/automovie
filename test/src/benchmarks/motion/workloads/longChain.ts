import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { PERFORMANCE_FIELDS } from "../internal/PERFORMANCE_FIELDS.ts";
import { loadCast } from "../internal/loadCast.ts";
import { measureStaging } from "../internal/measureStaging.ts";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "test/src/benchmarks/motion/workloads/longChain.ts",
  line: 1,
  column: 1,
};

/** One person whose acts of a second each follow each other, which costs what the chain costs and nothing else. */
export const longChain: IMotionWorkload<loadCast.ISource> = {
  name: "long-chain",
  inputs: [{ actions: ["40"] }],
  load: loadCast,
  async run(
    source: loadCast.ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    report(
      measureStaging({
        source,
        seed,
        stage: (compiler) => {
          const { person, motions, sdkFrames, sdkStage } = source;
          const { moment, on, kept, UNSTATED } = sdkFrames;
          const count: number = Number(input.actions);
          const start: IAutoMovieInstantReference = moment("start");
          const bears = (sole: string) => ({
            a: on("floor", "top"),
            b: on(person.id, sole),
            hold: kept(start),
          });
          return {
            declarations: [person],
            staging: sdkStage(compiler, {
              id: "long-chain",
              location: LOCATION,
              people: [{ human: person, at: { x: 0, z: 0 } }],
              end: moment(`stands${count - 1}/end`),
              statements: Array.from(
                { length: count },
                (_: unknown, index: number) =>
                  motions.AutoMovieMotionContact.bear({
                    id: `stands${index}`,
                    location: LOCATION,
                    from: index === 0 ? start : moment(`stands${index - 1}/end`),
                    lasts: 1,
                    ends: [bears("leftSole"), bears("rightSole")],
                    balanced: [person.id],
                    pose: UNSTATED,
                  }),
              ),
            }),
          };
        },
      }),
    );
  },
  required: () => PERFORMANCE_FIELDS,
};
