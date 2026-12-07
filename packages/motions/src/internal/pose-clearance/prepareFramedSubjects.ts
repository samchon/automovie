import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
} from "@automovie/interface";

import type { IHumanClearanceFramedReader } from "./IHumanClearanceFramedReader";
import { prepareHumanClearanceSubjectsFramed } from "./prepareHumanClearanceSubjectsFramed";

export function prepareFramedSubjects(
  context: IAutoMovieMotionHumanActionContext,
  subjects: readonly IAutoMovieMotionHumanClearance.ISubject[],
): readonly (IHumanClearanceFramedReader | undefined)[] {
  return subjects.map((subject) =>
    subject.type === "own"
      ? undefined
      : prepareHumanClearanceSubjectsFramed(context, subject),
  );
}
