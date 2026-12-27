import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieStagedLoose,
} from "@automovie/interface";
import * as THREE from "three";

import type { ICarriedPart } from "./ICarriedPart";
import { matrixIn } from "./matrixIn";

/**
 * Move a stiff part, such as a badge on a coat, as a site on the points that carry it.
 *
 * It keeps the place and the attitude that it has beside its points at rest, so the model
 * has to be at rest now. A skin stands where it is bound whatever its node says, so its
 * bind moves in place of the node.
 *
 * @param skins The skinned meshes of the part, bound in the axes of the object.
 * @param rest The points at rest, in the axes of the object.
 * @param turn The attitude of the root link at rest in these axes.
 */
export function moveCarriedPart(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  object: THREE.Object3D,
  node: THREE.Object3D,
  skins: readonly THREE.SkinnedMesh[],
  points: IAutoMovieRigLooseMatter.ICarried["points"],
  rest: Float32Array,
  turn: THREE.Quaternion,
): ICarriedPart {
  const [whole]: readonly (ISite | null)[] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
    loose,
    points,
    [{ points: rest.length / 3 }],
  );
  const position: THREE.Vector3 = node.position.clone();
  const quaternion: THREE.Quaternion = node.quaternion.clone();
  const binds: readonly THREE.Matrix4[] =
    skins.map(({ bindMatrix }: THREE.SkinnedMesh): THREE.Matrix4 =>
      bindMatrix.clone(),
    );
  let places = new Float64Array(3 * whole!.points.length);
  function frame(site: ISite, now: Float32Array): THREE.Matrix4 {
    if (places.length !== 3 * site.points.length)
      places = new Float64Array(3 * site.points.length);
    for (const [i, point] of site.points.entries()) {
      places[3 * i] = now[3 * point]!;
      places[3 * i + 1] = now[3 * point + 1]!;
      places[3 * i + 2] = now[3 * point + 2]!;
    }
    return standing(site, places, turn);
  }
  /** What turns the axes of the object into the frame of its site at rest. */
  const toSite: THREE.Matrix4 = frame(whole!, rest).invert();
  /** Where it stands in the frame of its site. */
  const beside: THREE.Matrix4 = toSite.clone().multiply(matrixIn(object, node));
  return {
    learn: (
      blocks: readonly IAutoMovieStagedLoose[],
    ): ReturnType<ICarriedPart["learn"]> => {
      if (blocks.length === 0)
        return (now: Float32Array | null, key: Uint32Array | null): boolean =>
          write(now, key === null ? whole! : null);
      const sites: Map<Uint32Array | null, ISite | null> = new Map([[null, whole!]]);
      let cells: Uint32Array | null = null;
      const followed: readonly (ISite | null)[] =
        AutoMovieGeometryLooseSiteOperations.followLooseSite(loose, points, blocks);
      for (const [i, block] of blocks.entries()) {
        cells = block.cells ?? cells;
        sites.set(cells, followed[i]!);
      }
      return (now: Float32Array | null, key: Uint32Array | null): boolean => write(now, sites.get(key) ?? null);
    },
    dispose: (): void => undefined,
  };
  function write(now: Float32Array | null, site: ISite | null): boolean {
    if (now === null) {
      node.position.copy(position);
      node.quaternion.copy(quaternion);
      for (const [i, { bindMatrix }] of skins.entries())
        bindMatrix.copy(binds[i]!);
    } else if (
      site?.points.every((one: number): boolean => 3 * one < now.length)
    ) {
      const stands: THREE.Matrix4 = frame(site, now);
      if (skins.length === 0)
        matrixIn(object, node.parent!).invert()
          .multiply(stands).multiply(beside)
          .decompose(node.position, node.quaternion, new THREE.Vector3());
      else {
        stands.multiply(toSite);
        for (const [i, { bindMatrix }] of skins.entries())
          bindMatrix.multiplyMatrices(stands, binds[i]!);
      }
    }
    if (!node.matrixAutoUpdate) node.updateMatrix();
    return now === null || site !== null;
  }
}

type ISite = AutoMovieGeometryLooseSiteOperations.ILooseSite;

/** The frame of a site in the axes of the points. Where no attitude is nearest it has that of the root. */
function standing(
  site: ISite,
  places: Float64Array,
  { x, y, z, w }: THREE.Quaternion,
): THREE.Matrix4 {
  const place = AutoMovieGeometryLooseSiteOperations.placeLooseSite(
    site,
    places,
    null,
    { rotation: { x, y, z, w } },
  );
  const position: THREE.Vector3 = new THREE.Vector3();
  if (place) position.copy(place.at.position);
  else {
    const one: THREE.Vector3 = new THREE.Vector3();
    for (const [i, weight] of site.weights.entries())
      position.addScaledVector(one.fromArray(places, 3 * i), weight);
  }
  const { x: a, y: b, z: c, w: d }: Pick<THREE.Quaternion, "x" | "y" | "z" | "w"> = place?.at.rotation ??
    { x, y, z, w };
  return new THREE.Matrix4().compose(
    position,
    new THREE.Quaternion(a, b, c, d),
    new THREE.Vector3(1, 1, 1),
  );
}
