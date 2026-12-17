import * as THREE from "three";

/**
 * Reduce an owned clone to the whole triangles its draw range renders.
 *
 * The merge copies every index or vertex and ignores `drawRange`, so a part
 * drawing a sub-range would gain hidden triangles. The range is clamped as
 * three's renderer clamps it, to `[max(start, 0), min(start + count, total))`
 * over the index (indexed) or vertices (non-indexed), and a trailing partial
 * triangle the GPU would drop is dropped. Indexed geometry keeps its vertices
 * and slices only the index; non-indexed geometry slices every attribute,
 * de-interleaving an interleaved one, so triangles still start at the range
 * start and later winding reversal keeps the same triples. Replaced attributes
 * keep their array type and normalization, groups are cleared (the merge
 * writes one per part) and the full draw range is restored. A range already
 * covering whole triangles of the full buffer is left untouched.
 *
 * @param geometry The owned clone to trim.
 */
export function trimDrawRange(geometry: THREE.BufferGeometry): void {
  const index: THREE.BufferAttribute | null = geometry.index;
  const total: number =
    index !== null ? index.count : geometry.getAttribute("position").count;
  const start: number = Math.max(geometry.drawRange.start, 0);
  const end: number = Math.min(
    geometry.drawRange.start + geometry.drawRange.count,
    total,
  );
  const count: number = Math.max(end - start, 0);
  const kept: number = count - (count % 3);
  if (start === 0 && kept === total) return;
  if (index !== null)
    geometry.setIndex(
      new THREE.BufferAttribute(index.array.slice(start, start + kept), 1),
    );
  else
    for (const [name, source] of Object.entries(geometry.attributes)) {
      const attribute: THREE.BufferAttribute =
        source instanceof THREE.InterleavedBufferAttribute
          ? source.clone()
          : source;
      // The attribute's own class keeps decoding such as Float16's half floats.
      const Attribute: typeof THREE.BufferAttribute =
        attribute.constructor as typeof THREE.BufferAttribute;
      geometry.setAttribute(
        name,
        new Attribute(
          attribute.array.slice(
            start * attribute.itemSize,
            (start + kept) * attribute.itemSize,
          ),
          attribute.itemSize,
          attribute.normalized,
        ),
      );
    }
  geometry.clearGroups();
  geometry.setDrawRange(0, Infinity);
}
