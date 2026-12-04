import * as THREE from "three";

/** Bind the index storage owned by one water mesh. */
export function prepareFluidSurfaceIndex(
  geometry: THREE.BufferGeometry,
): (values: number[] | null) => void {
  let attribute: THREE.BufferAttribute | null = null;
  let storage: THREE.TypedArray | undefined;
  return (values: number[] | null): void => {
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
        (needsUint32(values) ? Uint32Array : Uint16Array)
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
    geometry.setIndex(values ?? []);
    attribute = geometry.getIndex()!;
    storage = attribute.array;
    attribute.version = version + 1;
  };
}

/** Match Three's index-width selection, including its primitive restart value. */
function needsUint32(values: number[] | null): boolean {
  if (values === null) return false;
  // https://github.com/mrdoob/three.js/blob/r187/src/utils.js#L61
  for (let offset: number = values.length - 1; offset >= 0; --offset)
    if (values[offset]! >= 0xffff) return true;
  return false;
}
