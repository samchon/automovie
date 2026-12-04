import type {
  IAutoMovieInspectionCamera,
  IAutoMovieResult,
  IAutoMovieResultFailure,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the camera a capture record's row stores, the JSON a draw page writes
 * of the camera its view resolved to.
 *
 * The text is decoded by the camera's grammar alone: an object with exactly
 * the camera's members, a perspective camera with a field of view and no
 * scale or an orthographic one with a scale and no field of view, and an
 * optional projection identity of two dimensions, two 16-number matrices and
 * a layer mask. Text that is not JSON or not such an object is refused with
 * its reason; any other error propagates.
 *
 * @param text A drawn cell's recorded `camera`.
 * @returns The camera, or the reason the text is not one.
 */
export function decodeRecordedInspectionCamera(
  text: string,
): IAutoMovieResult<IAutoMovieInspectionCamera> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError)
      return refuse(`is not JSON: ${error.message}`);
    throw error;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
    return refuse("is not an object");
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
    return refuse(`has members a camera does not: ${foreign.join(", ")}`);
  if (
    typeof view !== "string" ||
    !isVector(position) ||
    !isVector(target) ||
    !isVector(up) ||
    typeof near !== "number" ||
    typeof far !== "number"
  )
    return refuse("lacks a view, a pose or its clip distances");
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
  else return refuse("pairs its projection with the wrong lens setting");
  if (projectionIdentity !== undefined && !isIdentity(projectionIdentity))
    return refuse("has a projection identity that is not one");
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

function refuse(problem: string): IAutoMovieResultFailure {
  return { success: false, reason: `The recorded camera ${problem}` };
}

function isVector(value: unknown): value is IAutoMovieVector3 {
  if (value === null || typeof value !== "object") return false;
  const { x, y, z, ...extra }: Partial<Record<"x" | "y" | "z", unknown>> =
    value;
  return (
    Object.keys(extra).length === 0 &&
    typeof x === "number" &&
    typeof y === "number" &&
    typeof z === "number"
  );
}

function isIdentity(
  value: unknown,
): value is IAutoMovieInspectionCamera.IProjectionIdentity {
  if (value === null || typeof value !== "object") return false;
  const {
    width,
    height,
    worldToView,
    viewToClip,
    layers,
    ...extra
  }: Partial<
    Record<keyof IAutoMovieInspectionCamera.IProjectionIdentity, unknown>
  > = value;
  return (
    Object.keys(extra).length === 0 &&
    typeof width === "number" &&
    typeof height === "number" &&
    isMatrix(worldToView) &&
    isMatrix(viewToClip) &&
    typeof layers === "number"
  );
}

function isMatrix(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.length === 16 &&
    value.every((entry: unknown): boolean => typeof entry === "number")
  );
}
