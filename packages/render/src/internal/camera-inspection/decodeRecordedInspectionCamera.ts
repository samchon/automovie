import type {
  IAutoMovieInspectionCamera,
  IAutoMovieResult,
} from "@automovie/interface";

import { isIdentity } from "./isIdentity";
import { isVector } from "./isVector";
import { refuseRecordedCamera } from "./refuseRecordedCamera";

/**
 * Decode the exact recorded camera grammar.
 *
 * Perspective requires field of view and orthographic requires scale. Report
 * invalid JSON or invalid camera fields.
 */
export function decodeRecordedInspectionCamera(
  text: string,
): IAutoMovieResult<IAutoMovieInspectionCamera> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError)
      return refuseRecordedCamera(`is not JSON: ${error.message}`);
    throw error;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
    return refuseRecordedCamera("is not an object");
  const {
    view,
    projection,
    position,
    target,
    up,
    fovDeg,
    metresPerPixel,
    near,
    far,
    projectionIdentity,
    ...extra
  }: Partial<Record<keyof IAutoMovieInspectionCamera, unknown>> = parsed;
  const foreign: string[] = Object.keys(extra);
  if (foreign.length !== 0)
    return refuseRecordedCamera(`has members a camera does not: ${foreign.join(", ")}`);
  if (
    typeof view !== "string" ||
    !isVector(position) ||
    !isVector(target) ||
    !isVector(up) ||
    typeof near !== "number" ||
    typeof far !== "number"
  )
    return refuseRecordedCamera("lacks a view, a pose or its clip distances");
  let lens: Pick<
    IAutoMovieInspectionCamera,
    "projection" | "fovDeg" | "metresPerPixel"
  >;
  if (
    projection === "perspective" &&
    typeof fovDeg === "number" &&
    metresPerPixel === null
  )
    lens = { projection, fovDeg, metresPerPixel };
  else if (
    projection === "orthographic" &&
    fovDeg === null &&
    typeof metresPerPixel === "number"
  )
    lens = { projection, fovDeg, metresPerPixel };
  else return refuseRecordedCamera("pairs its projection with the wrong lens setting");
  if (projectionIdentity !== undefined && !isIdentity(projectionIdentity))
    return refuseRecordedCamera("has a projection identity that is not one");
  return {
    success: true,
    value: {
      view,
      ...lens,
      position,
      target,
      up,
      near,
      far,
      ...(projectionIdentity === undefined ? {} : { projectionIdentity }),
    },
  };
}
