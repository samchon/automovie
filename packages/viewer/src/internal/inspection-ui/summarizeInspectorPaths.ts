import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { readInspectorField } from "../inspection/readInspectorField";
import type { IInspectorPathOperation } from "./IInspectorPathOperation";
import { INSPECTOR_PATH_OPERATIONS } from "./INSPECTOR_PATH_OPERATIONS";

/**
 * One line for the closed selection tree: how many entries each operation has,
 * or how many paths there are when none is used.
 */
export function summarizeInspectorPaths(
  request: IAutoMovieCapturePlanRequest,
  paths: number,
): string {
  const used: string[] = INSPECTOR_PATH_OPERATIONS.flatMap(
    ({ field, state }: IInspectorPathOperation): string[] => {
      const count: number = readInspectorField(request, field).length;
      return count === 0 ? [] : [`${count} ${state}`];
    },
  );
  return used.length === 0 ? `${paths} paths` : used.join(", ");
}
