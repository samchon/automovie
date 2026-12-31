import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseWatch } from "./ILooseWatch";
import { nearestOnFacet } from "./nearestOnFacet";
import { nearestShares } from "./nearestShares";
import { searchMeshes } from "./searchMeshes";
import { separatePieces } from "./separatePieces";
import { shareNearest } from "./shareNearest";

describe("What is near among loose matter", (): void => {
  type Given = Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii">;

  /** Some triangles, each a matter of its own, with a thickness for each. */
  function lay(corners: readonly (readonly number[])[], radii: readonly number[]): { one: Given; places: Float64Array } {
    const count: number = corners.length;
    const facets: Uint32Array = Uint32Array.from({ length: 3 * count }, (_, k) => k);
    const edges: Uint32Array = Uint32Array.from(corners.flatMap((_, k) => [3 * k, 3 * k + 1, 3 * k + 1, 3 * k + 2, 3 * k, 3 * k + 2]));
    return {
      one: {
        meshes: { facets, edges, points: facets, joins: null } as unknown as Given["meshes"],
        matters: corners.map(() => ({})) as unknown as Given["matters"],
        owners: Uint32Array.from(facets, (point) => Math.floor(point / 3)) as unknown as Given["owners"],
        cords: [],
        radii: Float64Array.from(facets, (point) => radii[Math.floor(point / 3)]!),
      },
      places: Float64Array.from(corners.flat()),
    };
  }
  /** Let every two of them meet but those that are named. */
  function meet(count: number, never: readonly number[] = []): Pick<ILooseMeshSpan, "crosses"> {
    const keys: number[] = [];
    for (let a: number = 0; a < count; ++a)
      for (let b: number = a; b < count; ++b) if (!never.includes(a * count + b)) keys.push(a * count + b);
    return { crosses: new Map(keys.map((key) => [key, {}])) as unknown as ILooseMeshSpan["crosses"] };
  }
  /** Read every pair by its distance, without any box. */
  function readAll({ one: { meshes, owners, radii }, places }: ReturnType<typeof lay>, { crosses }: Pick<ILooseMeshSpan, "crosses">, slack: number): readonly (readonly number[])[] {
    const { facets, edges, points } = meshes!;
    const shares: Float64Array = new Float64Array(3);
    const count: number = facets.length / 3;
    const meets = (a: number, b: number): boolean => crosses.has(Math.min(owners[a]!, owners[b]!) * count + Math.max(owners[a]!, owners[b]!));
    const [corners, pairs]: [number[], number[]] = [[], []];
    for (const point of points)
      for (let facet: number = 0; facet < count; ++facet)
        if (owners[point] !== facet && meets(point, 3 * facet) && Math.sqrt(nearestOnFacet(places, point, facets, facet, shares)) <= radii[point]! + radii[3 * facet]! + 2 * slack) corners.push(point, facet);
    for (let a: number = 0; 2 * a < edges.length; ++a)
      for (let b: number = a + 1; 2 * b < edges.length; ++b)
        if (owners[edges[2 * a]!] !== owners[edges[2 * b]!] && meets(edges[2 * a]!, edges[2 * b]!) && Math.sqrt(nearestShares(places, edges[2 * a]!, edges[2 * a + 1]!, edges[2 * b]!, edges[2 * b + 1]!, shares)) <= radii[edges[2 * a]!]! + radii[edges[2 * b]!]! + 2 * slack) pairs.push(a, b);
    return [corners, pairs];
  }
  const listed = ({ corners, edges }: Pick<ILooseWatch, "corners" | "edges">): readonly (readonly number[])[] => [[...corners], [...edges]];

  test("it is everything within the thickness and the way of both sides, and nothing else", (): void => {
    // Layers on each other, one that stands across them, and one apart that is thick.
    const flat = (height: number, shift: number): readonly number[] => [shift, 0, height, 0.1 + shift, 0, height, shift, 0.1, height];
    const layers = lay([flat(0, 0), flat(0.004, 0.02), flat(0.03, -0.03), [0.03, 0.03, -0.05, 0.03, 0.03, 0.05, 0.03, 0.06, 0], [0.2, 0, 0, 0.3, 0, 0, 0.2, 0.1, 0]], [0.001, 0.001, 0.0005, 0.002, 0.04]);
    for (const slack of [0, 0.002, 0.02])
      for (const span of [meet(5), meet(5, [1, 8])])
        assert.deepEqual(listed(searchMeshes(layers.one, span, layers.places, slack)), readAll(layers, span, slack), `slack ${slack}`);
    assert.deepEqual(listed(searchMeshes(layers.one, { crosses: new Map() }, layers.places, 0.02)), [[], []]);
  });

  test("an edge whose ends lie on each other stays in the list, because it may open", (): void => {
    const folded = lay([[0, 0, 0, 0, 0, 0, 0.1, 0, 0], [0, 0, 0.01, 0, 0, 0.01, 0, 0.1, 0.01]], [0.001, 0.001]);
    const { edges } = searchMeshes(folded.one, meet(2), folded.places, 0);
    assert.ok(Array.from({ length: edges.length / 2 }, (_, k) => [edges[2 * k], edges[2 * k + 1]].join()).includes("0,3"));
  });

  test("joined points are a common point of the parts around them, and of no others", (): void => {
    // Three triangles above each other within their thickness, so every corner is near every other triangle.
    const { one, places } = lay([0, 0.001, 0.002].map((height) => [0, 0, height, 0.1, 0, height, 0, 0.1, height]), [0.002, 0.002, 0.002]);
    // The first corner of the lowest triangle is one with that of the highest.
    const joins: Uint32Array = Uint32Array.of(0, 1, 2, 3, 4, 5, 0, 7, 8);
    const pairsOf = (all: Uint32Array): readonly string[] =>
      Array.from({ length: all.length / 2 }, (_, k) => `${all[2 * k]}-${all[2 * k + 1]}`);
    const free = searchMeshes(one, meet(3), places, 0);
    const joined = searchMeshes({ ...one, meshes: { ...one.meshes!, joins } }, meet(3), places, 0);
    const [corners, kept]: readonly (readonly string[])[] = [free, joined].map((watch) => pairsOf(watch.corners));
    assert.deepEqual(corners!.filter((pair) => !kept!.includes(pair)), ["0-2", "6-0"]);
    // Two edges of each triangle end at that corner: numbers 0 and 2 of the lowest, 6 and 8 of the highest.
    const [edges, left]: readonly (readonly string[])[] = [free, joined].map((watch) => pairsOf(watch.edges));
    assert.deepEqual(edges!.filter((pair) => !left!.includes(pair)).sort(), ["0-6", "0-8", "2-6", "2-8"]);
    assert.ok(left!.includes("1-7"));
  });

  test("two straight pieces are nearest in between, at an end, and all along when they are parallel", (): void => {
    const shares: Float64Array = new Float64Array(2);
    const read = (places: readonly number[]): readonly number[] => {
      const square: number = nearestShares(Float64Array.from(places), 0, 1, 2, 3, shares);
      const at = (k: number): readonly [number, number, number] => [places[3 * k]!, places[3 * k + 1]!, places[3 * k + 2]!];
      assert.deepEqual([...shareNearest(at(0), at(1), at(2), at(3))], [...shares]);
      return [...shares, square];
    };
    assert.deepEqual(read([-1, 0, 0, 1, 0, 0, 0, -1, 2, 0, 3, 2]), [0.5, 0.25, 4]);
    assert.deepEqual(read([0, 0, 0, 1, 0, 0, 3, 0, 0, 4, 1, 0]), [1, 0, 4]);
    assert.equal(read([0, 0, 0, 1, 0, 0, 0, 0, 3, 1, 0, 3])[2], 9);
  });

  test("nearestShares reads each endpoint once for ordinary, folded and scaled edges", (): void => {
    const shares = new Float64Array(2);
    for (const scale of [1, 2 ** -600, 2 ** 600]) {
      for (const folded of [false, true]) {
        // The two lines intersect halfway along the first and one
        // quarter along the second. Fold the latter onto that point.
        const points = Float64Array.of(
          -scale, 0, 0, scale, 0, 0,
          0, folded ? 0 : -scale, 0, 0, folded ? 0 : 3 * scale, 0,
        );
        const reads = new Uint32Array(points.length);
        const seen = new Proxy(points, {
          get(source, key) {
            if (typeof key === "string" && Number.isInteger(Number(key))) ++reads[Number(key)];
            return Reflect.get(source, key, source);
          },
        });
        assert.equal(nearestShares(seen, 0, 1, 2, 3, shares), folded ? Infinity : 0);
        assert.deepEqual([...shares], [0.5, folded ? 0 : 0.25]);
        assert.deepEqual(reads, new Uint32Array(points.length).fill(1));
      }
    }
  });

  test("a piece without a length has no distance, in either order, but still a nearest place", (): void => {
    const shares: Float64Array = new Float64Array(2);
    const line: readonly number[] = [0, 0, 0, 4, 0, 0];
    // Beside the line, before its begin and behind its end.
    for (const [x, share] of [[1, 0.25], [-3, 0], [9, 1]] as const) {
      const point: readonly number[] = [x, 0, 1, x, 0, 1];
      assert.equal(nearestShares(Float64Array.of(...line, ...point), 0, 1, 2, 3, shares), Infinity);
      assert.deepEqual([...shares], [share, 0]);
      assert.equal(nearestShares(Float64Array.of(...point, ...line), 0, 1, 2, 3, shares), Infinity);
      assert.deepEqual([...shares], [0, share]);
      // Two cords of which one piece is folded keep the distance of the place where it is folded.
      const [a, b, c, d] = [line.slice(0, 3), line.slice(3), point.slice(0, 3), point.slice(3)] as unknown as Parameters<typeof separatePieces>;
      const apart: number = Math.sqrt(1 + (x - 4 * share) * (x - 4 * share));
      assert.equal(separatePieces(a, b, c, d), apart);
      assert.equal(separatePieces(c, d, a, b), apart);
    }
    assert.equal(nearestShares(Float64Array.of(1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1), 0, 1, 2, 3, shares), Infinity);
    assert.deepEqual([...shares], [0, 0]);
  });
});
