import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import type { IPiercedCache } from "./IPiercedCache";
import type { ISunkenCache } from "./ISunkenCache";
import { listPierced } from "./listPierced";
import { listSunken } from "./listSunken";
import { readLooseRule } from "./readLooseRule";

describe("Where two loose parts lie in each other", (): void => {
  const part = (body: number) => ({ body, link: null, loose: 0 });
  const cross: ILooseCross = { first: 0, second: 1, near: 0.001, rule: readLooseRule([], part(0), part(1), null, null, 0) };
  const crosses: ReadonlyMap<number, ILooseCross> = new Map([[1, cross]]);
  /** A large triangle in the plane of x and z, or a tetrahedron, and behind it an upright triangle of another part. */
  function given(volume: boolean): Pick<ILooseCase, "meshes" | "matters" | "owners"> {
    const count: number = volume ? 4 : 3;
    const upright: readonly number[] = [count, count + 1, count + 2];
    return {
      matters: [{ first: 0, count }, { first: count, count: 3 }],
      owners: [...Array.from({ length: count }, () => 0), 1, 1, 1],
      meshes: {
        joins: null,
        facets: Uint32Array.of(0, 1, 2, ...upright), edges: Uint32Array.of(0, 1, 1, 2, 2, 0, count, count + 1, count + 1, count + 2, count + 2, count),
        volumes: volume ? [{ matter: 0, wear: 0, volume: { first: 0, count, mesh: { cells: Uint32Array.of(0, 1, 2, 3) } } }] : [],
      },
    } as unknown as Pick<ILooseCase, "meshes" | "matters" | "owners">;
  }
  function placeOf(places: Float64Array, { points, shares }: Pick<ILoosePierced, "points" | "shares">, from: number, to: number): readonly number[] {
    return [0, 1, 2].map((axis) => points.slice(from, to).reduce((sum, point, k) => sum + shares[from + k] * places[3 * point + axis], 0));
  }
  function same(first: readonly number[], second: readonly number[]): void {
    for (const [axis, value] of first.entries()) assert.ok(Math.abs(value + second[axis]) < 1e-12, `axis ${axis}: ${value} and ${second[axis]}`);
  }

  test("an edge goes through a triangle at one place of both", (): void => {
    const places: Float64Array = Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 2, 0, -0.5, 0, 0.1, 0.5, 0, -0.1, 0.5, 0);
    for (const scale of [1, 1e-60, 1e-120, 1e120]) {
      const found = listPierced(given(false), crosses, places.map((value) => value * scale));
      assert.deepEqual(found.map(({ points }) => points.slice(0, 2)), [[3, 4], [5, 3]], `scale ${scale}`);
      // Shares are dimensionless. Read both points in the original length unit.
      for (const one of found) same(placeOf(places, one, 0, 2), placeOf(places, one, 2, 5));
    }
    assert.deepEqual(listPierced(given(false), crosses, places.map((value, at) => (at > 8 && at % 3 === 1 ? value + 2 : value))), []);
  });

  test("a coplanar corner touches a face without crossing, including after a Float32 pose round trip", (): void => {
    const n: number = 4_194_304;
    const b = [1, (n - 2) / n, 1 / n];
    const c = [1 / n, (n - 4) / n, 1];
    // The first point has exact barycentric coordinates (1/2, 1/4, 1/4).
    // Reflect the remaining two across the contact point. Either way,
    // move the first by two binary32 steps across the plane.
    const [x, y, z] = b.map((v, i) => (v + c[i]!) / 4) as [number, number, number];
    const offset: number = 1 / (4 * n);
    const counts: number[] = [];
    for (const side of [1, -1])
      for (const move of [offset, 0, -offset]) {
        const places = Float64Array.from(Float32Array.of(
          0, 0, 0, ...b, ...c, x, y + side * move, z,
          x, y + side * 0.125, z, x + side * 0.0625, y + side * 0.125, z,
        ));
        const pierced = listPierced(given(false), crosses, places);
        counts.push(pierced.length);
        for (const hit of pierced) same(placeOf(places, hit, 0, 2), placeOf(places, hit, 2, 5));
      }
    assert.deepEqual(counts, [0, 0, 2, 0, 0, 2]);
  });

  test("a point inside a volume stands at its shares of the corners", (): void => {
    const places: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.1, 0.2, 0.3, 2, 2, 2, 3, 2, 2);
    const found = listSunken(given(true), crosses, places);
    assert.deepEqual(found.map(({ points }) => points), [[4, 0, 1, 2, 3]]);
    same(placeOf(places, found[0], 0, 1), placeOf(places, found[0], 1, 5));
  });

  test("a strict crossing next to an endpoint keeps a nonzero load on both ends", (): void => {
    const small: number = Number.EPSILON / 16;
    const lost: number[][] = [];
    for (const scale of [1, 1e-120, 1e120]) {
      for (const z of [1, -1]) {
        const places = Float64Array.of(
          0, 0, 0, 1, 0, 0, 0, 1, 0,
          0.25, 0.25, z, 0.25, 0.25, -small * z, 0.5, 0.25, z,
        );
        const pierced = listPierced(given(false), crosses, places.map((v) => scale * v));
        const hit = pierced.find(({ points }) => points[0] === 3 && points[1] === 4);
        const exact: boolean = hit !== undefined && Math.abs(hit.shares[0]! / small - 1) <= 1e-12;
        if (!hit || !exact) {
          lost.push([scale, z, hit?.shares[0] ?? -1]);
          continue;
        }
        assert.ok(hit.shares[1]! > 0);
        same(placeOf(places, hit, 0, 2), placeOf(places, hit, 2, 5));
      }
    }
    assert.deepEqual(lost, []);
  });

  test("reuses one refittable box tree across repeated steps of a span and rebuilds after a topology change (W44)", (): void => {
    const base = given(false);
    const cache: IPiercedCache = {
      facets: null,
      edges: null,
      crosses: null,
      sideVerts: new Uint32Array(0),
      lineVerts: new Uint32Array(0),
      around: new Float64Array(0),
      along: new Float64Array(0),
      tree: null,
    };
    const places: Float64Array = Float64Array.of(-1, 0, -1, 1, 0, -1, 0, 0, 2, 0, -0.5, 0, 0.1, 0.5, 0, -0.1, 0.5, 0);
    const first = listPierced(base, crosses, places, cache);
    assert.equal(first.length, 2);
    const firstTree = cache.tree;
    assert.ok(firstTree !== null);
    for (let step: number = 1; step < 8; ++step) {
      const shifted: Float64Array = places.map((v, i) => (i % 3 === 0 ? v + step * 0.01 : v));
      const res = listPierced(base, crosses, shifted, cache);
      assert.equal(res.length, 2);
      assert.equal(cache.tree, firstTree, "same topology must refit existing box tree");
    }
    // Positive control: a new topology (after a tear) builds a fresh box tree.
    const torn = given(false);
    const afterTear = listPierced(torn, crosses, places, cache);
    assert.equal(afterTear.length, 2);
    assert.notEqual(cache.tree, firstTree, "changed facets/edges must rebuild box tree");

    // Same for listSunken volume trees.
    const volBase = given(true);
    const sunkenCache: ISunkenCache = { trees: new Map(), spots: new Float64Array(0) };
    const volPlaces: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.1, 0.2, 0.3, 2, 2, 2, 3, 2, 2);
    assert.equal(listSunken(volBase, crosses, volPlaces, sunkenCache).length, 1);
    const volTree = sunkenCache.trees.get(0)?.tree;
    assert.ok(volTree !== null && volTree !== undefined);
    assert.equal(listSunken(volBase, crosses, volPlaces, sunkenCache).length, 1);
    assert.equal(sunkenCache.trees.get(0)?.tree, volTree);
    const volTorn = given(true);
    assert.equal(listSunken(volTorn, crosses, volPlaces, sunkenCache).length, 1);
    assert.notEqual(sunkenCache.trees.get(0)?.tree, volTree);
  });
});
