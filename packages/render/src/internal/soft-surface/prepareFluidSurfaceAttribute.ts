import * as THREE from "three";

/**
 * Bind one owned Float32 attribute slot to fluid geometry and return the call
 * that uploads its values.
 */
export function prepareFluidSurfaceAttribute(
  geometry: THREE.BufferGeometry,
  name: string,
  itemSize: number,
): (source: ArrayLike<number> | null) => void {
  let attribute: THREE.Float32BufferAttribute | undefined;
  let storage: THREE.TypedArray | undefined;
  return (source: ArrayLike<number> | null): void => {
    const length: number = source?.length ?? 0;
    if (
      attribute !== undefined &&
      geometry.getAttribute(name) === attribute &&
      attribute.array === storage &&
      attribute.array.length === length &&
      attribute.itemSize === itemSize &&
      !attribute.normalized &&
      attribute.usage === THREE.StaticDrawUsage &&
      attribute.gpuType === THREE.FloatType
    ) {
      if (source !== null) attribute.copyArray(source);
      // An empty range list uploads the entire buffer.
      attribute.clearUpdateRanges();
      attribute.needsUpdate = true;
    } else {
      attribute = new THREE.Float32BufferAttribute(source ?? 0, itemSize);
      storage = attribute.array;
      geometry.setAttribute(name, attribute);
    }
  };
}
