import type {
  IAutoMovieConstraintError,
  IAutoMovieMark,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import { listStagedMarks } from "./listStagedMarks";

/** Keep a supplied load array as lazy as the film's load reader. */
export function readStagedMarks(
  props: AutoMovieRenderDraw.IStagedMarksProps,
): IAutoMovieResult<readonly IAutoMovieMark[], IAutoMovieConstraintError> {
  const errors: IAutoMovieConstraintError[] = [];
  const value: readonly IAutoMovieMark[] = listStagedMarks({
    motion: props.motion,
    sample: props.sample,
    kinds: props.kinds,
    scene: props.scene,
    camera: props.camera,
    objectOf: props.objectOf,
    loads: () => props.loads,
    report: (error): void => void errors.push(error),
  });
  return errors.length
    ? { success: false, errors, value }
    : { success: true, value };
}
