import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";

/**
 * Bind a subject's marks to a picture request before reading the placed
 * second. Colour assignments also need undeclared kinds for admission.
 * Without either demand, the host has no supplied marks to read.
 */
export function prepareDrawInspectionMarks(
  subject: IAutoMovieRenderDrawScene,
  request: IAutoMovieInspectionRequest,
  report?: IAutoMovieRenderDrawScene.MarkReporter,
): IAutoMovieRenderDrawScene["marks"] {
  if (request.marks.length === 0 && request.color.length === 0)
    return undefined;
  if (subject.prepareMarks === undefined)
    return subject.marks === undefined
      ? undefined
      : (seconds) => subject.marks?.(seconds) ?? [];
  // A selector may be reused across pictures. Its binding findings belong
  // to each picture that actually reads it, even if no marks are produced.
  const bound: Parameters<IAutoMovieRenderDrawScene.MarkReporter>[] = [];
  let binding: boolean = true;
  const asks: ReturnType<typeof prepareInspectionPatterns> = prepareInspectionPatterns(
    request.marks.filter((pattern: string): boolean => pattern !== ""),
  );
  const read: NonNullable<IAutoMovieRenderDrawScene["marks"]> = subject.prepareMarks(
    (kind: string): boolean => asks(kind),
    report === undefined ? undefined : (...args): void => {
      if (binding) bound.push(args);
      else report(...args);
    },
  );
  binding = false;
  if (bound.length === 0) return read;
  return (seconds) => {
    for (const args of bound) report?.(...args);
    return read(seconds);
  };
}
