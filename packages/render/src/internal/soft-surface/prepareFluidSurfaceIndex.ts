import * as THREE from "three";

import { needsUint32Index } from "./needsUint32Index";

/** Bind the index storage owned by one fluid mesh. */
export function prepareFluidSurfaceIndex(
  geometry: THREE.BufferGeometry,
): (values: ArrayLike<number> | null) => void {
  let attribute: THREE.BufferAttribute | null = null;
  let storage: THREE.TypedArray | undefined;
  return (values: ArrayLike<number> | null): void => {
    const installed: THREE.BufferAttribute | null = geometry.getIndex();
    const count: number = values?.length ?? 0;
    if (
      attribute !== null &&
      installed === attribute &&
      attribute.array === storage &&
      attribute.array.length === count &&
      attribute.count === count &&
      attribute.itemSize === 1 &&
      !attribute.normalized &&
      attribute.usage === THREE.StaticDrawUsage &&
      attribute.gpuType === THREE.FloatType &&
      attribute.array instanceof
        (needsUint32Index(values, geometry.getAttribute("position")?.count)
          ? Uint32Array
          : Uint16Array)
    ) {
      if (values !== null && count !== 0) attribute.copyArray(values);
      // An empty range list uploads the entire buffer after this full copy.
      attribute.clearUpdateRanges();
      attribute.needsUpdate = true;
      return;
    }

    // Three's WebGL wireframe cache uses the geometry's increasing index version.
    const version: number = Math.max(
      attribute?.version ?? -1,
      installed?.version ?? -1,
    );
    const useUint32: boolean = needsUint32Index(
      values,
      geometry.getAttribute("position")?.count,
    );
    const nextStorage: Uint32Array | Uint16Array = useUint32
      ? values === null
        ? new Uint32Array(0)
        : Uint32Array.from(values)
      : values === null
        ? new Uint16Array(0)
        : Uint16Array.from(values);
    const nextAttribute: THREE.BufferAttribute = new THREE.BufferAttribute(
      nextStorage,
      1,
    );
    geometry.setIndex(nextAttribute);
    attribute = nextAttribute;
    storage = nextStorage;
    attribute.version = version + 1;
  };
}
