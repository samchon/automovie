import type {
  IAutoMovieMotionBranch,
  IAutoMovieWind,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderLeavesObject } from "../../scene/mesh/IAutoMovieRenderLeavesObject";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { isMesh } from "../three-kinds/isMesh";
import { prepareWindBend } from "../wind-bend/prepareWindBend";

/**
 * Turn the leaves of one model instance in a wind, each leafy part on the stem
 * the model publishes for it.
 *
 * The turn writes two attributes and grows the bounds of the geometry it
 * reads, and a prepared model's instances share their geometries. So each
 * leafy part first draws a geometry of its own over the same buffers, its
 * siblings keep theirs as they were, and nothing is copied or uploaded again.
 * `dispose` gives the part its shared geometry back and lets go of its own
 * without the shared buffers, which stay on the GPU for the siblings.
 *
 * A stem that names no drawn part of the instance turns nothing, which the object
 * of the instance names as a fault.
 */
export function mountModelLeaves(props: {
  model: string;
  object: THREE.Object3D;
  stems: Readonly<Record<string, IAutoMovieMotionBranch>>;
  parts: ReadonlyMap<string, THREE.Object3D>;
  wind: IAutoMovieWind;
}): IAutoMovieRenderLeavesObject {
  const kinds: [THREE.Mesh, IAutoMovieMotionBranch][] = Object.entries(
    props.stems,
  ).flatMap(
    ([id, beam]: [string, IAutoMovieMotionBranch]): [
      THREE.Mesh,
      IAutoMovieMotionBranch,
    ][] => {
      const part: THREE.Object3D | undefined = props.parts.get(id);
      if (part !== undefined && isMesh(part)) return [[part, beam]];
      setDrawFault(props.object, {
        code: "leaves-missing",
        about: id,
        message: `The model "${props.model}" has a stem for "${id}", which is not one of its drawn parts, so nothing turns on it.`,
      });
      return [];
    },
  );

  const restore: Array<() => void> = [];
  function release(): void {
    for (const step of restore.splice(0).reverse()) step();
  }
  for (const [mesh] of kinds) {
    const shared: THREE.BufferGeometry = mesh.geometry;
    const own: THREE.BufferGeometry = new THREE.BufferGeometry();
    own.setIndex(shared.index);
    for (const [name, attribute] of Object.entries(shared.attributes))
      own.setAttribute(name, attribute);
    own.morphAttributes = shared.morphAttributes;
    own.morphTargetsRelative = shared.morphTargetsRelative;
    own.userData = shared.userData;
    own.groups = shared.groups;
    own.drawRange = shared.drawRange;
    own.boundingBox = shared.boundingBox?.clone() ?? null;
    own.boundingSphere = shared.boundingSphere?.clone() ?? null;
    mesh.geometry = own;
    restore.push((): void => {
      mesh.geometry = shared;
      // Disposing a geometry removes every buffer it holds from the GPU, so the
      // shared ones leave it first.
      own.setIndex(null);
      for (const name of Object.keys(own.attributes)) own.deleteAttribute(name);
      own.dispose();
    });
  }
  try {
    const turned: IAutoMovieRenderLeavesObject = prepareWindBend({
      wind: props.wind,
      leaves: kinds.map(
        (
          [mesh, { leaves: area, ...stem }]: [THREE.Mesh, IAutoMovieMotionBranch],
        ) =>
          ({ mesh, beam: { ...stem, area } }),
      ),
    });
    restore.push((): void => turned.dispose());
    return { apply: turned.apply, dispose: release };
  } catch (error) {
    release();
    throw error;
  }
}
