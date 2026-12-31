import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantNamed,
  IAutoMovieStagingBase,
} from "@automovie/interface";

import type { IAutoMovieMotionBase } from "../../primitives/act/IAutoMovieMotionBase";
import type { StatementDraft } from "./StatementDraft";
import { clockNumber } from "./clockNumber";
import { stated } from "./stated";
import { sum } from "./sum";

/** The poses that are meant on the way to a meeting and at it. */
export function based(
  interval: IAutoMovieStagingBase["during"],
  moment: AutoMovieResolvedNumbers<IAutoMovieInstantNamed>,
  joints: readonly IAutoMovieMotionBase[],
  tag: string,
): readonly StatementDraft[] {
  const scope: string = moment.id.startsWith("@") ? `${moment.id.split("/", 1)[0]}/` : "";
  return joints.map(
    ({ keys, ...base }: IAutoMovieMotionBase, index: number): StatementDraft =>
      stated({
        ...base,
        type: "base" as const,
        id: `joint${index}${tag}`,
        during: interval,
        keys: keys.map(({ before, values }: IAutoMovieMotionBase.IKey, order: number) => ({
          at: {
            ...moment,
            offset: sum(moment.offset ?? 0, {
              value: clockNumber(`${scope}joint${index}${tag}.before${order}`, before),
              factor: -1,
            }),
          },
          values,
        })),
      }),
  );
}
