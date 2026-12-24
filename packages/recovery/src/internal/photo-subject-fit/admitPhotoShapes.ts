import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import { refuseRecoveryHumanPhoto } from "../human-photo/refuseRecoveryHumanPhoto";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";

/** Build the start shapes and check that they show everything the photos mark. */
export function admitPhotoShapes(
  { model, views, lengths }: IPhotoFitProblem,
  values: readonly number[],
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoSubjectModel.IShape[] {
  const shapes: IPhotoSubjectModel.IShape[] = [];
  function mark(shape: IPhotoSubjectModel.IShape, name: string, path: string): void {
    if (!shape.landmarks.has(name))
      errors.push(refuseRecoveryHumanPhoto(path, name, "a landmark of the model", "Correct the name or return the landmark from evaluate."));
  }
  for (const [i, { landmarks = [], outline }] of views.entries()) {
    const shape: IPhotoSubjectModel.IShape | null = model.evaluate(values, i);
    if (shape === null) {
      errors.push(refuseRecoveryHumanPhoto("$input.model.parameters", values, "start values that describe a shape", "Start from another shape."));
      return shapes;
    }
    shapes.push(shape);
    for (const [k, { name }] of landmarks.entries()) mark(shape, name, `$input.views[${i}].landmarks[${k}].name`);
    if (outline && !shape.surface)
      errors.push(refuseRecoveryHumanPhoto(`$input.views[${i}].outline`, i, "a model with a surface", "Return the surface from evaluate."));
  }
  for (const [k, { from, to }] of lengths.entries()) {
    mark(shapes[0]!, from, `$input.options.lengths[${k}].from`);
    mark(shapes[0]!, to, `$input.options.lengths[${k}].to`);
  }
  return shapes;
}
