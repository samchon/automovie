import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IPhotoSubjectFit } from "../../photo/IPhotoSubjectFit";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";

/** Give each difference its mark and its own unit. */
export function listPhotoFitResiduals(
  { views, lengths }: IPhotoFitProblem,
  { residuals }: IPhotoFitEvaluation,
): IPhotoSubjectFit.IResidual[] {
  const list: IPhotoSubjectFit.IResidual[] = [];
  let at: number = 0;
  function put(
    view: number | null,
    name: string | null,
    count: number,
    unit: number,
    share: number,
  ): void {
    const deviations: number = AutoMovieGeometryMath.norm(residuals.slice(at, at + count)) /
      Math.sqrt(share);
    list.push({ view, name, error: deviations * unit, deviations });
    at += count;
  }
  for (const [view, { landmarks, outline }] of views.entries()) {
    for (const { name, deviationPx } of landmarks ??
      [])
      put(view, name, 2, deviationPx, 1);
    if (outline && outline.points.length > 0)
      put(view, null, outline.points.length, outline.deviationPx, outline.points.length);
  }
  for (const { from, to, deviation } of lengths)
    put(null, `${from} ${to}`, 1, deviation, 1);
  return list;
}
