import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
} from "@automovie/interface";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import { PICK_DESCRIBERS } from "./PICK_DESCRIBERS";

/**
 * Ask the built-in describers and then the subject's about one hit, in order.
 *
 * One that throws adds a failure and no attribute.
 */
export function describePickHit(
  hit: IAutoMovieRenderPickDescriber.IHit,
  describers: readonly IAutoMovieRenderPickDescriber[],
  failures: IAutoMovieInspectionPick.IFailure[],
): IAutoMovieInspectionPickHit.IAttribute[] {
  return [...PICK_DESCRIBERS, ...describers].flatMap(
    ({
      id,
      describe,
    }: IAutoMovieRenderPickDescriber): readonly IAutoMovieInspectionPickHit.IAttribute[] => {
      try {
        return describe(hit);
      } catch (cause: unknown) {
        failures.push({
          describer: id,
          path: hit.path,
          message: cause instanceof Error ? cause.message : String(cause),
        });
        return [];
      }
    },
  );
}
