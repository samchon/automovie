import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { HumanPerformancePlacePerformer } from "../../human-performance-reading/HumanPerformancePlacePerformer";
import { prepareHumanPerformerReferenceReader } from "../../reference-frames/prepareHumanPerformerReferenceReader";
import type { IHumanPerformanceState } from "../IHumanPerformanceState";

/**
 * The placed people's readers, as an entity that reads a performer sees them.
 */
export function performers(
  state: IHumanPerformanceState,
): readonly IAutoMovieMotionEntityReader[] {
  const read: (subject: string) => IAutoMovieMotionHumanPerformerReader =
    HumanPerformancePlacePerformer(
      state,
      "",
      (): never => {
        throw new Error("The performance's own reads have no acting performer");
      },
      undefined,
      (_: string, otherwise: string): string => otherwise,
    );
  return state.people.map(
    ({
      performer: { subject },
    }: IAutoMovieMotionHumanSegment.IPerson): IAutoMovieMotionEntityReader =>
      prepareHumanPerformerReferenceReader(subject, read(subject)),
  );
}
