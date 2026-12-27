import * as THREE from "three";

/** Keep only the vertices of an owned indexed clone that its triangles name, in their order. */
export function dropLooseVertices(geometry: THREE.BufferGeometry): void {
  const { index }: THREE.BufferGeometry = geometry;
  if (index === null) return;
  const total: number = geometry.getAttribute("position").count;
  const numbers: Int32Array = new Int32Array(total).fill(-1);
  for (let corner: number = 0; corner < index.count; ++corner)
    numbers[index.getX(corner)] = 0;
  const kept: number[] = [];
  for (let vertex: number = 0; vertex < total; ++vertex)
    if (numbers[vertex] === 0) numbers[vertex] = kept.push(vertex) - 1;
  if (kept.length === total) return;
  geometry.setIndex(
    Array.from(
      { length: index.count },
      (_, corner): number => numbers[index.getX(corner)]!,
    ),
  );
  for (const [name, source] of Object.entries(geometry.attributes)) {
    const attribute: THREE.BufferAttribute =
      source instanceof THREE.InterleavedBufferAttribute
        ? source.clone()
        : source;
    const { array, itemSize: size, normalized }: THREE.BufferAttribute = attribute;
    const values: THREE.TypedArray = array.slice(0, kept.length * size);
    for (const [to, from] of kept.entries())
      for (let channel: number = 0; channel < size; ++channel)
        values[to * size + channel] = array[from * size + channel]!;
    // The attribute's own class keeps decoding such as Float16's half floats.
    const Attribute: typeof THREE.BufferAttribute =
      attribute.constructor as typeof THREE.BufferAttribute;
    geometry.setAttribute(name, new Attribute(values, size, normalized));
  }
}
