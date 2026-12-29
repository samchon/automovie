import type { IPhotoControl } from "./IPhotoControl";
import type { IPhotoControlErrors } from "./IPhotoControlErrors";
import type { IPhotoFit } from "./IPhotoFit";
import { PHOTO_FIT_VERSION } from "./PHOTO_FIT_VERSION";
import type { IPhotoModel } from "./tensor/IPhotoModel";
import { isPhotoModel } from "./tensor/isPhotoModel";

/**
 * Validate a silhouette document against its own description.
 *
 * @param description The names, views and penalty of a first-version document,
 * which carries none. Without it such a document is refused.
 */
export function readPhotoFit(
  data: unknown,
  stage: string,
  description?: Pick<IPhotoFit, "controls" | "views" | "penalty">,
): IPhotoFit {
  if (data && typeof data === "object" && "version" in data &&
      "stage" in data && data.stage === stage &&
      "levels" in data && sections(data.levels) &&
      "model" in data && isPhotoModel(data.model)) {
    const { levels, model } = data;
    if (
      data.version === 1 &&
      description !== undefined &&
      "front" in data &&
      "paired" in data
    ) {
      const errors: unknown = [
        { views: description.views.slice(0, 1), values: data.front },
        { views: description.views, values: data.paired },
      ];
      if (consistent({ ...description, levels, model }, errors))
        return { ...description, levels, model, errors };
    }
    if (data.version === PHOTO_FIT_VERSION &&
        "controls" in data && controls(data.controls) &&
        "views" in data && names(data.views) &&
        "penalty" in data && typeof data.penalty === "number" && Number.isFinite(data.penalty) && data.penalty > 0 &&
        "errors" in data) {
      const layout: Omit<IPhotoFit, "errors"> = {
        controls: data.controls,
        views: data.views,
        penalty: data.penalty,
        levels,
        model,
      };
      if (consistent(layout, data.errors))
        return { ...layout, errors: data.errors };
    }
  }
  throw new Error("Invalid or incompatible photo fit coefficients.");
}

/** Every matrix and error row must have the size the description gives it. */
function consistent(
  { controls, views, levels, model }: Omit<IPhotoFit, "errors">,
  errors: unknown,
): errors is IPhotoControlErrors[] {
  return sized(model, views.length * levels.length, controls) &&
    Array.isArray(errors) && errors.length > 0 &&
    errors.every((row: unknown): boolean =>
      !!row && typeof row === "object" &&
      "views" in row && names(row.views) &&
      row.views.every((view: string): boolean => views.includes(view)) &&
      "values" in row && Array.isArray(row.values) && row.values.length === controls.length &&
      row.values.every((x: unknown): boolean => typeof x === "number" && Number.isFinite(x) && x >= 0));
}

function sized(
  model: IPhotoModel,
  features: number,
  controls: readonly IPhotoControl[],
): boolean {
  return model.mean.length === features && model.intercept.length === controls.length &&
    model.intercept.every((x: number, i: number): boolean =>
      x >= controls[i]!.minimum && x <= controls[i]!.maximum);
}

function sections(value: unknown): value is number[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every((x: unknown, i: number): boolean =>
      typeof x === "number" && x > (i === 0 ? 0 : value[i - 1]) && x < 1);
}

function names(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every((name: unknown): boolean => typeof name === "string") &&
    new Set(value).size === value.length;
}

function controls(value: unknown): value is IPhotoControl[] {
  return Array.isArray(value) &&
    value.every((row: unknown): boolean =>
      !!row && typeof row === "object" && "name" in row &&
      "minimum" in row && typeof row.minimum === "number" && Number.isFinite(row.minimum) &&
      "maximum" in row && typeof row.maximum === "number" && Number.isFinite(row.maximum) && row.minimum < row.maximum) &&
    names(value.map((row: { name: unknown }): unknown => row.name));
}
