import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type { IAutoMovieRigLoose, IAutoMovieRigLooseMatter } from "@automovie/interface";
import * as THREE from "three";

import type { ICarriedPart } from "./ICarriedPart";
import { matrixIn } from "./matrixIn";

/**
 * Move a stiff part, such as a badge on a coat, as a site on the points that carry it.
 *
 * It keeps the place and the attitude that it has beside its points at rest, so the model
 * has to be at rest now.
 *
 * @param rest The points at rest, in the axes of the object.
 * @param turn The attitude of the root link at rest in these axes.
 */
export function moveCarriedPart(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  object: THREE.Object3D,
  node: THREE.Object3D,
  points: IAutoMovieRigLooseMatter.ICarried["points"],
  rest: Float32Array,
  turn: THREE.Quaternion,
): ICarriedPart {
  const [whole] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
    loose, points, [{ points: rest.length / 3 }],
  );
  const position: THREE.Vector3 = node.position.clone();
  const quaternion: THREE.Quaternion = node.quaternion.clone();
  /** Where it stands in the frame of its site. */
  const beside: THREE.Matrix4 =
    standing(whole!, rest, turn).invert().multiply(matrixIn(object, node));
  /** What is read of the matter for each set of cells, `null` where nothing at the site is left. */
  const sites: Map<Uint32Array | null, ISite | null> = new Map([[null, whole!]]);
  return {
    learn: (blocks): void => {
      let cells: Uint32Array | null = null;
      const followed: readonly (ISite | null)[] =
        AutoMovieGeometryLooseSiteOperations.followLooseSite(loose, points, blocks);
      for (const [i, block] of blocks.entries()) {
        cells = block.cells ?? cells;
        sites.set(cells, followed[i]!);
      }
    },
    write: (now, cells): boolean => {
      const known: ISite | null | undefined = sites.get(cells);
      const site: ISite | null = known === undefined ? sites.get(null)! : known;
      if (now === null) {
        node.position.copy(position);
        node.quaternion.copy(quaternion);
      } else if (site?.points.every((one): boolean => 3 * one < now.length))
        matrixIn(object, node.parent!).invert()
          .multiply(standing(site, now, turn)).multiply(beside)
          .decompose(node.position, node.quaternion, new THREE.Vector3());
      if (!node.matrixAutoUpdate) node.updateMatrix();
      return now === null || site !== null;
    },
    dispose: (): void => undefined,
  };
}

type ISite = AutoMovieGeometryLooseSiteOperations.ILooseSite;

/** The frame of a site in the axes of the points. Where no attitude is nearest it has that of the root. */
function standing(
  site: ISite,
  points: Float32Array,
  { x, y, z, w }: THREE.Quaternion,
): THREE.Matrix4 {
  const places: Float64Array = Float64Array.from(
    { length: 3 * site.points.length },
    (_, at): number => points[3 * site.points[Math.floor(at / 3)]! + (at % 3)]!,
  );
  const place: AutoMovieGeometryLooseSiteOperations.ILooseSitePlace | null =
    AutoMovieGeometryLooseSiteOperations.placeLooseSite(
      site, places, new Float64Array(places.length),
      { rotation: { x, y, z, w }, angular: { x: 0, y: 0, z: 0 } },
    );
  const position: THREE.Vector3 = new THREE.Vector3();
  const one: THREE.Vector3 = new THREE.Vector3();
  for (const [i, weight] of site.weights.entries())
    position.addScaledVector(one.fromArray(places, 3 * i), weight);
  const { x: a, y: b, z: c, w: d } = place?.at.rotation ?? { x, y, z, w };
  return new THREE.Matrix4().compose(
    position, new THREE.Quaternion(a, b, c, d), new THREE.Vector3(1, 1, 1),
  );
}
