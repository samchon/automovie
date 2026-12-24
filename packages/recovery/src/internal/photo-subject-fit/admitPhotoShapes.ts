import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";

/**
 * Build the start shapes and leave out what the photos mark and the shapes do
 * not have.
 *
 * @returns The comparable request with its shapes, or null where the start
 *   values describe no shape.
 */
export function admitPhotoShapes(
  problem: IPhotoFitProblem,
  values: readonly number[],
  errors: IAutoMovieRecoveryError.IAdmission[],
): { readonly problem: IPhotoFitProblem; readonly shapes: IPhotoSubjectModel.IShape[] } | null {
  const { model, views, lengths } = problem;
  const shapes: IPhotoSubjectModel.IShape[] = [];
  function has(
    shape: IPhotoSubjectModel.IShape,
    name: string,
    path: string,
  ): boolean {
    const found: boolean = shape.landmarks.has(name);
    if (!found)
      errors.push(refuseRecoveryHumanPhoto(path, name, "a landmark of the model", "Correct the name or return the landmark from evaluate."));
    return found;
  }
  const shown: IPhotoSubjectView[] = [];
  for (const [i, { camera, landmarks = [], outline }] of views.entries()) {
    const shape: IPhotoSubjectModel.IShape | null = model.evaluate(values, i);
    if (shape === null) {
      errors.push(
        refuseRecoveryHumanPhoto(
          "$input.model.parameters",
          values,
          "start values that describe a shape",
          "Start from another shape.",
        ),
      );
      return null;
    }
    shapes.push(shape);
    if (outline && !shape.surface)
      errors.push(refuseRecoveryHumanPhoto(`$input.views[${i}].outline`, i, "a model with a surface", "Return the surface from evaluate."));
    shown.push({
      camera,
      landmarks: landmarks.filter(({ name }, k: number): boolean =>
        has(shape, name, `$input.views[${i}].landmarks[${k}].name`),
      ),
      ...(outline && shape.surface ? { outline } : {}),
    });
  }
  return {
    shapes,
    problem: {
      ...problem,
      views: shown,
      lengths: lengths.filter((
        { from, to }: IPhotoSubjectOptions.ILength,
        k: number,
      ): boolean =>
        [has(shapes[0]!, from, `$input.options.lengths[${k}].from`), has(shapes[0]!, to, `$input.options.lengths[${k}].to`)]
          .every((found: boolean): boolean => found)),
    },
  };
}
