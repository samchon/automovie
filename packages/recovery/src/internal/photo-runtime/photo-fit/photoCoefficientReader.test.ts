import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { it, vi } from "vitest";

import { estimatePhotoControls } from "../../../photo/runtime/estimatePhotoControls";
import { loadPhotoControlLayout } from "../../../photo/runtime/loadPhotoControlLayout";
import { BODY_FIT_PIN } from "./BODY_FIT_PIN";
import { photoCoefficientReader } from "./photoCoefficientReader";
import { shareCoefficients } from "./shareCoefficients";
import { trainPhotoModel } from "./tensor/trainPhotoModel";

it("Revalidate coefficient file identity and length on warm photo reads", async () => {
  const pin = {
    name: "layout", bytes: 1,
    sha256: createHash("sha256").update(new Uint8Array(1)).digest("hex"),
  };
  const counts: number[] = [];
  for (const size of [8, 16]) {
    const load = photoCoefficientReader<ArrayBuffer>(pin, shareCoefficients);
    const names: string[] = [];
    const source = async (name: string) => {
      names.push(name);
      return new ArrayBuffer(1);
    };
    const equal = await Promise.all(Array.from({ length: size }, () => load(source, { ...pin })));
    assert.ok(equal.every((bytes) => bytes === equal[0]));
    assert.deepEqual(names, ["layout"]);
    names.length = 0;
    for (let i = 0; i < size; ++i) await load(source, { ...pin, name: String(i) });
    counts.push(names.length);
  }
  assert.deepEqual(counts, [8, 16]);
});

it("preserves a pending declaration and refuses the same faults cold and warm", async () => {
  const pin = {
    name: "layout", bytes: 1,
    sha256: createHash("sha256").update(new Uint8Array(1)).digest("hex"),
  };
  const source = async (name: string) => {
    if (name === "missing") throw new Error(name);
    return new ArrayBuffer(1);
  };
  for (const warm of [false, true])
    for (const patch of [{ name: "missing" }, { bytes: 2 }, { sha256: "0".repeat(64) }]) {
      const load = photoCoefficientReader<ArrayBuffer>(pin, shareCoefficients);
      if (warm) await load(source);
      await assert.rejects(load(source, { ...pin, ...patch }), /missing|do not match/u);
      assert.equal((await load(source)).byteLength, 1);
    }
  const load = photoCoefficientReader<ArrayBuffer>(pin, shareCoefficients);
  let attempts = 0;
  const retry = async () => {
    if (++attempts === 1) throw new Error("temporary");
    return new ArrayBuffer(1);
  };
  await assert.rejects(load(retry), /temporary/u);
  await load(retry);
  assert.equal(attempts, 2);
  const changed = { ...pin };
  const pending = load(source, changed);
  Object.assign(changed, { name: "absent", bytes: 3, sha256: "" });
  assert.equal((await pending).byteLength, 1);
  assert.equal(load(source, pin), pending);
});

it("selects profile coverage once without copying view slices", async () => {
  const counts = [];
  for (const n of [8, 16]) {
    const controls = [{ name: "girth", minimum: 0.5, maximum: 2 }];
    const model = await trainPhotoModel(
      [new Array<number>(n).fill(0.25), new Array<number>(n).fill(0.75)], [[0.5], [1.5]], controls,
    );
    const bytes = new Uint8Array(gzipSync(JSON.stringify({
      version: 2, stage: "preview", controls, views: ["front", "back"],
      levels: Array.from({ length: n / 2 }, (_, i) => (i + 1) / n),
      penalty: 1, model, errors: [{ views: ["front", "back"], values: [0.25] }],
    })));
    const file = {
      name: "layout.json.gz", bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"),
    };
    let loads = 0;
    const source = async () => {
      ++loads;
      return bytes.buffer;
    };
    let reads = 0;
    let slices = 0;
    const profile = new Proxy(new Array<number | null>(n).fill(0.5), {
      get(target, key, receiver) {
        if (key === "slice") ++slices;
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const estimate = await estimatePhotoControls(profile, source, file);
    assert.deepEqual(estimate?.errors, [0.25]);
    const cold = reads;
    const warm = await estimatePhotoControls(profile, source, file);
    assert.deepEqual(warm, estimate);
    const repeated = reads - cold;
    profile.fill(null, n / 2);
    assert.equal(await estimatePhotoControls(profile, source, file), null);
    const rejected = reads - cold - repeated;
    profile.fill(0.5, n / 2);
    assert.deepEqual(await estimatePhotoControls(profile, source, file), estimate);
    counts.push([cold, repeated, rejected, reads - cold - repeated - rejected, slices, loads]);
  }
  assert.deepEqual(counts, [[8, 8, 8, 8, 0, 1], [16, 16, 16, 16, 0, 1]]);
});

it("shares an injected reader only while its model source is current", async () => {
  const load = photoCoefficientReader<ArrayBuffer>({
    name: "face-v2.json.gz", bytes: 1,
    sha256: "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
  }, shareCoefficients);
  const names: string[] = [];
  const first = async (name: string): Promise<ArrayBuffer> => {
    names.push(name);
    return new ArrayBuffer(1);
  };
  const second = async (): Promise<ArrayBuffer> => new ArrayBuffer(1);
  const pending = load(first);
  assert.equal(load(first), pending);
  assert.equal((await pending).byteLength, 1);
  assert.notEqual(await load(second), await pending);
  assert.notEqual(await load(first), await pending);
  assert.deepEqual(names, ["face-v2.json.gz", "face-v2.json.gz"]);
});

it("refuses same-size substituted body coefficients before decoding on both paths", async () => {
  const bytes = new ArrayBuffer(BODY_FIT_PIN.bytes);
  const address: string = "data:application/gzip;base64," + Buffer.from(bytes).toString("base64") + "#";
  await assert.rejects(estimatePhotoControls([], address), /do not match/);
  await assert.rejects(estimatePhotoControls([], async (name) => {
    assert.equal(name, BODY_FIT_PIN.name);
    return bytes;
  }), /do not match/);
});

it("estimates another body's controls from a document that describes itself", async () => {
  // One control in metres, read from three views at two levels.
  const controls = [{ name: "girth", minimum: 0.5, maximum: 2 }];
  const model = await trainPhotoModel(
    [new Array<number>(6).fill(0.25), new Array<number>(6).fill(0.75)], [[0.5], [1.5]], controls,
  );
  const bytes: Uint8Array = new Uint8Array(gzipSync(JSON.stringify({
    version: 2, stage: "preview", controls, views: ["front", "left", "back"], levels: [0.3, 0.6],
    penalty: 1, model, errors: [{ views: ["back"], values: [0.1] }],
  })));
  const file = {
    name: "horse.json.gz", bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  const load = async (name: string): Promise<ArrayBuffer> => {
    assert.equal(name, file.name);
    return new Uint8Array(bytes).buffer;
  };
  assert.deepEqual(await loadPhotoControlLayout(load, file), {
    controls, views: ["front", "left", "back"], levels: [0.3, 0.6],
  });
  const fit = await estimatePhotoControls([null, null, null, null, 0.75, null], load, file);
  assert.ok(fit);
  assert.deepEqual([fit.names, fit.errors], [["girth"], [0.1]]);
  // The mean is one metre. One standardized reading at +1 and two training rows
  // give a slope of (1/2)(2/3).
  assert.ok(Math.abs(fit.controls[0]! - 4 / 3) < 1e-6);
  // The model was never tested on the front view alone.
  assert.equal(await estimatePhotoControls([0.75, 0.75, null, null, null, null], load, file), null);
});

it("counts loads, decodes and ownership copies across consecutive vs A/B/A alternating files", async () => {
  const bytesA = new Uint8Array([1, 2, 3, 4]);
  const bytesB = new Uint8Array([9, 8, 7, 6]);
  const fileA = {
    name: "a.bin",
    bytes: bytesA.length,
    sha256: createHash("sha256").update(bytesA).digest("hex"),
  };
  const fileB = {
    name: "b.bin",
    bytes: bytesB.length,
    sha256: createHash("sha256").update(bytesB).digest("hex"),
  };
  let decodes: number = 0;
  let loads: number = 0;
  let slices: number = 0;
  const load = photoCoefficientReader<Uint8Array>(fileA, (read) =>
    shareCoefficients(async () => {
      ++decodes;
      return new Uint8Array(await read());
    }),
  );
  const sharedBuffer = new ArrayBuffer(4);
  const sharedView = new Uint8Array(sharedBuffer);
  const source = async (name: string): Promise<ArrayBuffer> => {
    ++loads;
    sharedView.set(name === "a.bin" ? bytesA : bytesB);
    return new Proxy(sharedBuffer, {
      get(target, key) {
        const value = Reflect.get(target, key, target);
        if (key === "slice") {
          return (start?: number, end?: number): ArrayBuffer => {
            ++slices;
            const copy = target.slice(start, end);
            // Mutate caller's buffer immediately after slice to verify ownership copy isolation.
            sharedView.fill(0xff);
            return copy;
          };
        }
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  };

  // Identical consecutive calls share one load, one ownership copy and one decode.
  const firstA = await load(source, fileA);
  const secondA = await load(source, fileA);
  assert.equal(firstA, secondA);
  assert.deepEqual(Array.from(firstA), [1, 2, 3, 4]);
  assert.deepEqual([loads, slices, decodes], [1, 1, 1]);

  // Alternating A -> B -> A reloads, copies and decodes on each switch (single active reader).
  const gotB = await load(source, fileB);
  assert.deepEqual(Array.from(gotB), [9, 8, 7, 6]);
  assert.deepEqual([loads, slices, decodes], [2, 2, 2]);
  const thirdA = await load(source, fileA);
  assert.deepEqual(Array.from(thirdA), [1, 2, 3, 4]);
  assert.deepEqual([loads, slices, decodes], [3, 3, 3]);
});

it("Measure rejection and hidden copies in public photo control estimation", async () => {
  const results: number[][] = [];
  for (const n of [8, 16]) {
    const controls = [{ name: "girth", minimum: 0.5, maximum: 2 }];
    const model = await trainPhotoModel(
      [new Array<number>(n).fill(0.25), new Array<number>(n).fill(0.75)],
      [[0.5], [1.5]],
      controls,
    );
    const makeDoc = (errValue: number) => {
      const bytes = new Uint8Array(
        gzipSync(
          JSON.stringify({
            version: 2,
            stage: "preview",
            controls,
            views: ["front", "back"],
            levels: Array.from({ length: n / 2 }, (_, i) => (i + 1) / n),
            penalty: 1,
            model,
            errors: [{ views: ["front", "back"], values: [errValue] }],
          }),
        ),
      );
      return {
        bytes,
        file: {
          name: `layout-${n}-${errValue}.json.gz`,
          bytes: bytes.length,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        },
      };
    };
    const docA = makeDoc(0.25);
    const docB = makeDoc(0.35);
    let loads: number = 0;
    const source = async (name: string): Promise<ArrayBuffer> => {
      ++loads;
      return (name === docA.file.name ? docA.bytes : docB.bytes).slice().buffer;
    };

    const layout = await loadPhotoControlLayout(source, docA.file);
    assert.deepEqual(layout.views, ["front", "back"]);
    assert.equal(loads, 1);

    let reads: number = 0;
    let sliceCalls: number = 0;
    const raw: (number | null)[] = new Array<number | null>(n).fill(0.5);
    const profile = new Proxy(raw, {
      get(target, key, receiver) {
        if (key === "slice") ++sliceCalls;
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });

    const froundSpy = vi.spyOn(Math, "fround");
    try {
      // 1. Missing FIRST required view ("front" all null): bails after scanning front (N/2 reads) with ZERO fround/regression!
      raw.fill(null, 0, n / 2);
      reads = 0;
      froundSpy.mockClear();
      assert.equal(await estimatePhotoControls(profile, source, docA.file), null);
      const rejectFirstReads: number = reads;
      const rejectFirstFrounds: number = froundSpy.mock.calls.length;

      // 2. Missing SECOND required view ("back" all null): scans N entries (mandatory coverage floor) with ZERO fround/regression!
      raw.fill(0.5, 0, n / 2);
      raw.fill(null, n / 2, n);
      reads = 0;
      froundSpy.mockClear();
      assert.equal(await estimatePhotoControls(profile, source, docA.file), null);
      const rejectSecondReads: number = reads;
      const rejectSecondFrounds: number = froundSpy.mock.calls.length;

      // 3. Restore complete profile: gives known error 0.25 and exact midpoint control 1.0 (zero hidden slices).
      raw.fill(0.5);
      reads = 0;
      froundSpy.mockClear();
      const complete = await estimatePhotoControls(profile, source, docA.file);
      assert.ok(complete !== null);
      assert.deepEqual(complete.errors, [0.25]);
      assert.ok(Math.abs(complete.controls[0]! - 1) <= 1e-6);
      const completeReads: number = reads;
      const completeFrounds: number = froundSpy.mock.calls.length;

      // 4. Repeat warm call: reuses cached weights (zero extra loads, exact same estimate).
      reads = 0;
      froundSpy.mockClear();
      const warm = await estimatePhotoControls(profile, source, docA.file);
      assert.deepEqual(warm, complete);
      const warmReads: number = reads;
      const warmFrounds: number = froundSpy.mock.calls.length;
      assert.equal(loads, 1);

      // 5. Selective coefficient edit (docB) and undo (docA): reloads edited doc and restores docA cleanly.
      const edited = await estimatePhotoControls(profile, source, docB.file);
      assert.deepEqual(edited?.errors, [0.35]);
      assert.equal(loads, 2);
      const undone = await estimatePhotoControls(profile, source, docA.file);
      assert.deepEqual(undone, complete);
      assert.equal(loads, 3);

      // 6. Adverse controls: injected element-wise copy or discarded failed estimate breaks the counter bounds.
      reads = 0;
      const elementCopy: (number | null)[] = [];
      for (let i: number = 0; i < profile.length; ++i) elementCopy.push(profile[i]!);
      assert.equal(reads, n);
      froundSpy.mockClear();
      Math.fround(0.5);
      assert.ok(froundSpy.mock.calls.length > rejectFirstFrounds);

      results.push([
        rejectFirstReads,
        rejectFirstFrounds,
        rejectSecondReads,
        rejectSecondFrounds,
        completeReads,
        warmReads,
        sliceCalls,
      ]);
      assert.ok(completeFrounds > warmFrounds, "cold fit computes projection weights; warm reuses them");
    } finally {
      froundSpy.mockRestore();
    }
  }
  // At N=8 and 2N=16: missing first required view exits after N/2 reads with 0 fround/regression calls;
  // missing second view exits after mandatory N coverage reads with 0 fround/regression calls; 0 slices throughout.
  assert.deepEqual(results, [
    [4, 0, 8, 0, 8, 8, 0],
    [8, 0, 16, 0, 16, 16, 0],
  ]);
});
