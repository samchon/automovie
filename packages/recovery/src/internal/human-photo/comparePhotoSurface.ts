import { AutoMovieCoreMeshExtract } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieMeshSectionCut,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { comparePhotoMarks } from "./comparePhotoMarks";
import { refuseRecoveryHumanPhoto } from "./refuseRecoveryHumanPhoto";
import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import type { IPhotoMarks } from "../../photo/IPhotoMarks";

export function comparePhotoSurface(
  views: readonly IPhotoMarks[],
  mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
    Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">>,
  observedStature?: number,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, null> {
  const { indices } = mesh;
  const positions = new Float64Array(mesh.positions.length);
  let floor: number = Infinity;
  let crown: number = -Infinity;
  function invalid(path: string, value: number): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return { success: false, value: null, errors: [refuseRecoveryHumanPhoto(
      "$input.mesh." + path, value, "finite indexed triangles with positive height",
      "Supply the upright mesh in metres with complete position and index triples.",
    )] };
  }
  if (positions.length % 3 !== 0) return invalid("positions.length", positions.length);
  if (!indices.length || indices.length % 3 !== 0) return invalid("indices.length", indices.length);
  for (let i = 0; i < positions.length; ++i) {
    positions[i] = mesh.positions[i]! * 1000;
    if (!Number.isFinite(positions[i])) return invalid(`positions[${i}]`, mesh.positions[i]!);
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
  const stature = crown - floor;
  if (!(stature > 0 && Number.isFinite(stature))) return invalid("positions", stature);
  const torso = owners?.map((owner) =>
    owner === "trunk" || /^(?:blend\.)?(?:breast|gluteal)\.(?:left|right)(?:\.trunk)?$/u.test(owner));
  function prepare(trunk: boolean) {
    let selected = indices;
    if (trunk && torso && coordinates) {
      selected = [];
      const belongs = (vertex: number): boolean => torso[coordinates[3 * vertex]!] === true;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
        if (belongs(a) && belongs(b) && belongs(c)) selected.push(a, b, c);
      }
    }
    const outline = AutoMovieCoreMeshExtract.prepareOutline({ positions, indices: selected }, {
      origin: [0, floor, 0],
      axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    }, 1);
    const cuts = new Map<number, IAutoMovieMeshSectionCut["extremes"]>();
    return (height: number) => {
      if (!cuts.has(height)) {
        const cut = outline([height], undefined, 0)[0]!;
        const ambiguous = trunk && (cut.outer.length !== 1 || cut.flags.length !== 0);
        cuts.set(height, ambiguous ? null : cut.extremes);
      }
      return cuts.get(height);
    };
  }
  let trunk: ReturnType<typeof prepare> | undefined;
  let full: ReturnType<typeof prepare> | undefined;
  return comparePhotoMarks(views, { stature }, observedStature, (height, view, field) => {
    if (height <= 0 || height > stature) return undefined;
    const cut = field === "bideltoidBreadth"
      ? (full ??= prepare(false))(height)
      : (trunk ??= prepare(true))(height);
    if (!cut) return undefined;
    return view === "front"
      ? cut["+a"].reach + cut["-a"].reach
      : cut["+b"].reach + cut["-b"].reach;
  });
}
