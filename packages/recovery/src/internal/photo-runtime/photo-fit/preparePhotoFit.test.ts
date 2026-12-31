import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { it } from "vitest";

import { BODY_FIT_DESCRIPTION } from "./BODY_FIT_DESCRIPTION";
import { PHOTO_FIT_LEVELS } from "./PHOTO_FIT_LEVELS";
import { estimatePhotoFitControls } from "./estimatePhotoFitControls";
import { preparePhotoFit } from "./preparePhotoFit";
import { readPhotoFit } from "./readPhotoFit";
import { preparePhotoPredictor } from "./tensor/preparePhotoPredictor";
import { trainPhotoModel } from "./tensor/trainPhotoModel";

const low: number[] = new Array<number>(28).fill(0.125);
const high: number[] = new Array<number>(28).fill(0.375);

async function published(stage: string) {
  const model = await trainPhotoModel(
    [low, high], [new Array<number>(6).fill(0), new Array<number>(6).fill(1)], BODY_FIT_DESCRIPTION.controls,
  );
  const errors: number[] = new Array<number>(6).fill(0.1);
  return { version: 1, stage, levels: PHOTO_FIT_LEVELS, model, front: errors, paired: errors };
}

it("shares the gzip read, retries a rejected model once and keeps predictions independent", async () => {
  let reads: number = 0;
  const load = preparePhotoFit(async () => {
    const stage: string = ++reads === 1 ? "release" : "preview";
    return new Uint8Array(gzipSync(JSON.stringify(await published(stage)))).buffer;
  }, BODY_FIT_DESCRIPTION);
  assert.equal(reads, 0);
  const first = load();
  assert.equal(first, load());
  await assert.rejects(first, /incompatible/);
  const [a, b] = await Promise.all([load(), load()]);
  assert.equal(a, b);
  const [left, right] = await Promise.all([a.predict([low]), b.predict([high])]);
  assert.ok(left[0] && right[0] && left[0][0]! < 0.5 && right[0][0]! > 0.5);
  assert.equal(await load(), a);
  assert.equal(reads, 2);
});

it("reads the first document only with its description and every other one from itself", async () => {
  const first = await published("preview");
  const fit = readPhotoFit(first, "preview", BODY_FIT_DESCRIPTION);
  assert.throws(() => readPhotoFit(first, "preview"), /incompatible/);
  const second = { version: 2, stage: "preview", ...fit };
  assert.deepEqual(readPhotoFit(second, "preview"), fit);
  for (const broken of [
    { penalty: 0 }, { views: ["front"] }, { views: ["front", "front"] },
    { levels: PHOTO_FIT_LEVELS.slice(1) }, { levels: PHOTO_FIT_LEVELS.slice().reverse() },
    { controls: fit.controls.slice(1) }, { errors: [] },
    { errors: [{ views: ["back"], values: first.front }] },
    { controls: fit.controls.map((row) => ({ ...row, minimum: 1 })) },
  ])
    assert.throws(() => readPhotoFit({ ...second, ...broken }, "preview"), /incompatible/);
});

it("defers predictor preparation for layout and rejected profiles until an admissible row and reuses it", async () => {
  const eagerScans: number[] = [];
  for (const n of [8, 16]) {
    const controls = [{ name: "girth", minimum: 0.5, maximum: 2 }];
    const views: string[] = ["front", "back"];
    const levels: number[] = Array.from(
      { length: n / 2 },
      (_: unknown, i: number): number => (i + 1) / n,
    );
    const model = await trainPhotoModel(
      [new Array<number>(n).fill(0.25), new Array<number>(n).fill(0.75)],
      [[0.5], [1.5]],
      controls,
    );
    const errors = [
      { views: ["front"], values: [0.4] },
      { views: ["front", "back"], values: [0.2] },
    ];
    const doc = {
      version: 2,
      stage: "preview",
      controls,
      views,
      levels,
      penalty: 1,
      model,
      errors,
    };
    const rawFit = readPhotoFit(doc, "preview");

    let meanFlatMaps: number = 0;
    let meanReads: number = 0;
    let interceptMaps: number = 0;
    let errorScans: number = 0;
    let gramReads: number = 0;
    const proxiedMean: number[] = new Proxy(rawFit.model.mean, {
      get(target, key, receiver) {
        if (key === "flatMap") ++meanFlatMaps;
        if (typeof key === "string" && /^\d+$/u.test(key)) ++meanReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const proxiedIntercept: number[] = new Proxy(rawFit.model.intercept, {
      get(target, key, receiver) {
        if (key === "map") ++interceptMaps;
        return Reflect.get(target, key, receiver);
      },
    });
    const proxiedErrors = new Proxy(rawFit.errors, {
      get(target, key, receiver) {
        if (key === "map" || key === "flatMap") ++errorScans;
        return Reflect.get(target, key, receiver);
      },
    });
    const proxiedGram: number[][] = new Proxy(rawFit.model.gram, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++gramReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const watchedFit = {
      ...rawFit,
      model: {
        ...rawFit.model,
        mean: proxiedMean,
        intercept: proxiedIntercept,
        gram: proxiedGram,
      },
      errors: proxiedErrors,
    };

    // Constructing the predictor, empty batch, wrong-length profile, missing-coverage profile
    // and NaN width profile all perform zero projection setup (0 mean flatMaps, 0 intercept maps, 0 gram reads).
    const predict = preparePhotoPredictor(watchedFit);
    assert.deepEqual([meanFlatMaps, meanReads, interceptMaps, errorScans, gramReads], [0, 0, 0, 0, 0]);
    assert.deepEqual(await predict([]), []);
    assert.deepEqual([meanFlatMaps, meanReads, interceptMaps, errorScans, gramReads], [0, 0, 0, 0, 0]);

    // Wrong-length rejection (as estimatePhotoFitControls([]) sends [[]]): zero reads and zero error scans.
    assert.deepEqual(await predict([[]]), [null]);
    assert.deepEqual([meanFlatMaps, meanReads, interceptMaps, errorScans, gramReads], [0, 0, 0, 0, 0]);

    // Missing-coverage rejection (all-null front view eliminates all tested view sets): zero mean/intercept/gram reads.
    const missingFront: (number | null)[] = new Array<number | null>(n).fill(null);
    assert.deepEqual(await predict([missingFront]), [null]);
    assert.deepEqual([meanFlatMaps, meanReads, interceptMaps, gramReads], [0, 0, 0, 0]);

    // NaN width rejection: zero intercept maps, zero gram reads, no error row selected.
    const nanProfile: (number | null)[] = new Array<number | null>(n).fill(0.5);
    nanProfile[0] = Number.NaN;
    let selectedOnNan: boolean = false;
    assert.deepEqual(
      await predict([nanProfile], (): void => {
        selectedOnNan = true;
      }),
      [null],
    );
    assert.equal(selectedOnNan, false);
    assert.deepEqual([meanFlatMaps, interceptMaps, gramReads], [0, 0, 0]);

    // Eager baseline control: upfront preparation scans every error row across model.mean even without predicting.
    const eagerBaseline = (): number => {
      let scans: number = 0;
      const countedMean: number[] = new Proxy(rawFit.model.mean, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++scans;
          return Reflect.get(target, key, receiver);
        },
      });
      for (const row of rawFit.errors)
        countedMean.flatMap((_: number, j: number): number[] =>
          row.views.includes(views[Math.floor(j / levels.length)]!) ? [j] : [],
        );
      return scans;
    };
    const baselineReads: number = eagerBaseline();
    assert.ok(baselineReads > 0);
    eagerScans.push(baselineReads);

    // First admissible prediction prepares projection once (1 intercept map, N mean reads, 0 flatMaps, 1 solve).
    const profile: (number | null)[] = new Array<number | null>(n).fill(0.5);
    let selectedFirst: readonly number[] | undefined;
    const first = await predict([profile], (row): void => {
      selectedFirst = row.values;
    });
    assert.equal(first.length, 1);
    assert.ok(first[0] !== null && Math.abs(first[0][0]! - 1) <= 1e-6);
    assert.deepEqual(selectedFirst, [0.2]);
    assert.equal(meanFlatMaps, 0);
    assert.equal(meanReads, n);
    assert.equal(interceptMaps, 1);
    const gramReadsAfterFirst: number = gramReads;
    assert.ok(gramReadsAfterFirst > 0);
    const scansAfterFirst: number = errorScans;

    // Second admissible prediction reuses prepared bias and cached complete weights (0 extra intercept/gram/error scans).
    let selectedSecond: readonly number[] | undefined;
    const second = await predict([profile], (row): void => {
      selectedSecond = row.values;
    });
    assert.deepEqual(second, first);
    assert.deepEqual(selectedSecond, [0.2]);
    assert.equal(meanFlatMaps, 0);
    assert.equal(interceptMaps, 1);
    assert.equal(gramReads, gramReadsAfterFirst);
    assert.equal(errorScans, scansAfterFirst);

    // Through preparePhotoFit + estimatePhotoFitControls: layout read and [] rejection trigger zero projection setup.
    const bytes: Uint8Array = new Uint8Array(gzipSync(JSON.stringify(doc)));
    const load = preparePhotoFit(async (): Promise<ArrayBuffer> => bytes.slice().buffer);
    const reader = await load();
    let deferredMeanReads: number = 0;
    let deferredInterceptMaps: number = 0;
    let deferredGramReads: number = 0;
    reader.fit.model.mean = new Proxy(reader.fit.model.mean, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++deferredMeanReads;
        return Reflect.get(target, key, receiver);
      },
    });
    reader.fit.model.intercept = new Proxy(reader.fit.model.intercept, {
      get(target, key, receiver) {
        if (key === "map") ++deferredInterceptMaps;
        return Reflect.get(target, key, receiver);
      },
    });
    reader.fit.model.gram = new Proxy(reader.fit.model.gram, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++deferredGramReads;
        return Reflect.get(target, key, receiver);
      },
    });
    // Reading layout fields and calling estimatePhotoFitControls with [] perform zero projection setup.
    assert.deepEqual(
      {
        controls: reader.fit.controls,
        views: reader.fit.views,
        levels: reader.fit.levels,
      },
      { controls, views, levels },
    );
    assert.equal(await estimatePhotoFitControls(reader, []), null);
    assert.deepEqual([deferredMeanReads, deferredInterceptMaps, deferredGramReads], [0, 0, 0]);
    // First admissible estimate triggers one-time preparation and solve.
    const estimatedFirst = await estimatePhotoFitControls(reader, profile);
    assert.ok(estimatedFirst !== null);
    assert.deepEqual(estimatedFirst.controls, first[0]);
    assert.deepEqual(estimatedFirst.errors, [0.2]);
    assert.equal(deferredMeanReads, n);
    assert.equal(deferredInterceptMaps, 1);
    const deferredGramAfterFirst: number = deferredGramReads;
    assert.ok(deferredGramAfterFirst > 0);
    // Second admissible estimate reuses prepared bias and cached projection weights.
    const estimatedSecond = await estimatePhotoFitControls(reader, profile);
    assert.deepEqual(estimatedSecond, estimatedFirst);
    assert.equal(deferredInterceptMaps, 1);
    assert.equal(deferredGramReads, deferredGramAfterFirst);
  }
  assert.deepEqual(eagerScans, [16, 32]);
});
