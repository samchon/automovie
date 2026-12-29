import type { IAutoMovieRecoveryError } from "../contracts";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectOptions } from "../../photo/IPhotoSubjectOptions";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { refusePhotoInput } from "../photo-measure/refusePhotoInput";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import { listPhotoMeshEdges } from "./listPhotoMeshEdges";

/**
 * Build the start shapes, list the edges of those with an outline, and leave out
 * what the photos mark and the shapes do not have.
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
      errors.push(refusePhotoInput(path, name, "a landmark of the model", "Correct the name or return the landmark from evaluate."));
    return found;
  }
  const shown: IPhotoSubjectView[] = [];
  const topologies: Map<ArrayLike<number>, ReturnType<typeof listPhotoMeshEdges>> = new Map();
  const byKnot: Map<number | string, IPhotoSubjectModel.IShape> = new Map();
  for (const [i, { camera, landmarks = [], outline, knot }] of views.entries()) {
    let shape: IPhotoSubjectModel.IShape | null | undefined =
      knot !== undefined ? byKnot.get(knot) : undefined;
    if (shape === undefined) {
      shape = model.evaluate(values, i);
      if (shape === null) {
        errors.push(
          refusePhotoInput(
            "$input.model.parameters",
            values,
            "start values that describe a shape",
            "Start from another shape.",
          ),
        );
        return null;
      }
      if (knot !== undefined) byKnot.set(knot, shape);
    }
    shapes.push(shape);
    if (outline && !shape.surface)
      errors.push(refusePhotoInput(`$input.views[${i}].outline`, i, "a model with a surface", "Return the surface from evaluate."));
    if (outline && shape.surface) {
      const { indices } = shape.surface;
      if (!topologies.has(indices)) topologies.set(indices, listPhotoMeshEdges(indices));
    }
    shown.push({
      camera,
      landmarks: landmarks.filter(({ name }, k: number): boolean =>
        has(shape, name, `$input.views[${i}].landmarks[${k}].name`),
      ),
      ...(outline && shape.surface ? { outline } : {}),
      ...(knot !== undefined ? { knot } : {}),
    });
  }
  return {
    shapes,
    problem: {
      ...problem,
      views: shown,
      topologies,
      lengths: lengths.filter((
        { from, to }: IPhotoSubjectOptions.ILength,
        k: number,
      ): boolean =>
        [has(shapes[0]!, from, `$input.options.lengths[${k}].from`), has(shapes[0]!, to, `$input.options.lengths[${k}].to`)]
          .every((found: boolean): boolean => found)),
    },
  };
}
