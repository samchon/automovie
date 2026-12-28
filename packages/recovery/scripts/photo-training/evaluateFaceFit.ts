import type { IFaceModel } from "../../src/internal/photo-runtime/face-fit/IFaceModel";
import { correctFaceSpans } from "../../src/internal/photo-runtime/face-fit/correctFaceSpans";
import { MILLIMETRES_PER_METRE } from "../../src/internal/units/MILLIMETRES_PER_METRE";
import type { IFaceSample } from "./IFaceSample";
import type { IFaceScore } from "./IFaceScore";

/** Score in millimetres, charging uncorrected error whenever the model abstains. */
export function evaluateFaceFit(
  model: IFaceModel,
  samples: IFaceSample[],
): IFaceScore {
  const projected: number[] = model.axes.map((): number => 0);
  const fitted: number[] = model.axes.map((): number => 0);
  const average: number[] = model.axes.map((): number => 0);
  const applied: number[] = model.axes.map((): number => 0);
  for (const { projection, lengths } of samples) {
    const estimates: Record<string, number | null> = correctFaceSpans(
      model,
      projection,
    );
    for (const [i, axis] of model.axes.entries()) {
      const actual: number = lengths[axis]!;
      const raw: number = projection.spans[axis]!;
      const estimate: number | null = estimates[axis]!;
      projected[i]! += Math.abs(actual - raw);
      fitted[i]! += Math.abs(actual - (estimate ?? raw));
      average[i]! += Math.abs(actual - raw / (1 - model.intercept[i]!));
      if (estimate !== null) ++applied[i]!;
    }
  }
  const mm = (total: number): number => MILLIMETRES_PER_METRE * total /
    samples.length;
  return {
    count: samples.length,
    applied,
    projected: projected.map(mm),
    average: average.map(mm),
    fitted: fitted.map(mm),
  };
}
