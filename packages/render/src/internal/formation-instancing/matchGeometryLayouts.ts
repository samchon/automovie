import * as THREE from "three";

/**
 * Write owned geometries into one layout, so that they merge.
 *
 * Where some have an index, the others get a plain one, and an attribute that they
 * store in different types becomes Float32. The names of the attributes and their
 * components cannot be invented: the geometries that differ from the most frequent
 * set, the first on a tie, are named by the result.
 *
 * @returns The places of the geometries that do not fit.
 */
export function matchGeometryLayouts(
  geometries: readonly THREE.BufferGeometry[],
): ReadonlySet<number> {
  const counts: Map<string, number> = new Map();
  const layouts: readonly string[] = geometries.map(
    ({ attributes }): string => {
      const names: string[] = Object.keys(attributes).sort((a, b): number =>
        a < b ? -1 : 1,
      );
      const layout: string = JSON.stringify(
        names.map((name) => [name, attributes[name]!.itemSize]),
      );
      counts.set(layout, (counts.get(layout) ?? 0) + 1);
      return layout;
    },
  );
  const most: number = Math.max(0, ...counts.values());
  const common: string | undefined = layouts.find(
    (layout): boolean => counts.get(layout) === most,
  );
  const odd: Set<number> = new Set(
    layouts.flatMap((layout, i): number[] => layout === common ? [] : [i]),
  );
  const fitting: readonly THREE.BufferGeometry[] = geometries.filter(
    (_, i): boolean => !odd.has(i),
  );

  if (fitting.some(({ index }): boolean => index !== null))
    for (const geometry of fitting)
      if (geometry.index === null)
        geometry.setIndex(new THREE.BufferAttribute(
          Uint32Array.from({ length: geometry.getAttribute("position").count }, (
            _,
            i,
          ): number => i), 1));
  for (const name of Object.keys(fitting[0]?.attributes ?? {})) {
    let half: boolean = false;
    const kinds: Set<string> = new Set(fitting.map((geometry): string => {
      const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute(name);
      // A merge keeps the words of half floats and forgets that they are ones.
      if (attribute instanceof THREE.Float16BufferAttribute) half = true;
      return attribute instanceof THREE.InterleavedBufferAttribute
        ? "interleaved"
        : `${attribute.array.constructor.name} ${attribute.normalized} ${attribute.gpuType}`;
    }));
    if (kinds.size > 1 || half)
      for (const geometry of fitting) toFloats(geometry, name);
  }
  return odd;
}

/** Read an attribute by its own decoding into Float32 numbers. */
function toFloats(geometry: THREE.BufferGeometry, name: string): void {
  const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute(
    name,
  );
  const { count, itemSize } = attribute;
  const values: Float32Array<ArrayBuffer> = new Float32Array(count * itemSize);
  for (let i: number = 0; i < count; ++i) {
    values[i * itemSize] = attribute.getX(i);
    if (itemSize > 1) values[i * itemSize + 1] = attribute.getY(i);
    if (itemSize > 2) values[i * itemSize + 2] = attribute.getZ(i);
    if (itemSize > 3) values[i * itemSize + 3] = attribute.getW(i);
  }
  geometry.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
}
