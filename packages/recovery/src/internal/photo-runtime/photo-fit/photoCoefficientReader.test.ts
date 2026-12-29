import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { it } from "vitest";

import { AutoMovieRecoveryPhotoCoefficients } from "../../../photo/AutoMovieRecoveryPhotoCoefficients";
import { estimatePhotoControls } from "../../../photo/runtime/estimatePhotoControls";
import { loadPhotoControlLayout } from "../../../photo/runtime/loadPhotoControlLayout";
import { BODY_FIT_PIN } from "./BODY_FIT_PIN";
import { photoCoefficientReader } from "./photoCoefficientReader";
import { selectPhotoErrors } from "./selectPhotoErrors";
import { shareCoefficients } from "./shareCoefficients";
import { trainPhotoModel } from "./tensor/trainPhotoModel";

it("Revalidate coefficient file identity and length on warm photo reads", async () => {
  const pin = {
    name: "layout", bytes: 1,
    sha256: createHash("sha256").update(new Uint8Array(1)).digest("hex"),
  };
  const counts: number[] = [];
  for (const size of [8, 16]) {
    const reader = photoCoefficientReader<ArrayBuffer>(pin, shareCoefficients);
    const names: string[] = [];
    const source = async (name: string) => {
      names.push(name);
      return new ArrayBuffer(1);
    };
    const equal = await Promise.all(
      Array.from({ length: size }, () => reader.load(source, { ...pin })),
    );
    assert.ok(equal.every((bytes) => bytes === equal[0]));
    assert.deepEqual(names, ["layout"]);
    names.length = 0;
    for (let i = 0; i < size; ++i)
      await reader.load(source, { ...pin, name: String(i) });
    counts.push(names.length);
    reader.close();
  }
  assert.deepEqual(counts, [8, 16]);
});

it("preserves a pending declaration and refuses the same faults cold and warm", async () => {
  const pin = {
    name: "layout", bytes: 1,
    sha256: createHash("sha256").update(new Uint8Array(1)).digest("hex"),
  };
  let calls = 0;
  const source = async (name: string) => {
    ++calls;
    if (name === "missing") throw new Error(name);
    return new ArrayBuffer(1);
  };
  for (const warm of [false, true])
    for (const patch of [{ name: "missing" }, { bytes: 2 }, { sha256: "0".repeat(64) }]) {
      const reader = photoCoefficientReader<ArrayBuffer>(pin, shareCoefficients);
      calls = 0;
      const first = warm ? await reader.load(source) : null;
      const beforeFault = calls;
      await assert.rejects(reader.load(source, { ...pin, ...patch }), /missing|do not match/u);
      const afterFault = calls;
      const recovered = await reader.load(source);
      assert.equal(recovered.byteLength, 1);
      if (warm) {
        // A failed edit leaves the previously committed reader intact without reloading.
        assert.equal(recovered, first);
        assert.equal(calls, afterFault);
        assert.equal(beforeFault, 1);
      }
      reader.close();
    }
  const reader = photoCoefficientReader<ArrayBuffer>(pin, shareCoefficients);
  let attempts = 0;
  const retry = async () => {
    if (++attempts === 1) throw new Error("temporary");
    return new ArrayBuffer(1);
  };
  await assert.rejects(reader.load(retry), /temporary/u);
  await reader.load(retry);
  assert.equal(attempts, 2);
  const changed = { ...pin };
  const pending = reader.load(source, changed);
  Object.assign(changed, { name: "absent", bytes: 3, sha256: "" });
  assert.equal((await pending).byteLength, 1);
  assert.equal(reader.load(source, pin), pending);
  reader.close();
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
    const store = new AutoMovieRecoveryPhotoCoefficients();
    try {
      const estimate = await store.estimateControls(profile, source, file);
      assert.deepEqual(estimate?.errors, [0.25]);
      const cold = reads;
      const warm = await store.estimateControls(profile, source, file);
      assert.deepEqual(warm, estimate);
      const repeated = reads - cold;
      profile.fill(null, n / 2);
      assert.equal(await store.estimateControls(profile, source, file), null);
      const rejected = reads - cold - repeated;
      profile.fill(0.5, n / 2);
      assert.deepEqual(await store.estimateControls(profile, source, file), estimate);
      counts.push([cold, repeated, rejected, reads - cold - repeated - rejected, slices, loads]);
    } finally {
      store.close();
    }
  }
  assert.deepEqual(counts, [[8, 8, 8, 8, 0, 1], [16, 16, 16, 16, 0, 1]]);
});

it("shares an injected reader only while its model source is current", async () => {
  const reader = photoCoefficientReader<ArrayBuffer>({
    name: "face-v2.json.gz", bytes: 1,
    sha256: "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
  }, shareCoefficients);
  const names: string[] = [];
  const first = async (name: string): Promise<ArrayBuffer> => {
    names.push(name);
    return new ArrayBuffer(1);
  };
  const second = async (): Promise<ArrayBuffer> => new ArrayBuffer(1);
  const pending = reader.load(first);
  assert.equal(reader.load(first), pending);
  assert.equal((await pending).byteLength, 1);
  assert.notEqual(await reader.load(second), await pending);
  assert.notEqual(await reader.load(first), await pending);
  assert.deepEqual(names, ["face-v2.json.gz", "face-v2.json.gz"]);
  reader.close();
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
  const reader = photoCoefficientReader<Uint8Array>(fileA, (read) =>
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
  const firstA = await reader.load(source, fileA);
  const secondA = await reader.load(source, fileA);
  assert.equal(firstA, secondA);
  assert.deepEqual(Array.from(firstA), [1, 2, 3, 4]);
  assert.deepEqual([loads, slices, decodes], [1, 1, 1]);

  // Alternating A -> B -> A reloads, copies and decodes on each switch (single active reader).
  const gotB = await reader.load(source, fileB);
  assert.deepEqual(Array.from(gotB), [9, 8, 7, 6]);
  assert.deepEqual([loads, slices, decodes], [2, 2, 2]);
  const thirdA = await reader.load(source, fileA);
  assert.deepEqual(Array.from(thirdA), [1, 2, 3, 4]);
  assert.deepEqual([loads, slices, decodes], [3, 3, 3]);

  // Explicit close() releases the held model so the next identical load reads fresh.
  reader.close();
  const afterClose = await reader.load(source, fileA);
  assert.notEqual(afterClose, thirdA);
  assert.deepEqual(Array.from(afterClose), [1, 2, 3, 4]);
  assert.deepEqual([loads, slices, decodes], [4, 4, 4]);
  reader.close();
});

it("Measure rejection and hidden copies in public photo control estimation", async () => {
  const results: number[][] = [];
  for (const n of [8, 16]) {
    const controls = [{ name: "girth", minimum: 0.5, maximum: 2 }];
    const views = ["front", "back"];
    const levels = Array.from({ length: n / 2 }, (_, i) => (i + 1) / n);
    const model = await trainPhotoModel(
      [new Array<number>(n).fill(0.25), new Array<number>(n).fill(0.75)],
      [[0.5], [1.5]],
      controls,
    );
    const makeDoc = (errValue: number) => {
      const errors = [{ views, values: [errValue] }];
      const bytes = new Uint8Array(
        gzipSync(
          JSON.stringify({
            version: 2,
            stage: "preview",
            controls,
            views,
            levels,
            penalty: 1,
            model,
            errors,
          }),
        ),
      );
      return {
        bytes,
        errors,
        file: {
          name: `layout-${n}-${errValue}.json.gz`,
          bytes: bytes.length,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        },
      };
    };
    const docA = makeDoc(0.25);
    const docB = makeDoc(0.35);
    let loadsA: number = 0;
    let loadsB: number = 0;
    const sourceA = async (name: string): Promise<ArrayBuffer> => {
      ++loadsA;
      return (name === docA.file.name ? docA.bytes : docB.bytes).slice().buffer;
    };
    const sourceB = async (name: string): Promise<ArrayBuffer> => {
      ++loadsB;
      return (name === docA.file.name ? docA.bytes : docB.bytes).slice().buffer;
    };

    const storeA = new AutoMovieRecoveryPhotoCoefficients();
    const storeB = new AutoMovieRecoveryPhotoCoefficients();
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

    // Real same-input unoptimized full-scan consumer (scans every view via slices before checking selectPhotoErrors).
    const unoptimizedCoverageCheck = (input: (number | null)[]): readonly number[] | null => {
      const counts = new Map<string, number>();
      const stride = levels.length;
      for (const [i, view] of views.entries()) {
        const part = input.slice(i * stride, (i + 1) * stride);
        let observed = 0;
        for (let k = 0; k < part.length; ++k)
          if (part[k] !== null) ++observed;
        counts.set(view, observed);
      }
      return selectPhotoErrors({ controls, errors: docA.errors }, counts)?.values ?? null;
    };

    try {
      // 1. Caller-owned reuse: layout + repeated estimates share ONE load/decode on storeA.
      const layout = await storeA.loadControlLayout(sourceA, docA.file);
      assert.deepEqual(layout.views, views);
      assert.equal(loadsA, 1);

      // 2. Missing FIRST required view ("front" all null): optimized consumer bails after N/2 reads, 0 slices.
      raw.fill(null, 0, n / 2);
      reads = 0;
      sliceCalls = 0;
      const optRejectedFirst = await storeA.estimateControls(profile, sourceA, docA.file);
      assert.equal(optRejectedFirst, null);
      const rejectFirstReads: number = reads;
      const rejectFirstSlices: number = sliceCalls;
      assert.equal(loadsA, 1);

      // Same-input unoptimized consumer exceeds the justified N/2 read bound and 0-slice bound on the exact same input.
      reads = 0;
      sliceCalls = 0;
      const unoptRejectedFirst = unoptimizedCoverageCheck(profile);
      assert.equal(unoptRejectedFirst, optRejectedFirst);
      assert.ok(reads > rejectFirstReads, `unoptimized reads (${reads}) must exceed early-bail bound (${rejectFirstReads})`);
      assert.ok(sliceCalls > rejectFirstSlices, `unoptimized slices (${sliceCalls}) must exceed 0-slice bound`);

      // 3. Missing SECOND required view ("back" all null): scans mandatory N coverage floor, 0 slices.
      raw.fill(0.5, 0, n / 2);
      raw.fill(null, n / 2, n);
      reads = 0;
      sliceCalls = 0;
      assert.equal(await storeA.estimateControls(profile, sourceA, docA.file), null);
      const rejectSecondReads: number = reads;
      const rejectSecondSlices: number = sliceCalls;

      // 4. Complete profile: exact midpoint estimate with known finding [0.25], 0 slices, still 1 load.
      raw.fill(0.5);
      reads = 0;
      sliceCalls = 0;
      const complete = await storeA.estimateControls(profile, sourceA, docA.file);
      assert.ok(complete !== null);
      assert.deepEqual(complete.names, ["girth"]);
      assert.deepEqual(complete.errors, [0.25]);
      assert.ok(Math.abs(complete.controls[0]! - 1) <= 1e-6);
      const completeReads: number = reads;
      const completeSlices: number = sliceCalls;

      // 5. Isolation between two caller-owned stores: loading docB in storeB never evicts docA in storeA.
      const otherStore = await storeB.estimateControls(profile, sourceB, docB.file);
      assert.deepEqual(otherStore?.errors, [0.35]);
      assert.equal(loadsB, 1);
      reads = 0;
      sliceCalls = 0;
      const warm = await storeA.estimateControls(profile, sourceA, docA.file);
      assert.deepEqual(warm, complete);
      const warmReads: number = reads;
      assert.equal(loadsA, 1);

      // 6. Failed edit on storeA rejects and leaves storeA's committed docA intact without reloading.
      await assert.rejects(
        storeA.estimateControls(profile, sourceA, { ...docA.file, sha256: "0".repeat(64) }),
        /do not match/u,
      );
      const loadsAfterFailedEdit: number = loadsA;
      const afterFailedEdit = await storeA.estimateControls(profile, sourceA, docA.file);
      assert.deepEqual(afterFailedEdit, complete);
      assert.equal(loadsA, loadsAfterFailedEdit);

      // 7. Valid edit (docB) and undo (docA) invalidate cleanly and match stateless fresh estimatePhotoControls.
      const edited = await storeA.estimateControls(profile, sourceA, docB.file);
      assert.deepEqual(edited?.errors, [0.35]);
      const loadsAfterEdit: number = loadsA;
      const undone = await storeA.estimateControls(profile, sourceA, docA.file);
      assert.deepEqual(undone, complete);
      assert.equal(loadsA, loadsAfterEdit + 1);

      // 8. Explicit close() releases storeA so next identical call reloads fresh (and storeB stays unaffected).
      const loadsBeforeClose: number = loadsA;
      storeA.close();
      assert.deepEqual(await storeB.estimateControls(profile, sourceB, docB.file), otherStore);
      assert.equal(loadsB, 1);
      const reloaded = await storeA.estimateControls(profile, sourceA, docA.file);
      assert.deepEqual(reloaded, complete);
      assert.equal(loadsA, loadsBeforeClose + 1);

      // 9. Stateless public consumer (unoptimized repeated calls without caller-owned store) reloads every call
      //    (exceeding the 1-load bound while returning identical output and findings).
      let statelessLoads: number = 0;
      const statelessSource = async (): Promise<ArrayBuffer> => {
        ++statelessLoads;
        return docA.bytes.slice().buffer;
      };
      const fresh1 = await estimatePhotoControls(profile, statelessSource, docA.file);
      const fresh2 = await estimatePhotoControls(profile, statelessSource, docA.file);
      assert.deepEqual(fresh1, complete);
      assert.deepEqual(fresh2, complete);
      assert.equal(statelessLoads, 2);

      results.push([
        rejectFirstReads,
        rejectFirstSlices,
        rejectSecondReads,
        rejectSecondSlices,
        completeReads,
        completeSlices,
        warmReads,
      ]);
    } finally {
      storeA.close();
      storeB.close();
    }
  }
  // At N=8 and 2N=16: missing first required view exits after N/2 reads; missing second view reads mandatory N; 0 slices throughout.
  assert.deepEqual(results, [
    [4, 0, 8, 0, 8, 0, 8],
    [8, 0, 16, 0, 16, 0, 16],
  ]);
});

it("reuses one loaded model from public layout read into control estimation and releases on close", async () => {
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
    const bytes: Uint8Array = new Uint8Array(
      gzipSync(
        JSON.stringify({
          version: 2,
          stage: "preview",
          controls,
          views,
          levels,
          penalty: 1,
          model,
          errors: [
            { views: ["front"], values: [0.4] },
            { views: ["front", "back"], values: [0.2] },
          ],
        }),
      ),
    );
    const file = {
      name: `deferred-${n}.json.gz`,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    };
    let statelessLoads: number = 0;
    const statelessSource = async (): Promise<ArrayBuffer> => {
      ++statelessLoads;
      return bytes.slice().buffer;
    };
    const statelessLayout = await loadPhotoControlLayout(statelessSource, file);
    assert.deepEqual(statelessLayout, { controls, views, levels });
    assert.equal(statelessLoads, 1);

    const profile: (number | null)[] = new Array<number | null>(n).fill(0.5);
    const expected = await estimatePhotoControls(profile, statelessSource, file);
    assert.ok(expected !== null);
    assert.deepEqual(expected.errors, [0.2]);
    assert.equal(statelessLoads, 2);

    let storeLoads: number = 0;
    const storeSource = async (): Promise<ArrayBuffer> => {
      ++storeLoads;
      return bytes.slice().buffer;
    };
    const store = new AutoMovieRecoveryPhotoCoefficients();
    try {
      const storeLayout = await store.loadControlLayout(storeSource, file);
      assert.deepEqual(storeLayout, statelessLayout);
      assert.equal(storeLoads, 1);

      const firstEstimate = await store.estimateControls(profile, storeSource, file);
      assert.deepEqual(firstEstimate, expected);
      assert.equal(storeLoads, 1);

      const secondEstimate = await store.estimateControls(profile, storeSource, file);
      assert.deepEqual(secondEstimate, expected);
      assert.equal(storeLoads, 1);

      store.close();
      const reloadedLayout = await store.loadControlLayout(storeSource, file);
      assert.deepEqual(reloadedLayout, statelessLayout);
      assert.equal(storeLoads, 2);
    } finally {
      store.close();
    }
  }
});
