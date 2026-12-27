import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantNamed,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { IAutoMovieMotionBase } from "../../primitives/act/IAutoMovieMotionBase";
import type { StatementDraft } from "./StatementDraft";
import { at } from "./at";
import { stated } from "./stated";
import { sum } from "./sum";

/** The poses that are meant on the way to a meeting and at it. */
export function based(
  interval: IAutoMovieStagingInterval,
  { id, offset = 0 }: AutoMovieResolvedNumbers<IAutoMovieInstantNamed>,
  joints: readonly IAutoMovieMotionBase[],
  tag: string,
): readonly StatementDraft[] {
  return joints.map(
    ({ keys, ...base }: IAutoMovieMotionBase, index: number): StatementDraft =>
      stated({
        ...base,
        type: "base" as const,
        id: `joint${index}${tag}`,
        during: interval,
        keys: keys.map(({ before, values }: IAutoMovieMotionBase.IKey) => ({
          at: before === offset
            ? at(id)
            : at(id, sum(offset, { value: before, factor: -1 })),
          values,
        })),
      }),
  );
}
