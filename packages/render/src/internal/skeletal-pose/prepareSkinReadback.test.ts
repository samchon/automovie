import { nclose } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSkinReadback } from "../../scene/skeletal/AutoMovieRenderSkinReadback";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import type { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { createSkinReadbackPiece } from "./createSkinReadbackPiece";
import { readSparseMorphUniforms } from "./readSparseMorphUniforms";

/** A rig of one link, which carries the whole skin. */
const RIG: IAutoMovieSkinRig = {
  rig: {
    type: "rig", id: "rig", joints: [],
    links: [{ id: "hips", mass: null, solids: [] }],
  },
  root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

function createMultiRegionModel(
  method: "linear" | "dual-quaternion",
  influences: 4 | 8,
): IAutoMovieModel {
  // Two disjoint triangles -> 2 morph regions (3 verts each, plus 5-vert tail test on piece 0).
  const positions: number[] = [
    0, 0, 0, 1, 0, 0, 0, 1, 0,
    2, 0, 0, 3, 0, 0, 2, 1, 0,
    4, 0, 0, 5, 0, 0, 4, 1, 0,
  ];
  const vertexCount: number = positions.length / 3;
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    if (influences === 4) {
      boneIndices.push(0, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    } else {
      boneIndices.push(0, 0, 0, 0, 0, 0, 0, 0);
      weights.push(...new Array<number>(8).fill(0.125));
    }
  }
  const mesh: IAutoMovieMesh = {
    positions,
    normals: null,
    uvs: null,
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    targets: [
      { name: "first", indices: [0, 1, 2, 3, 4], positions: [0, 0, 0.1, 0, 0, 0.2, 0, 0, 0.3, 0, 0, 0.4, 0, 0, 0.5], normals: null },
      { name: "second", indices: [6], positions: [0, 0.25, 0], normals: null },
    ],
    skin: {
      method,
      ...(influences === 8 ? { influences: 8 } : {}),
      joints: ["hips"],
      boneIndices,
      weights,
    },
  };
  return {
    id: "readback-model",
    name: null,
    origin: "generated",
    asset: null,
    materials: [],
    body: null,
    parts: [
      {
        id: "body",
        name: null,
        geometry: { type: "mesh", mesh },
        attachedBone: null,
        material: null,
        transform: null,
      },
    ],
    rig: RIG,
  };
}

describe("prepareSkinReadback", (): void => {
  test("patches readback vertex shaders in lockstep with sparse morphs across 4/8-slot linear and DQ skins", (): void => {
    for (const method of ["linear", "dual-quaternion"] as const) {
      for (const influences of [4, 8] as const) {
        const prepared = prepareSceneModel(createMultiRegionModel(method, influences));
        const instance = prepared.instantiate();
        try {
          const part: PosedSkinnedMesh = instance.model.parts.get("body") as PosedSkinnedMesh;
          const piece = createSkinReadbackPiece("body", part, 4);
          try {
            const vs: string = piece.points.material.vertexShader;
            const fs: string = piece.points.material.fragmentShader;
            assert.ok(vs.includes("automovieMorphPosOffsets"));
            assert.ok(vs.includes("automovieMorphNormEntries"));
            assert.ok(vs.includes("automovieFetchMorphDelta"));
            assert.ok(vs.includes("uniform int readMode"));
            assert.ok(fs.includes("uniform float sentinel"));
            if (method === "dual-quaternion") {
              assert.ok(vs.includes("automovieBlendDualQuaternion("));
              assert.ok(vs.includes("automovieTurnDirection( automovieSkinRotation, objectNormal )"));
            }
            assert.equal(vs.includes("#define AUTOMOVIE_SKIN_REST"), influences === 8);
            assert.ok(readSparseMorphUniforms(piece.points.material) !== undefined);
            assert.equal(
              piece.points.material.userData.automovieSparseMorphUniforms,
              undefined,
            );
          } finally {
            piece.points.material.dispose();
          }
        } finally {
          instance.dispose();
          prepared.dispose();
        }
      }
    }
  });

  test("syncs sparse morph uniforms per piece, advances rolling sentinel without full zeroing, unpacks unrolled RGBA->RGB and rejects stale coverage", (): void => {
    const prepared = prepareSceneModel(createMultiRegionModel("linear", 4));
    const instance = prepared.instantiate();
    const reader = AutoMovieRenderSkinReadback.prepare(instance.model);
    try {
      const part: PosedSkinnedMesh = instance.model.parts.get("body") as PosedSkinnedMesh;
      const child: PosedSkinnedMesh = part.children.find(isMorphRegionMesh)!;
      part.morphTargetInfluences![0] = 0.5;
      child.morphTargetInfluences![0] = 0.25;

      const sentinelsSeen: number[] = [];
      const targets = new Set<THREE.WebGLRenderTarget>();
      const programs = new Set<THREE.ShaderMaterial>();
      const readModesSeen: number[] = [];
      const syncedPosTextures: THREE.DataArrayTexture[] = [];
      const readDims: [number, number][] = [];
      const initialTarget: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(2, 2);
      let currentTarget: THREE.WebGLRenderTarget | null = initialTarget;
      const clearColor: THREE.Color = new THREE.Color(0x123456);
      let clearAlpha: number = 0.75;
      let autoClear: boolean = true;
      let lastPoints: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
      let simulateStaleAlpha: boolean = false;
      let face: number = 4;
      let level: number = 2;

      const fakeRenderer = {
        get autoClear(): boolean {
          return autoClear;
        },
        set autoClear(value: boolean) {
          autoClear = value;
        },
        getRenderTarget: (): THREE.WebGLRenderTarget | null => currentTarget,
        getActiveCubeFace: (): number => face,
        getActiveMipmapLevel: (): number => level,
        getClearAlpha: (): number => clearAlpha,
        getClearColor: (out: THREE.Color): THREE.Color => out.copy(clearColor),
        setRenderTarget: (t: THREE.WebGLRenderTarget | null, f = 0, mip = 0): void => {
          face = f;
          level = mip;
          currentTarget = t;
        },
        setClearColor: (color: number | THREE.Color, alpha?: number): void => {
          clearColor.set(color as number);
          if (alpha !== undefined) clearAlpha = alpha;
        },
        clear: (): void => {},
        render: (object: THREE.Object3D): void => {
          const pts = object as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
          lastPoints = pts;
          programs.add(pts.material);
          const s: number = pts.material.uniforms.sentinel!.value as number;
          sentinelsSeen.push(s);
          readModesSeen.push(pts.material.uniforms.readMode!.value as number);
          const u: ISparseMorphUniforms = readSparseMorphUniforms(pts.material)!;
          syncedPosTextures.push(u.automovieMorphPosOffsets.value);
        },
        readRenderTargetPixels: (
          _rt: THREE.WebGLRenderTarget,
          _x: number,
          _y: number,
          w: number,
          h: number,
          buffer: Float32Array,
        ): void => {
          readDims.push([w, h]);
          targets.add(_rt);
          const sentinel: number = lastPoints!.material.uniforms.sentinel!.value as number;
          const count: number = lastPoints!.geometry.getAttribute("position").count;
          for (let v: number = 0; v < count; ++v) {
            buffer[4 * v] = lastPoints!.material.uniforms.readMode!.value === 1 ? -1 : v + 0.25;
            buffer[4 * v + 1] = v + 0.5;
            buffer[4 * v + 2] = v + 0.75;
            buffer[4 * v + 3] = simulateStaleAlpha && v === count - 1 ? sentinel - 1 : sentinel;
          }
        },
      } as unknown as THREE.WebGLRenderer;

      const visited: [string, number, number[]][] = [];
      reader.read(fakeRenderer, (p: string, m: THREE.SkinnedMesh, xyz: Float32Array): void => {
        visited.push([p, m.geometry.getAttribute("position").count, Array.from(xyz)]);
      });

      // Two pieces drawn with strictly increasing distinct sentinels (1, 2) in position mode (0).
      assert.deepEqual(sentinelsSeen, [1, 2]);
      assert.deepEqual(readModesSeen, [0, 0]);
      assert.strictEqual(syncedPosTextures[0], readSparseMorphLayout(part.geometry)!.posOffsetTexture);
      assert.strictEqual(syncedPosTextures[1], readSparseMorphLayout(child.geometry)!.posOffsetTexture);
      assert.equal(visited.length, 2);
      // Verify 4x-unrolled + remainder unpack (6 vertices on first piece, 3 on second).
      assert.equal(visited[0]![1], 6);
      assert.equal(visited[1]![1], 3);
      for (const [, count, xyz] of visited) {
        assert.equal(xyz.length, count * 3);
        for (let v: number = 0; v < count; ++v) {
          assert.ok(nclose(xyz[3 * v]!, v + 0.25, 1e-7));
          assert.ok(nclose(xyz[3 * v + 1]!, v + 0.5, 1e-7));
          assert.ok(nclose(xyz[3 * v + 2]!, v + 0.75, 1e-7));
        }
      }
      // Small piece (3 verts, side=3) reads exact 1-row width=3, height=1.
      assert.deepEqual(readDims[1], [3, 1]);

      // Interleaved readNormals switches readMode to 1 and continues rolling sentinels (3, 4).
      const visitedNormals: number[] = [];
      reader.readNormals(fakeRenderer, (_p: string, m: THREE.SkinnedMesh, nxyz: Float32Array): void => {
        visitedNormals.push(nxyz.length / 3);
        assert.equal(nxyz.length, m.geometry.getAttribute("position").count * 3);
      });
      assert.deepEqual(visitedNormals, [6, 3]);
      assert.deepEqual(sentinelsSeen, [1, 2, 3, 4]);
      assert.deepEqual(readModesSeen, [0, 0, 1, 1]);

      const fault = new Error("nested visitor");
      let visits: number = 0;
      reader.read(fakeRenderer, (_id, _mesh, positions): void => {
        const saved = positions.slice();
        const outerTarget = currentTarget;
        assert.throws(() => reader.readNormals(fakeRenderer, (_name, _part, normals): void => {
          ++visits;
          assert.equal(normals[0], -1);
          assert.deepEqual(positions, saved);
          throw fault;
        }), (error: unknown): boolean => error === fault);
        assert.equal(currentTarget, outerTarget);
        assert.deepEqual([face, level, autoClear, clearAlpha], [0, 0, false, 0]);
        assert.deepEqual(positions, saved);
      });
      assert.equal(visits, 2);
      assert.deepEqual([face, level, clearColor.getHex(), clearAlpha], [4, 2, 0x123456, 0.75]);

      // Stale alpha from a previous piece (sentinel - 1) is rejected loudly.
      simulateStaleAlpha = true;
      assert.throws(
        (): void => {
          reader.read(fakeRenderer, (): void => {});
        },
        /No skinning output/,
      );
      // Renderer state restored even after throwing.
      assert.strictEqual(currentTarget, initialTarget);
      assert.equal(clearColor.getHex(), 0x123456);
      assert.equal(clearAlpha, 0.75);
      assert.equal(autoClear, true);
      assert.deepEqual([face, level], [4, 2]);
      simulateStaleAlpha = false;
      const recovered: number[][] = [];
      reader.read(fakeRenderer, (_id, _mesh, xyz): void => { recovered.push(Array.from(xyz)); });
      assert.deepEqual(recovered, visited.map(([, , xyz]) => xyz));
      assert.equal(targets.size, 1);
      assert.equal(programs.size, 2);
      const failed = new Error("release readback target");
      let retired: number = 0;
      for (const target of targets)
        target.addEventListener("dispose", (): void => { throw failed; });
      for (const program of programs)
        program.addEventListener("dispose", (): void => { ++retired; });
      assert.throws(() => reader.dispose(), (error: unknown): boolean => error === failed);
      reader.dispose();
      assert.equal(retired, 2);
      assert.throws(() => reader.read(fakeRenderer, () => {}), /already disposed/u);
      initialTarget.dispose();
    } finally {
      reader.dispose();
      instance.dispose();
      prepared.dispose();
    }
  });
});
