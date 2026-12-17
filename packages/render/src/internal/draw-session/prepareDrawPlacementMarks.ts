import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IDrawMarkSelection } from "./IDrawMarkSelection";
import type { IDrawPlacement } from "./IDrawPlacement";
import { prepareDrawInspectionMarks } from "./prepareDrawInspectionMarks";

/** Keep one selector across passes. Read live marks and findings per placement. */
export function prepareDrawPlacementMarks(
  placement: IDrawPlacement,
  request: IAutoMovieInspectionRequest,
): IDrawMarkSelection["read"] | undefined {
  if (request.marks.length === 0 && request.color.length === 0)
    return undefined;
  const subject: IAutoMovieRenderDrawScene = placement.scene;
  const factory: IAutoMovieRenderDrawScene["prepareMarks"] = subject.prepareMarks;
  if (factory === undefined)
    return prepareDrawInspectionMarks(subject, request);
  const previous: IDrawMarkSelection | undefined = placement.markSelection;
  if (
    previous?.factory === factory &&
    previous.patterns.length === request.marks.length &&
    previous.patterns.every((pattern: string, index: number): boolean => pattern === request.marks[index])
  ) return previous.read;

  const patterns: string[] = [...request.marks];
  let report: Parameters<IDrawMarkSelection["read"]>[1];
  const marks: IAutoMovieRenderDrawScene["marks"] = prepareDrawInspectionMarks(
    subject,
    { ...request, marks: patterns },
    (findings: readonly IAutoMovieConstraintError[]): void => report?.(findings),
  );
  function read(
    seconds: number,
    current?: (findings: readonly IAutoMovieConstraintError[]) => void,
  ): readonly IAutoMovieMark[] {
    report = current;
    try {
      return marks?.(seconds) ?? [];
    } finally {
      report = undefined;
    }
  }
  placement.markSelection = { patterns, factory, read };
  return read;
}
