import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import { packInstancedTrackPage } from "./packInstancedTrackPage";
import { planInstancedTrackPages } from "./planInstancedTrackPages";

describe("packInstancedTrackPage", (): void => {
  test("packs exact Float32 texels with nearest filtering, clamp wrapping and no mipmaps", (): void => {
    const values: Float64Array = new Float64Array([
      1.5, 2.5, 3.5, 0, 0, 0, 0, 1,
      4.5, 5.5, 6.5, 0.02, 0, 0, 0, 1,
    ]);
    const track: IInstancedPolygonTrack = {
      rate: 24,
      start: 0,
      frames: 1,
      offsets: [0],
      order: ["hips"],
      values,
    };
    const plan = planInstancedTrackPages([track]);
    const texture: THREE.DataTexture = packInstancedTrackPage([track], plan.pages[0]!);
    try {
      assert.equal(texture.format, THREE.RGBAFormat);
      assert.equal(texture.type, THREE.FloatType);
      assert.equal(texture.minFilter, THREE.NearestFilter);
      assert.equal(texture.magFilter, THREE.NearestFilter);
      assert.equal(texture.wrapS, THREE.ClampToEdgeWrapping);
      assert.equal(texture.wrapT, THREE.ClampToEdgeWrapping);
      assert.equal(texture.generateMipmaps, false);
      assert.equal(texture.colorSpace, THREE.NoColorSpace);
      const data: Float32Array = texture.image.data as Float32Array;
      assert.deepEqual(Array.from(data.slice(0, 16)), Array.from(new Float32Array(values)));
    } finally {
      texture.dispose();
    }
  });

  test("packs multi-actor multi-sample pages bit-exactly across overlapping seam frames and clamps short tracks", (): void => {
    // Actor 0 has 5 frames, 2 sub-samples, 1 bone (+1 root = 2 rows/sample -> 32 floats/frame = 8 texels/frame).
    // Actor 1 has only 2 frames, 1 sub-sample, 1 bone (+1 root = 2 rows/sample -> 16 floats/frame = 4 texels/frame).
    const makeTrack = (
      frames: number,
      offsets: readonly number[],
      actorBias: number,
      asF32: boolean,
    ): IInstancedPolygonTrack => {
      const floatsPerFrame: number = offsets.length * 2 * 8;
      const raw: number[] = [];
      for (let f: number = 0; f < frames; ++f)
        for (let s: number = 0; s < offsets.length; ++s)
          for (let r: number = 0; r < 2; ++r) {
            // Include -0 and +0 to verify IEEE 754 signed-zero preservation in Float32 texels.
            const tx: number = f === 0 && r === 0 ? -0 : actorBias + f * 10 + s + r * 0.25;
            raw.push(tx, f + 0.5, -s - 0.125, r === 1 ? 0.01 * f : +0, 0, 0, 0, 1);
          }
      assert.equal(raw.length, frames * floatsPerFrame);
      return {
        rate: 24,
        start: 0,
        frames,
        offsets,
        order: ["hips"],
        values: asF32 ? new Float32Array(raw) : new Float64Array(raw),
      };
    };

    const tracksF64: readonly IInstancedPolygonTrack[] = [
      makeTrack(5, [-0.01, 0.01], 100, false),
      makeTrack(2, [0], 200, false),
    ];
    const tracksF32: readonly IInstancedPolygonTrack[] = [
      makeTrack(5, [-0.01, 0.01], 100, true),
      makeTrack(2, [0], 200, true),
    ];

    // 12 texels/frame (192 bytes/frame). Budget 512 bytes => 32 texels => 2 frames/page => 4 overlapping pages.
    const plan = planInstancedTrackPages(tracksF64, 64, 512);
    assert.ok(plan.pages.length >= 3, `expected >= 3 pages, got ${plan.pages.length}`);

    const texturesF64 = plan.pages.map((page) => packInstancedTrackPage(tracksF64, page));
    const texturesF32 = plan.pages.map((page) => packInstancedTrackPage(tracksF32, page));
    try {
      for (let p: number = 0; p < plan.pages.length; ++p) {
        const page = plan.pages[p]!;
        const data64: Float32Array = texturesF64[p]!.image.data as Float32Array;
        const data32: Float32Array = texturesF32[p]!.image.data as Float32Array;
        // Exact texel buffer length and bit-exact Float64-vs-Float32 parity including signed zero.
        assert.equal(data64.length, page.width * page.height * 4);
        assert.equal(data32.length, data64.length);
        for (let i: number = 0; i < data64.length; ++i)
          assert.ok(Object.is(data64[i], data32[i]), `page ${p} float ${i}`);

        // Verify actor 0 and clamped actor 1 sit at exact actorBaseTexels with no cross-actor bleed.
        for (let a: number = 0; a < tracksF32.length; ++a) {
          const track = tracksF32[a]!;
          const floatsPerFrame: number = track.offsets.length * (track.order.length + 1) * 8;
          const actorEnd: number = Math.min(track.frames - 1, page.endFrame);
          const actorStart: number = Math.min(actorEnd, page.startFrame);
          let dst: number = page.actorBaseTexels[a]! * 4;
          for (let f: number = actorStart; f <= actorEnd; ++f) {
            const srcBase: number = f * floatsPerFrame;
            for (let i: number = 0; i < floatsPerFrame; ++i)
              assert.ok(
                Object.is(data32[dst++], track.values[srcBase + i]),
                `page ${p} actor ${a} frame ${f} float ${i}`,
              );
          }
        }
      }

      // Seam frame overlap: endFrame of page p equals startFrame of page p + 1 bit-exactly for actor 0.
      const floatsPerFrame0: number = 2 * 2 * 8;
      for (let p: number = 0; p + 1 < plan.pages.length; ++p) {
        const prev = plan.pages[p]!;
        const next = plan.pages[p + 1]!;
        assert.equal(prev.endFrame, next.startFrame);
        const prevData: Float32Array = texturesF64[p]!.image.data as Float32Array;
        const nextData: Float32Array = texturesF64[p + 1]!.image.data as Float32Array;
        const prevOffset: number =
          prev.actorBaseTexels[0]! * 4 + (prev.endFrame - prev.startFrame) * floatsPerFrame0;
        const nextOffset: number = next.actorBaseTexels[0]! * 4;
        for (let i: number = 0; i < floatsPerFrame0; ++i)
          assert.ok(Object.is(prevData[prevOffset + i], nextData[nextOffset + i]), `seam ${p} float ${i}`);
      }
    } finally {
      for (const tex of texturesF64) tex.dispose();
      for (const tex of texturesF32) tex.dispose();
    }
  });
});
