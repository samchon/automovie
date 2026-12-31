import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFluidDomain, IAutoMovieFluidFeature, IAutoMovieFontSource } from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "@automovie/physics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { loadBrowserFonts } from "../font-decoding/loadBrowserFonts";
import { mistEffect } from "../test/mistEffect";
import { readWindBlades } from "../wind-bend/readWindBlades";
import { buildSceneShotEffects } from "./buildSceneShotEffects";

/** A walled pool of two cells. */
const DOMAIN: IAutoMovieFluidDomain = {
  version: 1, id: "dam", units: "meter",
  grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 20 },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0], depth: [1, 0], solid: [false, false], sources: [], drains: [], emitters: [],
};

function pool(id: string, domain: string, material: string | null): IAutoMovieFluidFeature {
  return { id, environment: "house", space: "court", domain, mode: "simulated", boundaries: [], material };
}

describe("buildSceneShotEffects", (): void => {
  test("a partial sample keeps its instances and reports the range only during that placement", (): void => {
    const scene = new THREE.Scene();
    const effect = mistEffect();
    effect.recipe.emission = { burst: 1, rate: 1e18, duration: 1 };
    const mounted = buildSceneShotEffects(scene, { yard: { effects: [effect] } });
    try {
      const mesh = scene.getObjectByName("shot-effects")!.children[0]!;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const camera = new THREE.PerspectiveCamera();
      for (const time of [1, 0, 1, null] as const) {
        mounted.update(camera, time === null ? [] : [{ shot: "yard", time }]);
        assert.equal(mesh.visible, time !== null);
        if (time !== null) assert.equal(mesh.count, time === 1 ? 3 : 1);
        assert.deepEqual(readDrawFaults(mesh).map(({ code }) => code), time === 1 ? ["effect-sample"] : []);
      }
    } finally {
      mounted.dispose();
    }
  });

  test("leaves out fluid without its domain, and draws the rest in the default material where its own is missing", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const effects: ReturnType<typeof buildSceneShotEffects> = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [DOMAIN], fluidFeatures: [pool("dry", "nowhere", null), pool("tinted", "dam", "glass")] },
    });
    try {
      const group: THREE.Object3D = scene.getObjectByName("shot-effects")!;
      assert.deepEqual(readDrawFaults(group).map(({ code, about }) => [code, about]), [["fluid-undrawn", "pond/dry"]]);
      const fluid: THREE.Mesh = group.getObjectByName("fluid:dam") as THREE.Mesh;
      const drops: THREE.Mesh = group.getObjectByName("fluid-drops") as THREE.Mesh;
      assert.deepEqual(readDrawFaults(fluid.material as THREE.Material).map(({ code }) => code), ["material-missing"]);
      assert.equal(drops.material, fluid.material);
      effects.update(new THREE.PerspectiveCamera(), [{ shot: "pond", time: 0.5 }]);
      assert.equal(fluid.visible, true);
    } finally {
      effects.dispose();
    }
  });

  test("draws fluid behind its last step as it stands there, and tells it until an earlier second is drawn", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const effects: ReturnType<typeof buildSceneShotEffects> = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [DOMAIN], fluidFeatures: [pool("tinted", "dam", null)] },
    });
    try {
      const fluid: THREE.Mesh = scene.getObjectByName("fluid:dam") as THREE.Mesh;
      // Twenty steps of a tenth of a second end at second 2.
      const drawn = [2, 9, 1].map((time) => {
        effects.update(new THREE.PerspectiveCamera(), [{ shot: "pond", time }]);
        assert.equal(fluid.visible, true);
        return { told: readDrawFaults(fluid).map(({ code }) => code), places: [...fluid.geometry.getAttribute("position").array] };
      });
      assert.deepEqual(drawn.map(({ told }) => told), [[], ["fluid-held"], []]);
      assert.deepEqual(drawn[1].places, drawn[0].places);
    } finally {
      effects.dispose();
    }
  });

  test.each(["x", "z"])("a standing wave restores the solved surface after shuffled seeks along %s", (axis) => {
    const n = 16;
    const columns = axis === "x" ? n : 1;
    const rows = axis === "z" ? n : 1;
    // L = H = g = 1 gives T = 2 s. Place the origin at the mean
    // waterline so narrowing to binary32 preserves the small oscillation.
    const domain: IAutoMovieFluidDomain = {
      ...DOMAIN,
      grid: { columns, rows, cellX: 1 / n, cellZ: 1 / n, origin: { x: 0, y: -1, z: 0 } },
      solver: { ...DOMAIN.solver, gravity: 1, fixedStepDuration: 1 / (2 * n), maxSteps: 4 * n, referenceDepth: 1.5 },
      bed: Array<number>(n).fill(0), solid: Array<boolean>(n).fill(false),
      depth: Array.from({ length: n }, (_, i) => 1 + AutoMovieGeometryMath.cos(Math.PI * (i + 0.5) / n) / 67108864),
    };
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const effects = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [domain], fluidFeatures: [pool("wave", domain.id, null)] },
    });
    try {
      const fluid = scene.getObjectByName("fluid:dam") as THREE.Mesh;
      for (const time of [2, 0.5, 1, 0, 2.5, 1, 0.5, 2]) {
        effects.update(camera, [{ shot: "pond", time }]);
        const step = Math.min(4 * n, time * 2 * n);
        assert.equal(fluid.visible, true);
        assert.equal(fluid.userData.step, step);
        assert.deepEqual(readDrawFaults(fluid).map(({ code }) => code), time > 2 ? ["fluid-held"] : []);
        const { depth } = AutoMoviePhysicsFluid.simulate(domain, step);
        const positions = fluid.geometry.getAttribute("position");
        assert.equal(positions.count, (columns + 1) * (rows + 1));
        for (let i = 0; i < positions.count; ++i) {
          const k = axis === "x" ? i % (columns + 1) : Math.floor(i / (columns + 1));
          const height = k === 0 ? depth[0]! : k === n ? depth[n - 1]! : (depth[k - 1]! + depth[k]!) / 2;
          assert.equal(positions.getY(i), Math.fround(height - 1));
        }
      }
    } finally {
      effects.dispose();
    }
  });

  test("Skip already inactive shot resets and repeated font and blade reads", async (): Promise<void> => {
    // 1. Already inactive shots skip repeated visibility writes and fault clears at N=8 and 2N=16.
    for (const updates of [8, 16]) {
      const scene: THREE.Scene = new THREE.Scene();
      const mounted = buildSceneShotEffects(scene, {
        idle: { effects: [mistEffect()], fluidDomains: [DOMAIN], fluidFeatures: [pool("p", "dam", null)] },
        live: { effects: [mistEffect()] },
      });
      try {
        const group = scene.getObjectByName("shot-effects")!;
        const idleEffect = group.children[0]!;
        let visibleWrites: number = 0;
        let curVisible: boolean = idleEffect.visible;
        Object.defineProperty(idleEffect, "visible", {
          configurable: true,
          get: (): boolean => curVisible,
          set: (v: boolean): void => {
            ++visibleWrites;
            curVisible = v;
          },
        });
        const camera = new THREE.PerspectiveCamera();
        // Repeated updates while `idle` stays inactive perform 0 resets.
        for (let i: number = 0; i < updates; ++i)
          mounted.update(camera, [{ shot: "live", time: i * 0.1 }]);
        assert.equal(visibleWrites, 0);
        // Activate `idle` once, then deactivate across `updates` frames: 1 hide write, not `updates`.
        mounted.update(camera, [{ shot: "idle", time: 0.2 }, { shot: "live", time: 0.2 }]);
        assert.equal(curVisible, true);
        visibleWrites = 0;
        for (let i: number = 0; i < updates; ++i)
          mounted.update(camera, [{ shot: "live", time: 0.3 + i * 0.05 }]);
        assert.equal(curVisible, false);
        assert.equal(visibleWrites, 1);
      } finally {
        mounted.dispose();
      }
    }

    // 2. loadBrowserFonts indexes failed font sources once (O(N) vs quadratic O(N^2) control)
    //    and preserves first matching index and request order.
    for (const count of [8, 16]) {
      let sourceIdReads: number = 0;
      const sources: IAutoMovieFontSource[] = Array.from({ length: count }, (_, i: number) => {
        const id: string = `font-${i}`;
        return {
          kind: "asset" as const,
          get id(): string {
            ++sourceIdReads;
            return id;
          },
          asset: `${id}.ttf`,
        };
      });
      const ids = new Set<string>(Array.from({ length: count }, (_, i: number) => `font-${i}`));
      const files = new Map<string, Uint8Array>(
        Array.from({ length: count }, (_, i: number) => [`font-${i}`, new Uint8Array([i + 1, 2, 3, 4])]),
      );
      // All-success path reads zero source entries.
      const ok = await loadBrowserFonts({
        ids,
        files,
        sources,
        owned: [],
        load: async () => ({ dispose: () => {} }),
      });
      assert.equal(ok.errors.length, 0);
      assert.equal(sourceIdReads, 0);

      // All-fail path indexes sources once (N reads, not N*(N+1)/2) and preserves request order.
      const failed = await loadBrowserFonts({
        ids,
        files,
        sources,
        owned: [],
        load: async (family: string) => {
          throw new Error(`bad ${family}`);
        },
      });
      assert.equal(failed.errors.length, count);
      assert.equal(sourceIdReads, count);
      assert.deepEqual(
        failed.errors.map((e) => e.path),
        Array.from({ length: count }, (_, i: number) => `$input.shot.fonts[${i}]`),
      );
      // Control: naive findIndex per failure performs N*(N+1)/2 reads.
      assert.ok((count * (count + 1)) / 2 > sourceIdReads);
    }

    // 3. readWindBlades reads uv.getY once per vertex (N reads vs 4N in old multi-pass code).
    for (const segments of [8, 16]) {
      const vertexCount: number = (segments + 1) * 2;
      const pos: number[] = [];
      const uvs: number[] = [];
      const idx: number[] = [];
      for (let s: number = 0; s <= segments; ++s) {
        const v: number = s / segments;
        pos.push(-0.02, v, 0, 0.02, v, 0);
        uvs.push(0, v, 1, v);
        if (s < segments) {
          const a: number = 2 * s;
          idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
      }
      const geo: THREE.BufferGeometry = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      const uvAttr = new THREE.Float32BufferAttribute(uvs, 2);
      let uvYReads: number = 0;
      const origGetY = uvAttr.getY.bind(uvAttr);
      uvAttr.getY = (index: number): number => {
        ++uvYReads;
        return origGetY(index);
      };
      geo.setAttribute("uv", uvAttr);
      geo.setIndex(idx);
      try {
        const result = readWindBlades(geo);
        assert.ok(typeof result !== "string");
        assert.equal(uvYReads, vertexCount);
        // Old implementation read uv.getY 4 times per vertex (2 in min/max + 2 in at(low)/at(high)).
        assert.ok(4 * vertexCount > uvYReads);
        assert.deepEqual([...result.base.slice(0, 3)], [0, 0, 0]);
        assert.deepEqual([...result.tip.slice(0, 3)], [0, 1, 0]);
      } finally {
        geo.dispose();
      }
    }
  });
});
