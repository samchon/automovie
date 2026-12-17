import * as THREE from "three";

/**
 * Make one chunk batch's geometry over a prepared tier's vertex data.
 *
 * The index and vertex attributes are the tier's own objects, so the renderer
 * uploads them once per tier rather than once per chunk; winding, groups,
 * draw range and bounds match a clone. Per-instance attributes the caller adds
 * belong to this geometry alone. Disposing it releases the shared GPU buffers,
 * so every batch over one tier must retire with that tier.
 *
 * @param source The prepared tier geometry, with no morph attributes.
 * @returns A geometry sharing the tier's index and vertex attributes.
 */
export function shareInstancedGeometry(
  source: THREE.BufferGeometry,
): THREE.BufferGeometry {
  if (source.boundingBox === null) source.computeBoundingBox();
  if (source.boundingSphere === null) source.computeBoundingSphere();
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.name = source.name;
  geometry.setIndex(source.index);
  for (const [name, attribute] of Object.entries(source.attributes))
    geometry.setAttribute(name, attribute);
  for (const group of source.groups)
    geometry.addGroup(group.start, group.count, group.materialIndex);
  geometry.setDrawRange(source.drawRange.start, source.drawRange.count);
  geometry.boundingBox = source.boundingBox!.clone();
  geometry.boundingSphere = source.boundingSphere!.clone();
  geometry.userData = JSON.parse(JSON.stringify(source.userData));
  return geometry;
}
