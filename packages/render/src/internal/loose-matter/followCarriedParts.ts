import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type { IAutoMovieRigLoose, IAutoMovieRigLooseMatter } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { ICarriedParts } from "./ICarriedParts";

/**
 * Let the parts of a model that lie on loose matter, such as a badge on a coat, follow the
 * points that carry them as a site on these points does.
 *
 * Each part keeps the place and the attitude that it has beside its points at rest, so the
 * model has to be at rest now. A part whose matter was cut away altogether is not drawn.
 *
 * @param root Where the root link stands in the object of the model at rest.
 */
export function followCarriedParts(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  root: THREE.Matrix4,
): ICarriedParts {
  const turn: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(root);
  const still: Float32Array = new Float32Array(loose.rest.length);
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let first: number = 0; first < still.length; first += 3)
    point.fromArray(loose.rest, first).applyMatrix4(root).toArray(still, first);
  const riders: readonly IRider[] = (loose.carries ?? []).flatMap(
    ({ part, points }: IAutoMovieRigLooseMatter.ICarried): readonly IRider[] => {
      const node: THREE.Object3D | undefined = parts.get(part);
      if (!node) return [];
      const [whole] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
        loose, points, [{ points: still.length / 3 }],
      );
      // One that is hidden with its matter now was shown before that.
      if (node.userData[GONE] === true) node.visible = true;
      delete node.userData[GONE];
      return [{
        node,
        points,
        visible: node.visible,
        position: node.position.clone(),
        quaternion: node.quaternion.clone(),
        beside: standing(whole!, still, turn).invert().multiply(matrixIn(object, node)),
        sites: new Map([[null, whole!]]),
      }];
    },
  );
  return {
    learn: (blocks): void => {
      for (const { points, sites } of riders) {
        let cells: Uint32Array | null = null;
        const followed: readonly (ISite | null)[] =
          AutoMovieGeometryLooseSiteOperations.followLooseSite(loose, points, blocks);
        for (const [i, block] of blocks.entries()) {
          cells = block.cells ?? cells;
          sites.set(cells, followed[i]!);
        }
      }
    },
    write: (points, cells): void => {
      for (const { node, visible, position, quaternion, beside, sites } of riders) {
        const known: ISite | null | undefined = sites.get(cells);
        const site: ISite | null = known === undefined ? sites.get(null)! : known;
        const gone: boolean = points !== null && site === null;
        node.visible = visible && !gone;
        node.userData[GONE] = visible && gone;
        if (points === null) {
          node.position.copy(position);
          node.quaternion.copy(quaternion);
        } else if (site?.points.every((one): boolean => 3 * one < points.length))
          matrixIn(object, node.parent!).invert()
            .multiply(standing(site, points, turn)).multiply(beside)
            .decompose(node.position, node.quaternion, new THREE.Vector3());
        if (!node.matrixAutoUpdate) node.updateMatrix();
      }
    },
  };
}

/** The mark on a part that is hidden because its matter was cut away. */
const GONE: string = "automovieCarriedGone";

type ISite = AutoMovieGeometryLooseSiteOperations.ILooseSite;

/** One part that points carry. */
interface IRider {
  readonly node: THREE.Object3D;
  readonly points: IAutoMovieRigLooseMatter.ICarried["points"];
  /** How it stands at rest. */
  readonly visible: boolean;
  readonly position: THREE.Vector3;
  readonly quaternion: THREE.Quaternion;
  /** Where it stands in the frame of its site. */
  readonly beside: THREE.Matrix4;
  /** What is read of the matter for each set of cells, `null` where nothing at the site is left. */
  readonly sites: Map<Uint32Array | null, ISite | null>;
}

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

/** What turns the axes of a node into those of the object above it. */
function matrixIn(object: THREE.Object3D, node: THREE.Object3D): THREE.Matrix4 {
  const out: THREE.Matrix4 = new THREE.Matrix4();
  for (let at: THREE.Object3D = node; at !== object; at = at.parent!) {
    if (at.matrixAutoUpdate) at.updateMatrix();
    out.premultiply(at.matrix);
  }
  return out;
}