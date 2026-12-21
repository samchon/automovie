import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieConstraintError, IAutoMovieInspectionRequest, IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { createTestProduction } from "../test/engine/createTestProduction";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";
import { placeDrawPlacementSecond } from "./placeDrawPlacementSecond";

function placement(journal: string[], reuses: boolean): IDrawPlacement {
  const subject: IAutoMovieRenderDrawScene = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    durationSeconds: 2,
    fps: 24,
    width: 320,
    height: 180,
    seek: async (seconds: number): Promise<void> => {
      journal.push(`seek ${seconds}`);
    },
    dispose: (): void => {},
  };
  return createDrawPlacement("hero", subject, { localClippingEnabled: false }, reuses);
}

const plain: IAutoMovieInspectionRequest = parseInspectionRequest((): undefined => undefined);

test("one planned placement serves repeated guide passes until the edit changes", async () => {
  let plans = 0;
  const journal: string[] = [];
  function edit(start: number) {
    return new Proxy(createTestProduction([
      { shot: "street", start, duration: 1, dissolve: 0.5 },
      { shot: "door", duration: 1 },
    ]), {
      get(target, key) {
        if (key === "plan") ++plans;
        return Reflect.get(target, key);
      },
    });
  }
  const at = createDrawPlacement("hero", {
    ...placement(journal, false).scene, production: edit(0),
    seekShot: async (shot, local) => { journal.push(`${shot} ${local}`); },
  }, { localClippingEnabled: false }, true);
  for (const start of [0, 1]) {
    if (start) at.scene.production = edit(start);
    for (let pass = 0; pass < 4; ++pass)
      await placeDrawPlacementSecond(at, plain, 1.125, undefined);
  }
  assert.deepEqual(journal, ["street 1.125", "street 2.125"]);
  assert.equal(plans, 2);
});

test("binds each mark selection once and routes every sample to its own reporter", async (): Promise<void> => {
  const bound: boolean[] = [];
  const read: number[] = [];
  const reports: number[] = [];
  const subject: IAutoMovieRenderDrawScene = {
    ...placement([], false).scene,
    prepareMarks(
      asks: (kind: string) => boolean,
      report?: (findings: readonly IAutoMovieConstraintError[]) => void,
    ): NonNullable<IAutoMovieRenderDrawScene["marks"]> {
      bound.push(asks("contact"));
      return (t: number): IAutoMovieMark[] => {
        read.push(t);
        report?.([]);
        return [];
      };
    },
  };
  const at: IDrawPlacement = createDrawPlacement("hero", subject, { localClippingEnabled: false }, true);
  for (const [pass, t] of [1, 1, 0.5, 0.5].entries()) {
    const marks: string[] = [pass === 3 ? "joint" : "contact"];
    await placeDrawPlacementSecond(
      at, { ...plain, marks }, t, undefined, undefined, undefined,
      (): void => { reports.push(pass); },
    );
  }
  assert.deepEqual(read, [1, 1, 0.5, 0.5]);
  assert.deepEqual(reports, [0, 1, 2, 3]);
  assert.deepEqual(bound, [true, false]);
});

test("a reusing placement keeps a standing second for the next pass and still observes it", async (): Promise<void> => {
  const journal: string[] = [];
  const at: IDrawPlacement = placement(journal, true);
  const observed: number[] = [];
  for (let pass: number = 0; pass < 3; ++pass)
    await placeDrawPlacementSecond(at, plain, 1, undefined, (): void => {
      observed.push(pass);
    });
  assert.deepEqual(journal, ["seek 1"]);
  assert.deepEqual(observed, [0, 1, 2]);
});

test("any other placement, another second or a non-reusing placement seeks again", async (): Promise<void> => {
  const journal: string[] = [];
  const at: IDrawPlacement = placement(journal, true);
  await placeDrawPlacementSecond(at, plain, 1, undefined);
  await at.scene.seek(0.5);
  await placeDrawPlacementSecond(at, plain, 1, undefined);
  await placeDrawPlacementSecond(at, plain, 1.5, undefined);
  assert.deepEqual(journal, ["seek 1", "seek 0.5", "seek 1", "seek 1.5"]);

  const plainJournal: string[] = [];
  const stock: IDrawPlacement = placement(plainJournal, false);
  await placeDrawPlacementSecond(stock, plain, 1, undefined);
  await placeDrawPlacementSecond(stock, plain, 1, undefined);
  assert.deepEqual(plainJournal, ["seek 1", "seek 1"]);
});

test("reuses one seek across all guide passes, separates signed zero, invalidates on clearMouths and recovers after seek refusal", async (): Promise<void> => {
  const journal: string[] = [];
  const at: IDrawPlacement = placement(journal, true);
  // All eight guide passes at one second perform exactly 1 seek (#4766 work-count guard).
  const passes = ["beauty", "depth", "normal", "outline", "mask", "pose", "albedo", "graphics"] as const;
  let observedCalls: number = 0;
  for (const shade of passes)
    await placeDrawPlacementSecond(
      at,
      { ...plain, shade },
      0,
      undefined,
      (): void => {
        ++observedCalls;
      },
    );
  assert.deepEqual(journal, ["seek 0"]);
  assert.equal(observedCalls, passes.length);

  // Signed -0 is distinct from +0 so bit-exact timing is preserved.
  await placeDrawPlacementSecond(at, plain, -0, undefined);
  assert.equal(journal.length, 2);

  // Calling clearMouths invalidates the standing placement for the next pass.
  await placeDrawPlacementSecond(at, plain, 1.25, undefined, (_placed, clearMouths): void => {
    clearMouths();
  });
  await placeDrawPlacementSecond(at, plain, 1.25, undefined);
  assert.deepEqual(journal.slice(2), ["seek 1.25", "seek 1.25"]);

  // A failed seek leaves settled unset so a subsequent retry seeks cleanly.
  let shouldFail: boolean = true;
  const retryJournal: string[] = [];
  const flaky: IDrawPlacement = createDrawPlacement(
    "flaky",
    {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 2,
      fps: 24,
      width: 320,
      height: 180,
      seek: async (seconds: number): Promise<void> => {
        retryJournal.push(`seek ${seconds}`);
        if (shouldFail) throw new Error("interrupted seek");
      },
      dispose: (): void => {},
    },
    { localClippingEnabled: false },
    true,
  );
  await assert.rejects(
    (): Promise<unknown> => placeDrawPlacementSecond(flaky, plain, 0.5, undefined),
    /interrupted seek/u,
  );
  assert.equal(flaky.settled, null);
  shouldFail = false;
  await placeDrawPlacementSecond(flaky, plain, 0.5, undefined);
  await placeDrawPlacementSecond(flaky, plain, 0.5, undefined);
  assert.deepEqual(retryJournal, ["seek 0.5", "seek 0.5"]);
});
