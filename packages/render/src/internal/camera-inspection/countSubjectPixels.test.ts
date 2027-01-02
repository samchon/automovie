import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { OCCLUSION_SAMPLES } from "./OCCLUSION_SAMPLES";
import { countIsolatedSubjectPixels } from "./countIsolatedSubjectPixels";
import { countSubjectPixels } from "./countSubjectPixels";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";

function picture(bodies: readonly number[]): Float32Array {
  return Float32Array.from(bodies.flatMap((body: number): number[] => [1, body, 0, 0]));
}

test("counts a subject's samples alone, those left and what hides the others", (): void => {
  // Bodies 3 and 4 are the subject; the last two samples never show it.
  assert.deepEqual(
    countSubjectPixels(
      picture([3, 3, 4, 4, 0, 0]),
      picture([3, 7, 4, 9, 7, 0]),
      (body: number): boolean => body === 3 || body === 4,
    ),
    { isolated: 4, visible: 2, hiders: new Map([[7, 1], [9, 1]]) },
  );
});

test("End the first isolated pixel count when refinement becomes impossible", (): void => {
  // 1. N=16,384 and 2N=32,768 occupied samples: first-pass isolated count stops at 10,000,
  // while the unoptimized full-scan control reads all 16,384 / 32,768 nonzero pixels.
  for (const occupied of [16_384, 32_768]) {
    const buffer: Float32Array = new Float32Array(occupied * 4);
    for (let i: number = 0; i < occupied; ++i) buffer[4 * i + 1] = 2;
    let nonzeroReads: number = 0;
    const counted: ArrayLike<number> = new Proxy(buffer, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) {
          const val: number = target[Number(prop)]!;
          if (val !== 0) ++nonzeroReads;
          return val;
        }
        return Reflect.get(target, prop, target);
      },
    });
    const bounded: number = countIsolatedSubjectPixels(counted, OCCLUSION_SAMPLES.least);
    assert.equal(bounded, OCCLUSION_SAMPLES.least);
    assert.equal(nonzeroReads, OCCLUSION_SAMPLES.least);

    // Control: unbounded scan exceeds 10,000 on both N and 2N.
    nonzeroReads = 0;
    const control: number = countIsolatedSubjectPixels(counted, Infinity);
    assert.equal(control, occupied);
    assert.ok(nonzeroReads > OCCLUSION_SAMPLES.least);
  }

  // 2. Boundary counts: 0, 9,999, 10,000 and last-pixel hit in a sparse buffer.
  const empty: Float32Array = new Float32Array(128 * 4);
  assert.equal(countIsolatedSubjectPixels(empty, OCCLUSION_SAMPLES.least), 0);

  const sparseLast: Float32Array = new Float32Array(64 * 4);
  sparseLast[(63) * 4 + 1] = 5;
  assert.equal(countIsolatedSubjectPixels(sparseLast, OCCLUSION_SAMPLES.least), 1);
  assert.equal(countIsolatedSubjectPixels(sparseLast, 1), 1);

  for (const exact of [9_999, 10_000]) {
    const buf: Float32Array = new Float32Array((exact + 16) * 4);
    for (let i: number = 0; i < exact; ++i) buf[4 * i + 1] = 3;
    assert.equal(countIsolatedSubjectPixels(buf, OCCLUSION_SAMPLES.least), exact);
  }

  // 3. End-to-end through measureCameraOcclusionPixels:
  //    - positive integer scale at 10,000 skips finer redraw (2 passes)
  //    - positive integer scale at 9,999 triggers finer redraw (3 passes)
  //    - non-integer scale 1.5 at 10,000 keeps original path and refines to scale 2 (3 passes)
  //    - shifted opaque window vs translucent stipple preserves exact hiders and counts.
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  const geo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const mat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const target: THREE.Mesh = new THREE.Mesh(geo, mat);
  target.name = "hero";
  target.position.z = -2;
  const blocker: THREE.Mesh = new THREE.Mesh(geo, mat);
  blocker.name = "pillar";
  blocker.position.z = -1.5;
  scene.add(target, blocker);
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  const fakeRenderer = {
    capabilities: { maxTextureSize: 4096 },
    getContext: () => ({
      isContextLost: (): boolean => false,
      getExtension: (): object => ({}),
      getParameter: (): [number, number] => [4096, 4096],
    }),
  } as unknown as THREE.WebGLRenderer;

  function runMeasure(
    factor: number,
    firstIsolatedCount: number,
    hideCount: number,
    hasTranslucent: boolean,
  ): {
    readonly result: ReturnType<typeof measureCameraOcclusionPixels>;
    readonly firstPassReads: number;
    readonly totalIsolatedReads: number;
  } {
    let isolatedReads: number = 0;
    let firstPassReads: number = 0;
    let drawIndex: number = 0;
    const shared = {
      worldCurrent: true as const,
      roots: null,
      scratch: {
        isolated: {} as THREE.WebGLRenderTarget,
        whole: {} as THREE.WebGLRenderTarget,
      },
      pictures: {
        hasTranslucent,
        bodies: [
          { first: 1, mesh: target },
          { first: 2, mesh: blocker },
        ],
        draw: (_rt: THREE.WebGLRenderTarget, window: { width: number; height: number }, only?: ReadonlySet<THREE.Mesh>): Float32Array => {
          const total: number = window.width * window.height;
          const pixels: Float32Array = new Float32Array(total * 4);
          if (only !== undefined) {
            ++drawIndex;
            const fill: number = drawIndex === 1 ? Math.min(total, firstIsolatedCount) : total;
            for (let i: number = 0; i < fill; ++i) pixels[4 * i + 1] = 1;
            if (drawIndex === 1) {
              return new Proxy(pixels, {
                get(t, prop): unknown {
                  if (typeof prop === "string" && /^\d+$/u.test(prop)) {
                    const v: number = t[Number(prop)]!;
                    if (v !== 0) ++isolatedReads;
                    return v;
                  }
                  return Reflect.get(t, prop, t);
                },
              });
            }
            return pixels;
          }
          // Record isolated reads completed before the whole-scene second count starts.
          firstPassReads = isolatedReads;
          for (let i: number = 0; i < total; ++i) {
            pixels[4 * i + 1] = i < hideCount ? 2 : 1;
          }
          return pixels;
        },
      },
    };
    const result = measureCameraOcclusionPixels(
      { renderer: fakeRenderer, scene, camera, target, width: 200, height: 200, factor },
      undefined,
      shared as never,
    );
    return { result, firstPassReads, totalIsolatedReads: isolatedReads };
  }

  try {
    // At positive integer scale=1 with 16,384 isolated samples, stops at 10,000, no finer redraw (2 passes),
    // and retains complete second count (16,384) + ordered hiders.
    const atThreshold = runMeasure(1, 16_384, 500, false);
    assert.ok(atThreshold.result.success);
    assert.equal(atThreshold.result.value.passes, 2);
    assert.equal(atThreshold.firstPassReads, OCCLUSION_SAMPLES.least);
    assert.equal(atThreshold.totalIsolatedReads, OCCLUSION_SAMPLES.least + 16_384);
    assert.equal(atThreshold.result.value.pixels.isolated, 16_384);
    assert.equal(atThreshold.result.value.pixels.visible, 15_884);
    assert.deepEqual(atThreshold.result.value.hiders, [{ path: "pillar", pixels: 500 }]);

    // Below threshold (9,999) triggers finer redraw (3 passes).
    const belowThreshold = runMeasure(1, 9_999, 100, false);
    assert.ok(belowThreshold.result.success);
    assert.equal(belowThreshold.result.value.passes, 3);
    assert.equal(belowThreshold.firstPassReads, 9_999);

    // Non-integer scale 1.5 at 10,000 preserves original full-count path and refines to scale 2 (3 passes).
    const fractional = runMeasure(1.5, 10_000, 10, true);
    assert.ok(fractional.result.success);
    assert.equal(fractional.result.value.passes, 3);

    // Shifted opaque window subregion matches full count exactly.
    const whole4x2 = picture([9, 9, 9, 9, 9, 3, 7, 9]);
    const sub2x1 = picture([3, 3]);
    assert.deepEqual(
      countSubjectPixels(sub2x1, whole4x2, (b: number) => b === 3, {
        offsetX: 1,
        offsetY: 1,
        width: 2,
        height: 1,
        wholeStride: 4,
      }),
      { isolated: 2, visible: 1, hiders: new Map([[7, 1]]) },
    );

    // One-frame occlusion edit and undo preserves every frame result.
    const clear = runMeasure(1, 16_384, 0, false);
    const occluded = runMeasure(1, 16_384, 1, false);
    const restored = runMeasure(1, 16_384, 0, false);
    assert.ok(clear.result.success && occluded.result.success && restored.result.success);
    assert.deepEqual(clear.result.value.hiders, []);
    assert.deepEqual(occluded.result.value.hiders, [{ path: "pillar", pixels: 1 }]);
    assert.deepEqual(restored.result.value, clear.result.value);
  } finally {
    geo.dispose();
    mat.dispose();
  }
});

test("matches full and shifted-window counts for translucent stipple at refinement boundaries", (): void => {
  const width: number = 64;
  const height: number = 48;
  const isolated = new Float32Array(width * height * 4);
  const whole = new Float32Array(width * height * 4);
  for (let y = 0; y < height; ++y) {
    for (let x = 0; x < width; ++x) {
      const at: number = (y * width + x) * 4;
      // Shifted stipple: subject and translucent/hider pattern moves with the pixel index.
      if ((x + 2 * y) % 3 !== 0) isolated[at + 1] = 3;
      if (isolated[at + 1] !== 0) {
        const phase: number = (x + y) % 7;
        whole[at + 1] = phase === 0 ? 0 : phase % 2 === 0 ? 7 : phase % 3 === 0 ? 9 : 3;
      } else if ((x * 3 + y) % 5 === 0) whole[at + 1] = 7;
    }
  }
  const own = (body: number): boolean => body === 3;
  const full = countSubjectPixels(isolated, whole, own);

  // Independent per-pixel oracle over every isolated and whole body ID.
  let expectedIsolated: number = 0;
  let expectedVisible: number = 0;
  const expectedHiders = new Map<number, number>();
  for (let at = 1; at < isolated.length; at += 4) {
    if (isolated[at] === 0) continue;
    ++expectedIsolated;
    const body: number = whole[at]!;
    if (own(body)) ++expectedVisible;
    else expectedHiders.set(body, (expectedHiders.get(body) ?? 0) + 1);
  }
  assert.deepEqual(full, {
    isolated: expectedIsolated,
    visible: expectedVisible,
    hiders: expectedHiders,
  });

  // The same fixture counted through a shifted window (culling) equals the full count.
  const offsetX: number = 7;
  const offsetY: number = 5;
  const windowWidth: number = 41;
  const windowHeight: number = 31;
  const cropped = new Float32Array(windowWidth * windowHeight * 4);
  for (let row = 0; row < windowHeight; ++row)
    for (let col = 0; col < windowWidth; ++col)
      for (let c = 0; c < 4; ++c)
        cropped[(row * windowWidth + col) * 4 + c] =
          isolated[((offsetY + row) * width + offsetX + col) * 4 + c]!;
  const windowed = countSubjectPixels(cropped, whole, own, {
    offsetX,
    offsetY,
    width: windowWidth,
    height: windowHeight,
    wholeStride: width,
  });
  // The window covers only its rows/columns; compare against the full buffer cropped to it.
  let windowIsolated: number = 0;
  let windowVisible: number = 0;
  const windowHiders = new Map<number, number>();
  for (let row = 0; row < windowHeight; ++row)
    for (let col = 0; col < windowWidth; ++col) {
      const at: number = ((offsetY + row) * width + offsetX + col) * 4;
      if (isolated[at + 1] === 0) continue;
      ++windowIsolated;
      const body: number = whole[at + 1]!;
      if (own(body)) ++windowVisible;
      else windowHiders.set(body, (windowHiders.get(body) ?? 0) + 1);
    }
  assert.deepEqual(windowed, {
    isolated: windowIsolated,
    visible: windowVisible,
    hiders: windowHiders,
  });
  // Refinement boundaries preserve exact totals when the subject crosses 9,999/10,000 samples.
  for (const count of [9_999, 10_000]) {
    const alone = new Float32Array((count + 16) * 4);
    const scene = new Float32Array((count + 16) * 4);
    for (let i = 0; i < count; ++i) {
      alone[4 * i + 1] = 3;
      scene[4 * i + 1] = i % 5 === 0 ? 9 : 3;
    }
    const counted = countSubjectPixels(alone, scene, own);
    assert.equal(counted.isolated, count);
    assert.equal(counted.visible, count - Math.ceil(count / 5));
    assert.deepEqual([...counted.hiders], [[9, Math.ceil(count / 5)]]);
  }
});

test("compares the same scene through cached shifted and full windows with refinement", (): void => {
  const width: number = 32;
  const height: number = 32;
  const target = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
  );
  target.name = "hero";
  target.position.z = -8;
  const blocker = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
  );
  blocker.name = "blocker";
  blocker.position.z = -7;
  const scene = new THREE.Scene();
  scene.add(target, blocker);
  scene.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  camera.updateMatrixWorld(true);
  const fakeRenderer = {
    capabilities: { maxTextureSize: 4096 },
    getContext: () => ({
      isContextLost: (): boolean => false,
      getExtension: (): object => ({}),
      getParameter: (): [number, number] => [4096, 4096],
    }),
  } as unknown as THREE.WebGLRenderer;
  let wholeWindows: number[] = [];
  let isolatedRasters: { width: number; height: number }[] = [];
  const pictures = {
    hasTranslucent: false,
    bodies: [
      { first: 1, mesh: target },
      { first: 2, mesh: blocker },
    ],
    draw: (
      _target: THREE.WebGLRenderTarget,
      window: {
        width: number;
        height: number;
        x: number;
        y: number;
        rasterWidth: number;
        rasterHeight: number;
      },
      only?: ReadonlySet<THREE.Mesh>,
    ): Float32Array => {
      const pixels = new Float32Array(4 * window.width * window.height);
      if (only !== undefined) {
        isolatedRasters.push({
          width: window.rasterWidth,
          height: window.rasterHeight,
        });
        const count: number = Math.min(50, window.width * window.height);
        for (let i = 0; i < count; ++i) pixels[4 * i + 1] = 1;
        return pixels;
      }
      wholeWindows.push(window.width);
      for (let row = 0; row < window.height; ++row)
        for (let col = 0; col < window.width; ++col) {
          const absX: number = window.x + col;
          const absY: number = window.y + row;
          const body: number =
            (absX + absY) % 4 === 0
              ? 2
              : (absX + 3 * absY) % 3 === 0
                ? 1
                : 0;
          pixels[(row * window.width + col) * 4 + 1] = body;
        }
      return pixels;
    },
  };
  function run(
    cache?: Map<
      string,
      {
        readonly window: {
          readonly x: number;
          readonly y: number;
          readonly width: number;
          readonly height: number;
          readonly rasterWidth: number;
          readonly rasterHeight: number;
        };
        pixels: Float32Array | null;
      }
    >,
  ): {
    readonly result: ReturnType<typeof measureCameraOcclusionPixels>;
    readonly windows: readonly number[];
    readonly isolated: readonly { readonly width: number; readonly height: number }[];
  } {
    wholeWindows = [];
    isolatedRasters = [];
    const shared = {
      worldCurrent: true,
      roots: null,
      subject: new Set([target]),
      scratch: {
        isolated: {} as THREE.WebGLRenderTarget,
        whole: {} as THREE.WebGLRenderTarget,
      },
      pictures,
      ...(cache === undefined ? {} : { wholeCache: cache }),
    };
    const result = measureCameraOcclusionPixels(
      { renderer: fakeRenderer, scene, camera, target, width, height, factor: 1 },
      undefined,
      shared as never,
    );
    return { result, windows: [...wholeWindows], isolated: [...isolatedRasters] };
  }
  const direct = run();
  assert.ok(direct.result.success);
  assert.equal(direct.result.value.passes, 3);
  assert.equal(direct.windows.length, 1);
  assert.equal(direct.isolated.length, 2);
  const refined = direct.isolated[1]!;
  const cacheKey: string = `${refined.width}x${refined.height}`;
  const wholeCache = new Map([
    [
      cacheKey,
      {
        window: {
          x: 0,
          y: 0,
          width: refined.width,
          height: refined.height,
          rasterWidth: refined.width,
          rasterHeight: refined.height,
        },
        pixels: null,
      },
    ],
  ]);
  const cached = run(wholeCache);
  assert.ok(cached.result.success);
  assert.deepEqual(cached.result.value, direct.result.value);
  assert.equal(cached.result.value.passes, 3);
  assert.ok(cached.result.value.pixels.isolated > 0);
  assert.ok(cached.result.value.hiders.some(({ path }) => path === "blocker"));
  assert.equal(cached.windows.length, 1);
  assert.equal(cached.windows[0], refined.width);
  assert.ok(direct.windows[0]! < refined.width);
  // CPU masks only: GPU raster/mask capture remains unverified.
});
