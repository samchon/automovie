import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSelection,
  IAutoMovieCaptureSubject,
} from "@automovie/interface";

import { expandInspectionSweep } from "../collision-inspection/expandInspectionSweep";

/**
 * Each unit the sweep pattern matches, alone and with its neighbours.
 */
export function planCaptureSweep(
  request: Pick<IAutoMovieCapturePlanRequest, "sweep" | "margin">,
  subject: Pick<IAutoMovieCaptureSubject, "drawables">,
): IAutoMovieCaptureSelection[] {
  const units: ReturnType<typeof expandInspectionSweep> = expandInspectionSweep(
    {
      objects: subject.drawables,
      pattern: request.sweep!,
      margin: request.margin,
    },
  );

  // A unit with no neighbour draws once, since its neighbour cell would equal its alone cell.
  return units.flatMap(
    (
      unit: ReturnType<typeof expandInspectionSweep>[number],
    ): IAutoMovieCaptureSelection[] => {
      const self: string[] = unit.unit === "" ? ["**"] : [...unit.alone];
      return [
        { kind: "alone", unit: unit.unit, parts: self },
        ...(unit.neighbours.length === 0
          ? []
          : [
              {
                kind: "neighbours",
                unit: unit.unit,
                parts: [...self, ...unit.neighbours],
              } satisfies IAutoMovieCaptureSelection,
            ]),
      ];
    },
  );
}
