import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieMeshSectionChain,
  IAutoMovieMeshSectionCut,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";

import type { IPhotoComparison } from "../../photo/IPhotoComparison";
import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";
import { comparePhotoSubject } from "./comparePhotoSubject";
import { refusePhotoInput } from "./refusePhotoInput";

/**
 * Cut an upright model at each marked row and compare the extents with the
 * marks. The model stands on its lowest point and Y points up.
 *
 * A prepared reader separates one region from the whole. A mesh with owners
 * separates each region the subject declares. A section whose region no owner
 * covers is left out and named. A broken mesh has no sections to compare.
 */
export function comparePhotoSurface(
  subject: IAutoMovieRecoveryPhotoSubject,
  views: readonly IAutoMovieRecoveryPhotoView[],
  mesh: AutoMovieGeometryMeshExtract.IUpright | Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
    Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">>,
  known: Readonly<Record<string, number>>,
  locate: (field: string) => string,
): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, IPhotoComparison[] | null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  function invalid(
    path: string,
    value: unknown,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    errors.push(
      refusePhotoInput(
        "$input.mesh." + path,
        value,
        "finite indexed triangles with positive height",
        "Supply the upright mesh in metres with complete position and index triples.",
      ),
    );
    return { success: false, value: null, errors };
  }
  if ("cut" in mesh) return compare(mesh, () => mesh);
  const { indices, positions, coordinates, owners } = mesh;
  if (positions.length % 3 !== 0)
    return invalid("positions.length", positions.length);
  if (!indices.length || indices.length % 3 !== 0)
    return invalid("indices.length", indices.length);
  for (let i = 0; i < positions.length; ++i) {
    // Detects arithmetic overflow when converting metres to millimetres.
    if (Math.abs(positions[i]! * MILLIMETRES_PER_METRE) === Infinity)
      return invalid(`positions[${i}]`, mesh.positions[i]!);
  }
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
  }
  const missing: Set<readonly string[]> = new Set();
  if (owners !== undefined)
    for (const { name, region } of subject.sections)
      if (
        region !== undefined &&
        !region.some((owner: string): boolean => owners.includes(owner))
      ) {
        missing.add(region);
        errors.push(
          refusePhotoInput(
            "$input.mesh.owners",
            owners,
            `an owner of the region of "${name}": ${region.join(", ")}`,
            "Name the mesh's owners as the subject declares them, or omit them.",
          ),
        );
      }
  const readers: Map<string, AutoMovieGeometryMeshExtract.IUpright> = new Map();
  function read(
    region: readonly string[] | undefined,
  ): AutoMovieGeometryMeshExtract.IUpright | null {
    if (region !== undefined && missing.has(region)) return null;
    if (region === undefined && readers.size > 0)
      return readers.values().next().value!;
    const key: string = JSON.stringify(region ?? null);
    const found: AutoMovieGeometryMeshExtract.IUpright = readers.get(key) ??
      AutoMovieGeometryMeshExtract.prepareUpright(mesh as Exclude<typeof mesh, AutoMovieGeometryMeshExtract.IUpright>,
        (owner: string): boolean => region?.includes(owner) ?? true);
    readers.set(key, found);
    return found;
  }
  const first: readonly string[] | undefined =
    subject.sections.find(
      ({ region }) => region !== undefined && !missing.has(region),
    )?.region;
  return compare(read(first)!, read);

  function compare(
    whole: AutoMovieGeometryMeshExtract.IUpright,
    choose: (
      region: readonly string[] | undefined,
    ) => AutoMovieGeometryMeshExtract.IUpright | null,
  ): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, IPhotoComparison[] | null> {
    const top: number = whole.crown - whole.floor;
    // Detects arithmetic overflow in the height of the model.
    if (top <= 0 || top === Infinity) return invalid("positions", top);
    const cuts: Map<string, [number, number][]> = new Map();
    const result: ReturnType<typeof comparePhotoSubject> = comparePhotoSubject(
      subject, views, subject.height === undefined ? {} : { [subject.height]: top }, known, locate,
      (
        height: number,
        direction: AutoMovieVector3Tuple,
        { region }: IAutoMovieRecoveryPhotoSubject.ISection,
      ): number | undefined => {
        if (height <= 0 || height > top) return undefined;
        const restricted: boolean = region !== undefined;
        const key: string = JSON.stringify([height, region ?? null]);
        let points: [number, number][] | undefined = cuts.get(key);
        if (points === undefined) {
          const cut: IAutoMovieMeshSectionCut | undefined = choose(region)?.cut(height, restricted);
          if (cut === undefined) return undefined;
          const ambiguous: boolean = restricted && (cut.outer.length !== 1 || cut.flags.length !== 0);
          points = ambiguous ? [] : cut.loops.flatMap((
            { points }: IAutoMovieMeshSectionChain,
          ): [number, number][] => points);
          cuts.set(key, points);
        }
        if (points.length === 0) return undefined;
        // The section's plane coordinates run along Z and X.
        let least: number = Infinity, greatest: number = -Infinity;
        for (const [z, x] of points) {
          const at: number = z * direction[2] + x * direction[0];
          least = Math.min(least, at);
          greatest = Math.max(greatest, at);
        }
        return greatest - least;
      });
    if (errors.length === 0) return result;
    if (!result.success) errors.push(...result.errors);
    return { success: false, value: result.value, errors };
  }
}
