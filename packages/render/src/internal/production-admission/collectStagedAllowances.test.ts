import type { IAutoMovieProductionReader, IAutoMovieStagingCompilation, IAutoMovieStagingReportPair } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { prepareFilmBodies } from "../production-scheduling/prepareFilmBodies";
import { collectStagedAllowances } from "./collectStagedAllowances";
import { listStagedContacts } from "./listStagedContacts";

function pair(a: string, b: string, depth: number, change: object = {}): IAutoMovieStagingReportPair {
  return {
    a, b, meeting: { path: ["hold"], passes: [] }, least: { value: -depth, unit: "m" },
    answer: { interval: { start: 1, end: 3 }, part: null, worst: 1, outcome: { type: "met", remains: { value: 0, unit: "m" }, by: "proof" } },
    ...change,
  };
}

/** A compilation of bodies whose links state how far they are drawn outside of their solids. */
function compile(
  pairs: readonly IAutoMovieStagingReportPair[],
  drawn: Readonly<Record<string, readonly (number | undefined)[]>> = {},
): IAutoMovieStagingCompilation {
  const bodies = Object.entries(drawn).map(([id, links]) =>
    ({ id, rig: { rig: { links: [{ solids: [] }, ...links.map((value) => ({ solids: [{}], drawn: value }))] } } }));
  return { motion: { bodies }, report: { pairs } } as unknown as IAutoMovieStagingCompilation;
}

describe("contacts of staged bodies", (): void => {
  for (const count of [16, 32])
    test(`reads the two drawn margins once for ${count} contact windows`, (): void => {
      const compilation = compile(
        Array.from({ length: count }, () => pair("box", "crane", 0)),
        { box: [0.001], crane: [0.002] },
      );
      let reads: number = 0;
      const bodies = compilation.motion.bodies.map((body) => ({
        ...body,
        get rig() { ++reads; return body.rig; },
      }));
      const contacts = listStagedContacts(
        { motion: { ...compilation.motion, bodies }, report: compilation.report },
        (interval) => ({ ...interval, source: interval, endInclusive: false }),
      );
      assert.deepEqual(contacts.map(({ drawn }) => drawn), Array(count).fill(0.003));
      assert.ok(reads <= bodies.length, `${reads} rig reads`);
    });

  for (const count of [16, 32])
    test(`skips ${count} expired mesh contacts at a placed frame`, (): void => {
      const root = new THREE.Scene();
      let expired: number = 0;
      const prior = Array.from({ length: count }, (_, i) => `prior-${i}`);
      const names = ["crane", "box", ...prior];
      const models = Object.fromEntries(names.map((name) => {
        const mesh = new THREE.Mesh();
        mesh.name = name;
        root.add(mesh);
        return [name, {
          write: (): void => {},
          get object(): THREE.Mesh {
            if (name.startsWith("prior-")) ++expired;
            return mesh;
          },
        }];
      }));
      const pairs: IAutoMovieStagingReportPair[] = [
        pair("crane", "box", 0.02, {
          answer: { ...pair("crane", "box", 0).answer, interval: { start: 3, end: 4 } },
        }),
        ...prior.map((id) => pair("crane", id, 0.005)),
        pair("crane", "box", 0.01, {
          answer: { ...pair("crane", "box", 0).answer, interval: { start: 2, end: 4 } },
        }),
      ];
      const production = stageTestProduction(
        createTestProduction([{ shot: "yard", duration: 4 }]),
        { "play-0": {
          bodies: names, report: { pairs },
          motion: { bodies: compile(pairs, Object.fromEntries(names.map((name) => [name, []]))).motion.bodies },
        } },
      );
      const bodies = prepareFilmBodies(production, () => models)!;
      bodies.place(3);
      const at: (root: THREE.Object3D, local: number, offset: number) =>
        ReturnType<typeof bodies.allowances> = bodies.allowances;
      const frame = at(root, 8, 5);
      assert.equal(expired, 0, `${expired} expired mesh resolutions`);
      assert.deepEqual(frame.map((row) => row.maxPenetration), [0.02, 0.01]);
      assert.deepEqual(at(root, 9, 5), frame);
      assert.deepEqual(at(root, 9.5, 5), []);
      assert.equal(at(root, 7.5, 5).length, count + 1);
      assert.equal(bodies.allowances(root).length, count + 2);
      models.box!.object.visible = false;
      assert.deepEqual(at(root, 8, 5), []);
    });

  test("takes the difference of the drawn surfaces from the rigs, and excuses nothing where they do not state it", (): void => {
    const drawnOf = (drawn: Parameters<typeof compile>[1]): number =>
      listStagedContacts(compile([pair("crane", "crate", 0)], drawn), (interval) => ({ ...interval, source: interval, endInclusive: false }))[0]!.drawn;
    // A link without solids meets nothing, so it need not state anything.
    assert.equal(drawnOf({ crane: [0.001, 0.004], crate: [0.002] }), 0.006);
    assert.equal(drawnOf({ crane: [0.001, undefined], crate: [0.002] }), 0.003);
    assert.equal(drawnOf({ crane: [0.2], crate: [0.002] }), 0.202);
    assert.equal(drawnOf({ crane: [0.001] }), 0.001);
    assert.equal(drawnOf({}), 0);
  });

  test("uses up a kept distance before the drawn surfaces may touch", (): void => {
    const root: THREE.Scene = new THREE.Scene();
    const bodies: readonly THREE.Mesh[] = ["crane", "crate"].map((name): THREE.Mesh => Object.assign(new THREE.Mesh(), { name }));
    root.add(...bodies);
    const allowed = (distance: number): number => collectStagedAllowances(root,
      listStagedContacts(compile([pair("crane", "crate", -distance)], { crane: [0.004], crate: [0.002] }),
        (interval) => ({ ...interval, source: interval, endInclusive: false })),
      (id): THREE.Object3D | undefined => bodies.find(({ name }): boolean => name === id))[0]!.maxPenetration;
    assert.ok(Math.abs(allowed(0.001) - 0.005) < 1e-12);
    assert.equal(allowed(0.5), 0);
  });

  test("excuses no pair that lies deeper than its statement asks for", (): void => {
    const deeper: IAutoMovieStagingReportPair = pair("crane", "crate", 0.05, {
      answer: { interval: { start: 1, end: 3 }, part: null, worst: 1, outcome: { type: "nearest", remains: { value: 0.04, unit: "m" }, against: [] } },
    });
    assert.deepEqual(listStagedContacts(compile([deeper]), () => assert.fail("no pair is left")), []);
  });

  test("permits the drawn parts of any two bodies to touch while a met statement lets them", (): void => {
    const root: THREE.Scene = new THREE.Scene();
    const bodies: ReadonlyMap<string, THREE.Group> = new Map((["crane", "crate"] as const).map((id, i): [string, THREE.Group] => {
      const group: THREE.Group = new THREE.Group();
      group.name = id;
      for (let part: number = 0; part <= i; ++part) {
        const mesh: THREE.Mesh = new THREE.Mesh();
        mesh.name = `part${part}`;
        group.add(mesh);
      }
      root.add(group);
      return [id, group];
    }));
    // The film shows the staging from its second 2 on, for four seconds.
    const production: IAutoMovieProductionReader = createTestProduction([{ shot: "yard", start: 2, duration: 4 }]);
    const contacts = listStagedContacts(compile([
      pair("crane", "crate", 0.002),
      pair("crate", "crate", 0),
      pair("crane", "crate", 0.5, { meeting: null }),
      pair("crane", "crate", 0.5, { answer: { interval: { start: 1, end: 3 }, part: null, worst: null, outcome: { type: "untested", missing: "solids" } } }),
      pair("crane", "bird", 0),
    ]), (interval) => {
      const seen = production.project("play-0", interval);
      assert.ok(seen.success);
      return seen.value;
    });
    assert.deepEqual(contacts.map(({ a, b }): string => `${a} ${b}`), ["crane crate", "crate crate", "crane bird"]);
    const found = collectStagedAllowances(root, contacts, (id): THREE.Object3D | undefined => bodies.get(id));
    // One part of the crane meets both of the crate, those meet each other, and nothing shows the bird.
    assert.equal(found.length, 3);
    assert.equal(new Set(found.map(({ first, second }): string => `${first} ${second}`)).size, 3);
    assert.deepEqual(found.map(({ maxPenetration }) => maxPenetration),
      [0.002, 0.002, 0]);
    assert.ok(found.every(({ startSeconds, endSeconds }): boolean => startSeconds === 0 && endSeconds === 1));
  });

  test.each([8, 16])("resolves %i self-contact meshes once and emits every distinct pair", (count): void => {
    const root: THREE.Scene = new THREE.Scene();
    const group: THREE.Group = new THREE.Group();
    group.name = "crate";
    for (let i: number = 0; i < count; ++i) {
      const mesh: THREE.Mesh = new THREE.Mesh();
      mesh.name = `part-${i}`;
      group.add(mesh);
    }
    root.add(group);
    const contacts = [
      { a: "crate", b: "crate", depth: 0.01, drawn: 0.002, start: 0, end: 1, endInclusive: true },
    ];
    const flatMapSpy = vi.spyOn(Array.prototype, "flatMap");
    const sliceSpy = vi.spyOn(Array.prototype, "slice");
    let found: ReturnType<typeof collectStagedAllowances>;
    try {
      let resolutions: number = 0;
      found = collectStagedAllowances(root, contacts, (id) => {
        ++resolutions;
        return id === "crate" ? group : undefined;
      });
      assert.ok(resolutions <= 1);
      assert.equal(flatMapSpy.mock.calls.length, 0);
      assert.equal(sliceSpy.mock.calls.length, 0);
    } finally {
      flatMapSpy.mockRestore();
      sliceSpy.mockRestore();
    }
    assert.equal(found.length, count * (count - 1) / 2);
    const pairs = new Set(found.map(({ first, second }) => `${first} ${second}`));
    for (let i: number = 0; i < count; ++i)
      for (let j: number = i + 1; j < count; ++j)
        assert.ok(pairs.has(`crate/part-${i} crate/part-${j}`));
    for (const allowance of found) {
      assert.equal(allowance.maxPenetration, 0.012);
      assert.deepEqual([allowance.startSeconds, allowance.endSeconds, allowance.endInclusive], [0, 1, true]);
    }
  });
});
