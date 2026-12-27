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
  const out: THREE.BufferGeometry = new THREE.BufferGeometry();
  for (const group of groups) {
    const start: number = indices.length;
    const end: number = Math.min(count, group.start + group.count);
    for (let first: number = group.start; first + 2 < end; first += 3) {
      const rest: number[][] = [
        [0, 1, 2].map((i): number => source.index?.getX(first + i) ?? first + i),
      ];
      for (
        let corners: number[] | undefined = rest.pop();
        corners;
        corners = rest.pop()
      ) {
        const sides: readonly number[] = corners.map((corner, i): number =>
          length(places[corner]!, places[corners![(i + 1) % 3]!]!),
        );
        const longest: number = Math.max(...sides);
        if (longest <= step) {
          indices.push(...corners);
          continue;
        }
        const at: number = sides.indexOf(longest);
        const [a, b, c] = [0, 1, 2].map(
          (i): number => corners![(at + i) % 3]!,
        ) as [number, number, number];
        const middle: number = middleOf(a, b);
        rest.push([a, middle, c], [middle, b, c]);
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
