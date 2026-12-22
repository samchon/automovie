import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieMeshSectionCut,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";
import { comparePhotoMarks } from "./comparePhotoMarks";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";

export function comparePhotoSurface(
  views: readonly IPhotoMarks[],
  mesh: AutoMovieGeometryMeshExtract.IUpright | Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
    Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">>,
  observedStature?: number,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, null> {
  if ("cut" in mesh) return compare(mesh);
  const { indices, positions } = mesh;
  let floor: number = Infinity;
  let crown: number = -Infinity;
  function invalid(
    path: string,
    value: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return { success: false, value: null, errors: [refuseRecoveryHumanPhoto(
      "$input.mesh." + path, value, "finite indexed triangles with positive height",
      "Supply the upright mesh in metres with complete position and index triples.",
    )] };
  }
  if (positions.length % 3 !== 0)
    return invalid("positions.length", positions.length);
  if (!indices.length || indices.length % 3 !== 0)
    return invalid("indices.length", indices.length);
  for (let i = 0; i < positions.length; ++i) {
    // Detects arithmetic overflow when converting metres to millimetres.
    if (Math.abs(positions[i]! * 1000) === Infinity)
      return invalid(`positions[${i}]`, mesh.positions[i]!);
  }
  const { coordinates, owners } = mesh;
  if ((coordinates === undefined) !== (owners === undefined) ||
    (coordinates && coordinates.length !== positions.length))
    return invalid("coordinates.length", coordinates?.length ?? 0);
  for (let i = 0; i < indices.length; ++i) {
    const index = indices[i]!;
    if (!Number.isInteger(index) || index < 0 || index >= positions.length / 3)
      return invalid(`indices[${i}]`, index);
    if (coordinates && owners) {
      const owner = coordinates[3 * index]!;
      if (!Number.isInteger(owner) || owner < 0 || owner >= owners.length)
        return invalid(`coordinates[${3 * index}]`, owner);
    }
    const y = positions[3 * index + 1]!;
    floor = Math.min(floor, y);
    crown = Math.max(crown, y);
  }
  const stature = (crown - floor) * 1000;
  // Detects arithmetic overflow in converted mesh stature.
  if (stature <= 0 || stature === Infinity)
    return invalid("positions", stature);
  return compare(AutoMovieGeometryMeshExtract.prepareUpright(mesh, (owner) =>
    owner === "trunk" || /^(?:blend\.)?(?:breast|gluteal)\.(?:left|right)(?:\.trunk)?$/u.test(owner)));

  function compare(
    body: AutoMovieGeometryMeshExtract.IUpright,
  ): ReturnType<typeof comparePhotoMarks> {
    const stature = body.crown - body.floor;
    // Detects arithmetic overflow in upright mesh stature.
    if (stature <= 0 || stature === Infinity)
      return invalid("positions", stature);
    const whole = new Map<number, IAutoMovieMeshSectionCut["extremes"]>();
    const torso = new Map<number, IAutoMovieMeshSectionCut["extremes"]>();
    return comparePhotoMarks(views, { stature }, observedStature, (
      height,
      view,
      field,
    ) => {
      if (height <= 0 || height > stature) return undefined;
      const restricted = field !== "bideltoidBreadth";
      const cuts = restricted ? torso : whole;
      if (!cuts.has(height)) {
        const cut = body.cut(height, restricted);
        const ambiguous = restricted && (cut.outer.length !== 1 || cut.flags.length !== 0);
        cuts.set(height, ambiguous ? null : cut.extremes);
      }
      const cut = cuts.get(height);
      if (!cut) return undefined;
      return view === "front"
        ? cut["+a"].reach + cut["-a"].reach
        : cut["+b"].reach + cut["-b"].reach;
    });
  }
}
