import * as THREE from "three";

/**
 * Halve the edges of a shape until each is as short as asked. Two triangles halve their
 * common edge at the same places, so no gap opens. Everything that the corners carry goes
 * on over the new ones, and the groups keep their materials.
 *
 * @param length The length of an edge between two corners, zero for one that stays whole.
 * @param step Greatest length, above zero.
 */
export function divideEdges(
  source: THREE.BufferGeometry,
  length: (a: THREE.Vector3, b: THREE.Vector3) => number,
  step: number,
): THREE.BufferGeometry {
  const { position }: THREE.NormalBufferAttributes = source.attributes;
  const places: THREE.Vector3[] = Array.from(
    { length: position!.count },
    (_, corner): THREE.Vector3 =>
      new THREE.Vector3().fromBufferAttribute(position!, corner),
  );
  /** The two corners that each new one lies between. */
  const ends: [number, number][] = [];
  const middles: Map<number, number> = new Map();
  function middleOf(a: number, b: number): number {
    const key: number = Math.min(a, b) * CORNERS + Math.max(a, b);
    let middle: number | undefined = middles.get(key);
    if (middle === undefined) {
      middle = places.push(places[a]!.clone().lerp(places[b]!, 0.5)) - 1;
      ends.push([a, b]);
      middles.set(key, middle);
    }
    return middle;
  }

  const count: number = source.index?.count ?? position!.count;
  const groups: readonly { start: number; count: number; materialIndex?: number }[] =
    source.groups.length ? source.groups : [{ start: 0, count }];
  const indices: number[] = [];
  const stack: number[] = [];
  const out: THREE.BufferGeometry = new THREE.BufferGeometry();
  for (const group of groups) {
    const start: number = indices.length;
    const end: number = Math.min(count, group.start + group.count);
    for (let first: number = group.start; first + 2 < end; first += 3) {
      stack.push(
        source.index?.getX(first) ?? first,
        source.index?.getX(first + 1) ?? first + 1,
        source.index?.getX(first + 2) ?? first + 2,
      );
      while (stack.length > 0) {
        const c0: number = stack.pop()!;
        const b0: number = stack.pop()!;
        const a0: number = stack.pop()!;
        const s0: number = length(places[a0]!, places[b0]!);
        const s1: number = length(places[b0]!, places[c0]!);
        const s2: number = length(places[c0]!, places[a0]!);
        const longest: number = s0 >= s1 ? (s0 >= s2 ? s0 : s2) : (s1 >= s2 ? s1 : s2);
        if (longest <= step) {
          indices.push(a0, b0, c0);
          continue;
        }
        let a: number;
        let b: number;
        let c: number;
        if (s0 === longest) {
          a = a0;
          b = b0;
          c = c0;
        } else if (s1 === longest) {
          a = b0;
          b = c0;
          c = a0;
        } else {
          a = c0;
          b = a0;
          c = b0;
        }
        const middle: number = middleOf(a, b);
        stack.push(a, middle, c, middle, b, c);
      }
    }
    if (source.groups.length)
      out.addGroup(start, indices.length - start, group.materialIndex);
  }

  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { count: old, itemSize: size }: { readonly count: number; readonly itemSize: number } = attribute;
    const values: Float32Array = new Float32Array(size * places.length);
    for (let axis: number = 0; axis < size; ++axis) {
      for (let corner: number = 0; corner < old; ++corner)
        values[size * corner + axis] = attribute.getComponent(corner, axis);
      for (const [i, [a, b]] of ends.entries())
        values[size * (old + i) + axis] =
          (values[size * a + axis]! + values[size * b + axis]!) / 2;
    }
    out.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  out.setIndex(indices);
  if (out.attributes.normal) out.normalizeNormals();
  return out;
}

/** More than any corner number of a shape, so that two of them make one key. */
const CORNERS: number = 67108864;
