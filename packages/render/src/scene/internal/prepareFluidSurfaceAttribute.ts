import * as THREE from "three";

/**
 * Bind one owned Float32 attribute slot to fluid geometry.
 *
 * An array uploads existing values. A scalar length reserves storage the
 * caller fills before returning control to the renderer.
 */
export function prepareFluidSurfaceAttribute(
  geometry: THREE.BufferGeometry,
  name: string,
  itemSize: number,
): (source: number[] | number | null) => THREE.TypedArray {
  let attribute: THREE.Float32BufferAttribute | undefined;
  let storage: THREE.TypedArray | undefined;
  return (source: number[] | number | null): THREE.TypedArray => {
    const length: number =
      typeof source === "number" ? source : (source?.length ?? 0);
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
      if (source !== null && typeof source !== "number")
        attribute.copyArray(source);
      // An empty range list uploads the entire buffer.
      attribute.clearUpdateRanges();
      attribute.needsUpdate = true;
    } else {
      attribute = new THREE.Float32BufferAttribute(source ?? 0, itemSize);
      storage = attribute.array;
      geometry.setAttribute(name, attribute);
    }
    return attribute.array;
  };
}
