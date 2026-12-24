import assert from "node:assert/strict";

import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import { damageExportFiles } from "./damageExportFiles";
import { readExpressionWeight } from "./readExpressionWeight";
import { validateGltf } from "./validateGltf";

/** Compare the posed vertices of a small rig in both readers with their closed form. */
export async function inspectNativeRig(
  kind: "part" | "skeleton" | "eight" | "turn" | "expression",
  { files, blender, godot, replace }: INativeImport,
): Promise<void> {
  const eight: boolean = kind === "eight";
  if (kind === "expression") readExpressionWeight(files);
  const author: IBlenderRig = await blender();
  const runtime: IGodotScene<IGodotRig, never> = await godot();
  assert.equal(author.meshes.length, 1);
  assert.equal(author.fps, 24);
  assert.equal(author.base, 1);
  verifyPlaybackRate(author);
  if (kind === "expression") {
    assert.equal(author.slots.length, 2);
    assert.deepEqual(new Set(author.slots), new Set(["KEY", "OBJECT"]));
  }
  const slots: number = eight ? 8 : 4;
  if (eight) {
    assert.equal(author.meshes[0]!.weights.length, 3);
    for (const weights of author.meshes[0]!.weights)
      assert.deepEqual(weights, [1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 16, 1 / 16, 9 / 16]);
    // This version imports a node key at seconds * fps * fps_base.
    // At NTSC playback the same instant is seconds * fps / fps_base.
    // Expose this recipient error separately from the base-one pose gate.
    const fractional: IBlenderRig = await blender(["1.001"]);
    assert.equal(fractional.fps, 24);
    assert.equal(fractional.base, Math.fround(1.001));
    const importedEnd: number = Math.fround(24 * fractional.base);
    const playbackEnd: number = 24 / fractional.base;
    assert.deepEqual(fractional.actionRanges, [[0, importedEnd]]);
    assert.ok(importedEnd > playbackEnd);
    assert.throws(
      (): void => verifyPlaybackRate(fractional),
      /one-second playback/u,
    );
    console.log({
      importedEnd,
      playbackEnd,
      driftFrames: importedEnd - playbackEnd,
    });
  }
  verifyRig(runtime.meshes[0]!);
  if (kind === "skeleton" || eight) {
    const damaged = damageExportFiles(files, eight ? "weights" : "bind");
    await validateGltf(damaged);
    await replace(damaged);
    const broken: IGodotScene<IGodotRig, never> = await godot();
    assert.throws(
      (): void => verifyRig(broken.meshes[0]!),
      eight ? /influence width/u : /posed vertex/u,
    );
  }

  function verifyRig(data: IGodotRig): void {
    assert.equal(data.bones.length, 3 * slots, "influence width");
    assert.equal(data.packedWeights.length, 3 * slots);
    const used: Set<number> = new Set();
    const edit: boolean = kind === "expression";
    assert.equal(data.shapes.length, edit ? 1 : 0);
    assert.equal(data.palettes.length, 3);
    const frames: number[][][][] = data.palettes.slice();
    if (edit) {
      const shape: IGodotRig["shapes"][number] = data.shapes[0]!;
      assert.ok(shape.normalized);
      assert.equal(shape.mixes.length, 4);
      for (const mix of shape.mixes)
        assert.equal(mix.length, data.vertices.length);
      frames.push(data.palettes[2]!);
    }
    const rig: IRig = {
      groups: data.groups, faces: data.faces,
      poses: frames.map((palette: number[][][], frame: number): number[][] => data.vertices.map((
        point: number[],
        vertex: number,
      ): number[] => {
        // Godot baked the edited surface in bind space before skinning.
        if (edit) point = data.shapes[0]!.mixes[frame]![vertex]!;
        const result: number[] = [0, 0, 0];
        const contributing: Set<number> = new Set();
        let sum: number = 0;
        for (
          let slot: number = vertex * slots;
          slot < (vertex + 1) * slots;
          ++slot
        ) {
          const packed: number = data.packedWeights[slot]!;
          if (packed === 0) continue;
          if (eight) assert.ok(packed === 4095 || packed === 36863);
          else assert.equal(packed, 65535);
          sum += packed;
          const weight: number = packed / 65535;
          const bind: number = data.bones[slot]!;
          contributing.add(bind);
          used.add(bind);
          const matrix: number[][] = palette[bind]!;
          for (let axis: number = 0; axis < 3; ++axis)
            result[axis] = result[axis]! + weight * (matrix[0]![axis]! * point[0]! + matrix[1]![axis]! * point[1]!
              + matrix[2]![axis]! * point[2]! + matrix[3]![axis]!);
        }
        assert.equal(contributing.size, eight ? 8 : 1);
        assert.equal(sum, eight ? 7 * 4095 + 36863 : 65535);
        return result;
      })),
    };
    assert.deepEqual(
      used,
      new Set(eight ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1]),
    );
    for (const imported of [author.meshes[0]!, rig]) {
      assert.equal(imported.groups, eight ? 8 : 2);
      assert.equal(imported.faces, 1);
      assert.equal(imported.poses.length, edit ? 4 : 3);
      for (const [frame, vertices] of imported.poses.entries()) {
        // The second vertex starts one metre left and below its pivot.
        // At 45 degrees that vector points down with length sqrt(2).
        // Eight binary32 ULPs at the 2 m bind coordinate cover the basis
        // conversion, parent transform, inverse bind and final point product.
        const limit: number = 8 / 4194304;
        assert.equal(vertices.length, 3);
        const remaining: number[][] = vertices.slice();
        const angle: number = (Math.PI - 0.0002) * frame / 2;
        // Half of the 0.5 m local X displacement becomes +0.25 m in world Y
        // after the final quarter turn. The root-bound vertices stay fixed.
        const moving: [number, number] = frame === 3
          ? [4, 0.25]
          : kind === "turn"
            ? [
                2 + frame / 2 - Math.cos(angle) + Math.sin(angle),
                1 - Math.sin(angle) - Math.cos(angle),
              ]
            : frame === 0
              ? [1, 0]
              : frame === 1
                ? [2.5, 1 - Math.SQRT2]
                : [4, 0];
        // The opening 1/8 m offset halves at 45 degrees and vanishes at 90.
        if (edit && frame === 0) moving[0] += 1 / 8;
        if (edit && frame === 1) {
          moving[0] += Math.SQRT1_2 / 16;
          moving[1] += Math.SQRT1_2 / 16;
        }
        // Godot truncates each skin weight to UNORM16 independently. The
        // second bank contributes the only translation, without renormalizing.
        const total: number = imported === rig
          ? (7 * 4095 + 36863) / 65535
          : 1;
        const shift: number = (imported === rig ? 36863 / 65535 : 9 / 16) * frame /
          2;
        const expected: [number, number][] = eight
          ? [
              [shift, 0],
              [total + shift, 0],
              [shift, total],
            ]
          : [[0, 0], moving, [0, 1]];
        for (const [x, y] of expected) {
          const index: number = remaining.findIndex((
            [a, b, c]: number[],
          ): boolean =>
            Math.hypot(a! - x, b! - (imported === rig ? y : 0), c! - (imported === rig ? 0 : y)) <= limit);
          assert.ok(
            index >= 0,
            "posed vertex " + JSON.stringify({ frame, x, y, vertices }),
          );
          remaining.splice(index, 1);
        }
      }
    }
  }
}

function verifyPlaybackRate(rig: IBlenderRig): void {
  assert.deepEqual(
    rig.actionRanges,
    [[0, Math.fround(rig.fps / rig.base)]],
    "one-second playback",
  );
}

interface IMesh {
  vertices: number[][];
  faces: number;
}

interface IRig {
  poses: number[][][];
  groups: number;
  faces: number;
}

interface IBlenderRig {
  fps: number;
  base: number;
  actionRanges: number[][];
  slots: string[];
  meshes: (IRig & { weights: number[][] })[];
}

interface IGodotRig extends IMesh {
  shapes: { normalized: boolean; mixes: number[][][] }[];
  groups: number;
  palettes: number[][][][];
  packedWeights: number[];
  bones: number[];
}
