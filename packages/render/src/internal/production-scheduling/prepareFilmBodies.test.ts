import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidFeature,
  IAutoMovieProductionReader,
  IAutoMovieSequenceGap,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildSceneShotEffects } from "../shot-effects/buildSceneShotEffects";
import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import type { IFilmBodies } from "./IFilmBodies";
import { prepareFilmBodies } from "./prepareFilmBodies";

/** A model that keeps the last x of its root, or null while it is hidden. */
function model(lists: Partial<IAutoMovieRenderFilmProduction.IStagedBody> = {}): IAutoMovieRenderFilmProduction.IStagedBody & { readonly at: () => number | null } {
  let x: number | null = null;
  return { ...lists, at: () => x, write: (sample): void => void (x = sample.type === "present" ? sample.frames[0]! : null) };
}

function codes(bodies: IFilmBodies): readonly (readonly [string, string])[] {
  return bodies.diagnostics().findings.map(({ code, paths }) => [paths[0]!, code] as const);
}

const GAP: IAutoMovieSequenceGap = {
  type: "gap", id: "black", frames: 4, filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
};

function edit(): IAutoMovieProductionReader {
  return createTestProduction([{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }, GAP], 4);
}

describe("prepareFilmBodies", (): void => {
  test("writes the bodies of the play that is shown and hides those of the play before", (): void => {
    const cart = model();
    const horse = model();
    const asked: string[] = [];
    const bodies: IFilmBodies = prepareFilmBodies(
      stageTestProduction(edit(), { "play-0": { bodies: ["cart"] }, "play-1": { bodies: ["cart", "horse"] } }),
      (entryId): Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> => {
        asked.push(entryId);
        return entryId === "play-0" ? { cart } : { cart, horse };
      })!;
    const seen = (seconds: number): readonly (number | null)[] => {
      bodies.place(seconds);
      return [cart.at(), horse.at()];
    };
    assert.deepEqual(seen(0.25), [0.25, null]);
    assert.deepEqual(seen(1.5), [0.5, 0.5]);
    // The gap shows neither play.
    assert.deepEqual(seen(2.5), [null, null]);
    assert.deepEqual(seen(0.5), [0.5, null]);
    assert.deepEqual(asked, ["play-0", "play-1"]);
    assert.deepEqual(codes(bodies), []);
    // A placed shot names its own play.
    bodies.place(1.25, { shot: "b", time: 0.25 });
    assert.equal(horse.at(), 0.25);
  });

  test("names a present body without a model and what a model does not show", (): void => {
    const bodies: IFilmBodies = prepareFilmBodies(
      stageTestProduction(edit(), {
        "play-0": { bodies: ["cart", "horse", "dog"], gone: ["dog"] }, "play-1": { bodies: ["flag"] },
      }),
      (entryId): Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> => entryId === "play-1" ? {} : {
        cart: model({ bare: ["axle"], silent: ["horn", "lamp"] }), crow: model(),
      })!;
    bodies.place(0.5);
    assert.deepEqual(codes(bodies), [
      ["cart", "links-undrawn"], ["cart", "channels-undrawn"], ["horse", "body-undrawn"], ["crow", "body-unknown"],
    ]);
    const { findings, coverage } = bodies.diagnostics();
    assert.match(findings[1]!.message, /horn, lamp/u);
    // The picture is given with what it lacks.
    assert.ok(findings.every(({ blocks }) => blocks === false));
    assert.deepEqual(coverage.map(({ key }) => key), findings.map(({ key }) => key));
    bodies.place(1.5);
    assert.deepEqual(codes(bodies), [["flag", "body-undrawn"]]);
    bodies.place(2.5);
    assert.deepEqual(codes(bodies), []);
  });

  test("names every body of a film that supplies no model, and has nothing to do without a staging", (): void => {
    const bodies: IFilmBodies = prepareFilmBodies(stageTestProduction(edit(), { "play-0": { bodies: ["cart"] } }))!;
    bodies.place(0);
    assert.deepEqual(codes(bodies), [["cart", "body-undrawn"]]);
    assert.equal(prepareFilmBodies(createTestProduction([GAP], 4), () => ({})), undefined);
  });

  test("writes absent to models when same-entry layerStaged returns null and restores on next good read", (): void => {
    const cart = model();
    const base = stageTestProduction(edit(), { "play-0": { bodies: ["cart"] } });
    let failRead: boolean = false;
    const reader: IAutoMovieProductionReader = new Proxy(base, {
      get(target, prop, receiver): unknown {
        if (prop === "layerStaged") {
          return (entryId: string, seconds: number) =>
            failRead
              ? {
                  success: false as const,
                  value: null,
                  errors: [
                    {
                      producer: "film.staged",
                      domain: "compiler" as const,
                      kind: "stale" as const,
                      severity: "error" as const,
                      path: "staging",
                      segments: ["staging"],
                      sources: [],
                      value: seconds,
                      expected: "Staged sample",
                      reason: "Staged sample unavailable at this instant.",
                      fix: "Re-evaluate staging.",
                    },
                  ],
                }
              : target.layerStaged(entryId, seconds);
        }
        const value: unknown = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const bodies: IFilmBodies = prepareFilmBodies(reader, () => ({ cart }))!;
    bodies.place(0.25);
    assert.equal(cart.at(), 0.25);
    // Same entry ("play-0") fails layerStaged -> model must clear to absent (null), not keep 0.25.
    failRead = true;
    bodies.place(0.5);
    assert.equal(cart.at(), null);
    assert.ok(bodies.diagnostics().findings.length >= 1);
    // Next good read on the same entry restores the current pose cleanly.
    failRead = false;
    bodies.place(0.75);
    assert.equal(cart.at(), 0.75);
    assert.deepEqual(codes(bodies), []);
  });
});

test("a mount reads one layout and respects the named play of a repeated shot", () => {
  const reader = stageTestProduction(createTestProduction([
    { shot: "same", duration: 1 }, { shot: "same", duration: 1, start: 1 },
  ]), { "play-0": { bodies: ["cart"] }, "play-1": { bodies: ["cart"] } });
  const layout = reader.layout;
  let reads: number = 0;
  Object.defineProperty(reader, "layout", { get() { ++reads; return layout; } });
  for (const mount of [1, 2]) {
    const asked: string[] = [];
    const bodies = prepareFilmBodies(reader, (id) => {
      asked.push(id);
      return { cart: model() };
    })!;
    bodies.place(1, { shot: "same", time: 1, entryId: "play-1" });
    bodies.place(1, { shot: "same", time: 1 });
    bodies.place(1);
    assert.deepEqual(asked, ["play-1", "play-0"]);
    assert.equal(reads, mount);
  }
});

test("Reuse unchanged bare link silent channel and held fluid diagnostic text", (): void => {
  // 1. prepareFilmBodies: 8 and 16 repeated present samples with constant bare/silent lists
  //    construct diagnostic text once, still call model.write every sample, and invalidate on
  //    reordered names, disappearance, recovery, and keep earlier saved packets immutable.
  for (const samples of [8, 16]) {
    let bareJoins: number = 0;
    let silentJoins: number = 0;
    let writeCalls: number = 0;
    function trackedNames(items: string[], onJoin: () => void): string[] {
      const arr: string[] = [...items];
      arr.join = (separator?: string): string => {
        onJoin();
        return Array.prototype.join.call(arr, separator);
      };
      return arr;
    }
    const bareList: string[] = trackedNames(["axle", "wheel"], () => { ++bareJoins; });
    const silentList: string[] = trackedNames(["horn", "lamp"], () => { ++silentJoins; });
    const cart: IAutoMovieRenderFilmProduction.IStagedBody = {
      bare: bareList,
      silent: silentList,
      write: (): void => { ++writeCalls; },
    };
    const bodies: IFilmBodies = prepareFilmBodies(
      stageTestProduction(edit(), { "play-0": { bodies: ["cart"] } }),
      () => ({ cart }),
    )!;
    for (let i: number = 0; i < samples; ++i)
      bodies.place((i % 4) * 0.25);
    assert.equal(writeCalls, samples);
    assert.equal(bareJoins, 1);
    assert.equal(silentJoins, 1);
    // Control: uncached rebuild would join `samples` times (8/16).
    assert.ok(samples > bareJoins && samples > silentJoins);

    // Save earlier packet before mutating/reordering and verify immutability.
    const saved = bodies.diagnostics();
    const savedMessages = saved.findings.map((f) => f.message);

    // Reordered names rebuild text once.
    bareList.reverse();
    bodies.place(0.25);
    assert.equal(bareJoins, 2);
    assert.equal(silentJoins, 1);
    assert.match(bodies.diagnostics().findings[0]!.message, /wheel, axle/u);
    assert.deepEqual(saved.findings.map((f) => f.message), savedMessages);

    // Recovery to empty lists drops findings; gap disappearance drops findings.
    bareList.length = 0;
    silentList.length = 0;
    bodies.place(0.5);
    assert.deepEqual(bodies.diagnostics().findings, []);
    bodies.place(2.5);
    assert.deepEqual(bodies.diagnostics().findings, []);
  }

  // 2. buildSceneShotEffects: 8 and 16 held-fluid samples with identical warning cause
  //    write the fault once, rebuild on changed reason with same code, and clear on recovery.
  const domain: IAutoMovieFluidDomain = {
    version: 1,
    id: "dam",
    units: "meter",
    grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: { fixedStepDuration: 0.1, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 20 },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: [0, 0],
    depth: [1, 0],
    solid: [false, false],
    sources: [],
    drains: [],
    emitters: [],
  };
  const feature: IAutoMovieFluidFeature = {
    id: "tinted",
    environment: "house",
    space: "court",
    domain: "dam",
    mode: "simulated",
    boundaries: [],
    material: null,
  };
  for (const samples of [8, 16]) {
    const scene: THREE.Scene = new THREE.Scene();
    const effects = buildSceneShotEffects(scene, {
      pond: { fluidDomains: [domain], fluidFeatures: [feature] },
    });
    try {
      const fluid = scene.getObjectByName("fluid:dam") as THREE.Mesh;
      let faultWrites: number = 0;
      let currentFaults: unknown = fluid.userData.automovieDrawFaults;
      Object.defineProperty(fluid.userData, "automovieDrawFaults", {
        configurable: true,
        enumerable: true,
        get: (): unknown => currentFaults,
        set: (value: unknown): void => {
          ++faultWrites;
          currentFaults = value;
        },
      });
      const camera = new THREE.PerspectiveCamera();
      // Times past second 2 produce identical held-fluid warnings across all `samples` updates.
      for (let i: number = 0; i < samples; ++i)
        effects.update(camera, [{ shot: "pond", time: 3 + i * 0.5 }]);
      assert.deepEqual(readDrawFaults(fluid).map(({ code }) => code), ["fluid-held"]);
      assert.equal(faultWrites, 1);
      assert.ok(samples > faultWrites);
      // Recovery to an in-range second clears the fault.
      effects.update(camera, [{ shot: "pond", time: 1 }]);
      assert.deepEqual(readDrawFaults(fluid), []);
    } finally {
      effects.dispose();
    }
  }
});
