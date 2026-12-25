import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSite,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IRiggedObject } from "./IRiggedObject";
import { RIG_PLACES } from "./RIG_PLACES";

/**
 * Let a drawn body tell where each link and site of its rig stands, and return what takes
 * the link frames of a sample.
 *
 * The frames of the motion are read as they are, so a link without a node of its own has a
 * place too. Nothing is worked out until a place is asked for. A site on a loose part is
 * taken where the link that carries the part holds it at rest.
 */
export function bindRigPlaces(
  object: IRiggedObject,
  { rig, links, sites }: Pick<IAutoMovieResolvedRig, "rig" | "links" | "sites">,
): (frames: Float64Array) => void {
  const places: Map<string, IAutoMovieResolvedRig.IFixed> = new Map(
    links.map(({ id }, link) => [id, { link, transform: ORIGIN }] as const),
  );
  for (const [i, { id, link, carried }] of sites.entries()) {
    const on: IAutoMovieRigSite.IOwner = rig.sites![i]!.on;
    if (on.type === "link") places.set(id, { link, transform: on.frame });
    else if (carried) places.set(id, carried);
  }
  const now: Float64Array = new Float64Array(7 * links.length);
  let placed: boolean = false;
  object[RIG_PLACES] = {
    bones: links.slice(1).map(({ id, parent }) => [links[parent]!.id, id] as const),
    sets: rig.landmarks ?? [],
    has: (id): boolean => places.has(id),
    stand: (id, offset = ORIGIN.position): THREE.Vector3 | null => {
      const place: IAutoMovieResolvedRig.IFixed | undefined = places.get(id);
      if (!place || !placed) return null;
      const { link, transform: { position, rotation } }: IAutoMovieResolvedRig.IFixed = place;
      const at: THREE.Vector3 = vector(offset)
        .applyQuaternion(new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w))
        .add(vector(position))
        .applyQuaternion(new THREE.Quaternion().fromArray(now, 7 * link + 3))
        .add(new THREE.Vector3().fromArray(now, 7 * link));
      return object.parent ? at.applyMatrix4(object.parent.matrixWorld) : at;
    },
  };
  return (frames): void => {
    now.set(frames);
    placed = true;
  };
}

const ORIGIN: IAutoMovieResolvedRig.IFixed["transform"] = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function vector({ x, y, z }: IAutoMovieVector3): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}
