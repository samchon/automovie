import type {
  IAutoMovieMotionBranch,
  IAutoMovieWind,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderWindBendObject } from "../../scene/mesh/IAutoMovieRenderWindBendObject";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { isMesh } from "../three-kinds/isMesh";
import { prepareWindBend } from "../wind-bend/prepareWindBend";

/**
 * Bind flexible wind-bending parts of one model instance from the beam
 * declarations published on the model.
 *
 * Each bound part wraps the prepared template's shared buffers in an
 * instance-owned `BufferGeometry` so sibling instances keep their shared
 * buffers and bounds untouched. Disposing releases only the wrapper geometry
 * without disposing shared attributes.
 *
 * A beam declaration naming no drawn part records a `wind-bend-missing` fault
 * on the instance root.
 */
export function mountModelWindBend(props: {
  model: string;
  object: THREE.Object3D;
  stems: Readonly<Record<string, IAutoMovieMotionBranch>>;
  parts: ReadonlyMap<string, THREE.Object3D>;
  wind: IAutoMovieWind;
}): IAutoMovieRenderWindBendObject {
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
        code: "wind-bend-missing",
        about: id,
        message: `The model "${props.model}" declares wind bending for "${id}", which is not one of its drawn parts, so nothing turns on it.`,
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
    const turned: IAutoMovieRenderWindBendObject = prepareWindBend({
      wind: props.wind,
      plates: kinds.map(
        (
          [mesh, { leaves: area, ...stem }]: [THREE.Mesh, IAutoMovieMotionBranch],
        ) => ({ mesh, beam: { ...stem, area } }),
      ),
    });
    restore.push((): void => turned.dispose());
    return { apply: turned.apply, dispose: release };
  } catch (error) {
    release();
    throw error;
  }
}
