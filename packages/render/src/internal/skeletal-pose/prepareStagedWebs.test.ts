import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMovieResolvedRig,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import { AutoMovieRenderPreparedModel } from "../../scene/mesh/AutoMovieRenderPreparedModel";
import { readCollisionIntangible } from "../collision-inspection/readCollisionIntangible";
import { walkCollisionScene } from "../collision-inspection/walkCollisionScene";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { isMesh } from "../three-kinds/isMesh";
import { prepareStagedWebs } from "./prepareStagedWebs";
import { stagedLinkFrames } from "./stagedLinkFrames";

function boxLeaf(
  width: number,
  height: number,
  depth: number,
  ports: Record<string, { readonly xyz: readonly [number, number, number] }>,
): IAutoMoviePart {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width, height, depth },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: Object.fromEntries(
      Object.entries(ports).map(([name, { xyz }]) => [
        name,
        { frame: { xyz, xyzw: [0, 0, 0, 1] as const }, accepts: "both" as const },
      ]),
    ),
  };
}

/**
 * Accordion bellows with two rigid end plates joined by a hinge ("open") and
 * a flat double-sided drawn-only web ("pleat") with offset ports spanning them.
 */
function bellowsModel(id: string): IAutoMoviePartModel {
  const plate: IAutoMoviePart = boxLeaf(0.04, 0.2, 0.2, {
    hinge: { xyz: [0, -0.1, 0] },
    edgeA: { xyz: [0, -0.05, -0.08] },
    edgeB: { xyz: [0, 0.08, -0.08] },
  });
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "assembly",
        base: "fixed",
        uses: {
          fixed: { part: plate },
          flap: { part: plate },
        },
        joins: {
          open: {
            type: "hinge",
            from: { use: "fixed", name: "hinge" },
            to: { use: "flap", name: "hinge" },
            range: [0, 90],
            home: 0,
          },
        },
        ports: {
          fixedEdgeA: { use: "fixed", name: "edgeA" },
          fixedEdgeB: { use: "fixed", name: "edgeB" },
          flapEdgeA: { use: "flap", name: "edgeA" },
          flapEdgeB: { use: "flap", name: "edgeB" },
        },
        controls: {
          open: { joint: "open" },
        },
        webs: {
          pleat: {
            lines: [
              [
                { at: { use: "fixed", name: "edgeA" }, offset: [0.02, 0, 0.01] },
                { at: { use: "fixed", name: "edgeB" }, offset: [0.02, 0, 0.01] },
              ],
              [
                { at: { use: "flap", name: "edgeA" }, offset: [0.02, 0, 0.01] },
                { at: { use: "flap", name: "edgeB" }, offset: [0.02, 0, 0.01] },
              ],
            ],
            color: "#664433",
            roughness: 0.75,
          },
        },
      },
    },
  };
}

/**
 * Multi-rib wing with 6 ribs (root + 5 independent hinged ribs c1..c5) joined
 * by a 6-line drawn web ("membrane") having 5 strips (0..4). Moving only rib c3
 * changes only its 2 adjacent strips (strips 2 and 3).
 */
function wingModel(id: string, smooth?: true): IAutoMoviePartModel {
  const spar: IAutoMoviePart = boxLeaf(0.02, 0.4, 0.02, {
    root: { xyz: [0, 0, 0] },
    mid: { xyz: [0, 0.2, 0] },
    tip: { xyz: [0, 0.4, 0] },
  });
  const base: IAutoMoviePart = boxLeaf(0.6, 0.04, 0.04, {
    p0: { xyz: [0, 0, 0] },
    p1: { xyz: [0.1, 0, 0] },
    p2: { xyz: [0.2, 0, 0] },
    p3: { xyz: [0.3, 0, 0] },
    p4: { xyz: [0.4, 0, 0] },
    p5: { xyz: [0.5, 0, 0] },
  });
  const uses: Record<string, { readonly part: IAutoMoviePart }> = {
    bar: { part: base },
  };
  const joins: Record<
    string,
    {
      readonly type: "hinge";
      readonly from: { readonly use: string; readonly name: string };
      readonly to: { readonly use: string; readonly name: string };
      readonly range: readonly [number, number];
      readonly home: number;
    }
  > = {};
  const controls: Record<string, { readonly joint: string }> = {};
  const lines: readonly (readonly { readonly at: { readonly use: string; readonly name: string } }[])[] =
    Array.from({ length: 6 }, (_, i: number) => {
      const ribName: string = `r${i}`;
      uses[ribName] = { part: spar };
      if (i > 0) {
        joins[`c${i}`] = {
          type: "hinge",
          from: { use: "bar", name: `p${i}` },
          to: { use: ribName, name: "root" },
          range: [-45, 45],
          home: 0,
        };
        controls[`c${i}`] = { joint: `c${i}` };
      } else {
        joins["r0fix"] = {
          type: "hinge",
          from: { use: "bar", name: "p0" },
          to: { use: ribName, name: "root" },
          range: [0, 0],
          home: 0,
        };
      }
      return [
        { at: { use: ribName, name: "root" } },
        { at: { use: ribName, name: "mid" } },
        { at: { use: ribName, name: "tip" } },
      ];
    });
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "assembly",
        base: "bar",
        uses,
        joins,
        controls,
        webs: {
          membrane: {
            lines,
            ...(smooth ? { smooth: true as const } : {}),
            color: "#333344",
            roughness: 0.7,
          },
        },
      },
    },
  };
}

function dist3(
  arr: ArrayLike<number>,
  vertex: number,
  target: readonly [number, number, number],
): number {
  const o: number = 3 * vertex;
  return Math.hypot(
    arr[o]! - target[0],
    arr[o + 1]! - target[1],
    arr[o + 2]! - target[2],
  );
}

function applyOffset(
  frame: { readonly xyz: readonly [number, number, number]; readonly xyzw: readonly [number, number, number, number] },
  offset: readonly [number, number, number],
): readonly [number, number, number] {
  const q: THREE.Quaternion = new THREE.Quaternion(
    frame.xyzw[0],
    frame.xyzw[1],
    frame.xyzw[2],
    frame.xyzw[3],
  );
  const v: THREE.Vector3 = new THREE.Vector3(offset[0], offset[1], offset[2]).applyQuaternion(q);
  return [frame.xyz[0] + v.x, frame.xyz[1] + v.y, frame.xyz[2] + v.z];
}

describe("Render #8841 posed part web drawing consumers", (): void => {
  test("Consume Compiler partReader.webs in applyWebs with 0.5% edge accuracy, collision intangibility, sibling isolation and partial uploads", (): void => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([bellowsModel("bellows")]).success);

    const appearanceRes = compiler.parts.appearance("bellows");
    assert.ok(appearanceRes.success, JSON.stringify(appearanceRes.success ? null : appearanceRes.errors));
    const model: IAutoMovieModel = appearanceRes.value;

    const readerRes = compiler.parts.prepare("bellows", {
      ports: ["fixedEdgeA", "fixedEdgeB", "flapEdgeA", "flapEdgeB"],
      controls: ["open"],
    });
    assert.ok(readerRes.success, JSON.stringify(readerRes.success ? null : readerRes.errors));
    const partReader = readerRes.value;

    const prepared = AutoMovieRenderPreparedModel.prepare(model);
    const instance = prepared.instantiate();
    const sibling = prepared.instantiate();
    try {
      const webNode = instance.model.parts.get("pleat");
      const siblingNode = sibling.model.parts.get("pleat");
      assert.ok(webNode !== undefined && isMesh(webNode));
      assert.ok(siblingNode !== undefined && isMesh(siblingNode));
      const sharedTemplateGeo = siblingNode.geometry;
      const restPosSnapshot = Float32Array.from(
        sharedTemplateGeo.getAttribute("position").array as Float32Array,
      );

      // Rest edge length along the fixed plate (between edgeA and edgeB = 0.13 m).
      const restEdgeLength: number = Math.hypot(
        restPosSnapshot[3]! - restPosSnapshot[0]!,
        restPosSnapshot[4]! - restPosSnapshot[1]!,
        restPosSnapshot[5]! - restPosSnapshot[2]!,
      );
      assert.ok(restEdgeLength > 0.1);
      const edgeTolerance: number = 0.005 * restEdgeLength;

      // Test both ends (0, 90) and midpoint (45) plus non-sequential seek back to 45 and 0.
      const poses: readonly number[] = [0, 45, 90, 45, 0];
      let midSnapshot: Float32Array | null = null;
      for (const angle of poses) {
        let uploadBytes: number = -1;
        const applied = instance.applyWebs(partReader, { open: angle }, (diag): void => {
          uploadBytes = diag.restUploadBytes;
        });
        assert.ok(applied.success, JSON.stringify(applied.success ? null : applied.errors));
        const poseRes = partReader.pose({ open: angle });
        assert.ok(poseRes.success);
        const offset: readonly [number, number, number] = [0.02, 0, 0.01];
        const p00 = applyOffset(poseRes.value.ports["fixedEdgeA"]!, offset);
        const p01 = applyOffset(poseRes.value.ports["fixedEdgeB"]!, offset);
        const p10 = applyOffset(poseRes.value.ports["flapEdgeA"]!, offset);
        const p11 = applyOffset(poseRes.value.ports["flapEdgeB"]!, offset);

        const posArr = webNode.geometry.getAttribute("position").array as Float32Array;
        const normArr = webNode.geometry.getAttribute("normal").array as Float32Array;
        // Front vertices 0..3 and back vertices 4..7 both sit on the member anchors within 0.5% rest edge length.
        for (const [vIdx, expected] of [
          [0, p00],
          [1, p01],
          [2, p10],
          [3, p11],
          [4, p00],
          [5, p01],
          [6, p10],
          [7, p11],
        ] as const) {
          assert.ok(
            dist3(posArr, vIdx, expected) <= edgeTolerance,
            `angle=${angle} v=${vIdx} exceeded 0.5% edge tolerance`,
          );
        }
        // Front and back normals are exact opposites with unit length.
        const fnLen: number = Math.hypot(normArr[0]!, normArr[1]!, normArr[2]!);
        assert.ok(Math.abs(fnLen - 1) < 1e-5);
        assert.ok(Math.abs(normArr[0]! + normArr[12]!) < 1e-5);
        assert.ok(Math.abs(normArr[1]! + normArr[13]!) < 1e-5);
        assert.ok(Math.abs(normArr[2]! + normArr[14]!) < 1e-5);

        if (angle === 45) {
          if (midSnapshot === null) {
            midSnapshot = Float32Array.from(posArr);
            // Simulate WebGL upload completion so repeated identical poses verify zero upload bytes.
            readBufferAttribute(webNode.geometry, "position").onUploadCallback();
            readBufferAttribute(webNode.geometry, "normal").onUploadCallback();
            let repeatBytes: number = -1;
            const repeated = instance.applyWebs(partReader, { open: 45 }, (diag): void => {
              repeatBytes = diag.restUploadBytes;
            });
            assert.ok(repeated.success);
            assert.equal(repeatBytes, 0);
          } else {
            // Non-sequential seek back to 45 matches first visit bit-for-bit.
            assert.deepEqual(Array.from(posArr), Array.from(midSnapshot));
          }
        }
        assert.ok(uploadBytes >= 0);
      }

      // Sibling instance keeps shared template geometry and exact rest positions untouched.
      assert.equal(siblingNode.geometry, sharedTemplateGeo);
      assert.deepEqual(
        Array.from(siblingNode.geometry.getAttribute("position").array as Float32Array),
        Array.from(restPosSnapshot),
      );

      // Drawn-only web mesh is collision-intangible: collision walk skips it completely while keeping rigid plates.
      assert.equal(readCollisionIntangible(webNode), true);
      instance.model.object.updateMatrixWorld(true);
      const walked = walkCollisionScene(instance.model.object, undefined);
      assert.ok(walked.meshes.length > 0);
      assert.equal(
        walked.meshes.some(({ mesh }): boolean => mesh === webNode),
        false,
      );

      // Out-of-range control finding is preserved verbatim alongside the clamped/evaluated web.
      const outOfRange = instance.applyWebs(partReader, { open: 120 });
      assert.equal(outOfRange.success, false);
      assert.ok(outOfRange.errors.some(({ kind }): boolean => kind === "range"));

      // Missing web part id records a draw fault while still updating valid webs.
      const withMissing = instance.applyWebs(
        {
          webs: (values) => {
            const base = partReader.webs!(values);
            if (!base.value) return base;
            return {
              ...base,
              value: {
                ...base.value,
                "ghost-web": base.value["pleat"]!,
              },
            };
          },
        },
        { open: 30 },
      );
      assert.ok(withMissing.success);
      assert.ok(
        readDrawFaults(instance.model.object).some(
          ({ code, about }): boolean => code === "web-missing" && about === "ghost-web",
        ),
      );

      // Closed reader returns stale error without throwing.
      partReader.close();
      const stale = instance.applyWebs(partReader, { open: 30 });
      assert.equal(stale.success, false);
      assert.equal(stale.value, null);
      assert.ok(stale.errors.some(({ kind }): boolean => kind === "stale"));
    } finally {
      partReader.close();
      instance.dispose();
      sibling.dispose();
      prepared.dispose();
    }
  });

  test("Update only adjacent web strips across 8 and 16 frames in bindStagedBody and skip rigid world motion", (): void => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([wingModel("wing")]).success);

    const source = { target: "part-model", id: "wing" } as const;
    const appearanceRes = compiler.parts.appearance("wing");
    assert.ok(appearanceRes.success);
    const websRes = compiler.model.product(source, { type: "webs" });
    assert.ok(websRes.success);
    const jointsRes = compiler.model.product(source, { type: "joints" });
    assert.ok(jointsRes.success);
    const webs: readonly IAutoMovieCompiledModel.IWeb[] = websRes.value;
    assert.equal(webs.length, 1);
    assert.equal(webs[0]!.partId, "membrane");

    // Compile a staging using the wing part-model to obtain its real resolved rig.
    const stagedRes = compiler.staging.compile({
      staging: {
        type: "staging",
        id: "wing-stage",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        bodies: [
          {
            id: "wing-body",
            rig: { type: "reference", target: "part-model", id: "wing" },
            fixed: true,
            start: {
              in: { type: "world" },
              place: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        ],
        statements: [
          { type: "instant", id: "done", at: { type: "second", second: 2 } },
        ],
        end: { type: "instant", id: "done" },
      },
    });
    assert.ok(stagedRes.success, JSON.stringify(stagedRes.success ? null : stagedRes.errors));
    const rig: IAutoMovieResolvedRig = stagedRes.value.motion.bodies[0]!.rig;

    const prepared = AutoMovieRenderPreparedModel.prepare(appearanceRes.value);
    const instance = prepared.instantiate();
    const sibling = prepared.instantiate();
    try {
      const webMesh = instance.model.parts.get("membrane");
      const siblingMesh = sibling.model.parts.get("membrane");
      assert.ok(webMesh !== undefined && isMesh(webMesh));
      assert.ok(siblingMesh !== undefined && isMesh(siblingMesh));
      const restGeo = siblingMesh.geometry;

      // Bind via public instance.bindBody passing Compiler's webs product.
      const binding = instance.bindBody({
        rig,
        joints: jointsRes.value,
        webs,
      });
      assert.equal(readCollisionIntangible(webMesh), true);

      const coordIndexByJoint: Map<string, number> = new Map(
        rig.coordinates.map(({ of }, idx): [string, number] => [of, idx]),
      );
      const restCoords: Float64Array = Float64Array.from(
        rig.coordinates,
        ({ rest }): number => rest,
      );
      const makeSample = (
        overrides: Readonly<Record<string, number>>,
        rootOffset: readonly [number, number, number] = [0, 0, 0],
      ): IAutoMovieStagedSampleBody => {
        const values: Float64Array = Float64Array.from(restCoords);
        for (const [name, deg] of Object.entries(overrides)) {
          const idx: number | undefined = coordIndexByJoint.get(name);
          assert.ok(idx !== undefined, `missing coordinate ${name}`);
          values[idx] = deg;
        }
        const frames: Float64Array = stagedLinkFrames(
          rig,
          {
            position: { x: rootOffset[0], y: rootOffset[1], z: rootOffset[2] },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          values,
        );
        return {
          type: "present",
          frames,
          values,
          velocities: null,
          rates: null,
          loose: [],
          looseSpeeds: null,
          cells: [],
        };
      };

      // Writing rest does zero detachment and zero uploads.
      binding.write(makeSample({}));
      assert.equal(webMesh.geometry, restGeo);

      // Direct prepareStagedWebs strip counter on a second instance proves exact per-strip work at N=8 and 2N=16.
      const tracked = prepared.instantiate();
      const trackedMesh = tracked.model.parts.get("membrane")!;
      assert.ok(isMesh(trackedMesh));
      const ownedTracked: { dispose(): void }[] = [];
      const still: Float64Array = stagedLinkFrames(
        rig,
        { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        restCoords,
      );
      const updatedStrips: number[] = [];
      const writeWebs = prepareStagedWebs(
        tracked.model,
        rig,
        still,
        webs,
        (res): void => void ownedTracked.push(res),
        (_id, strip): void => void updatedStrips.push(strip),
      );
      assert.ok(writeWebs !== null);

      try {
        const floatsPerStrip: number = 16 * 3; // flat quadCount=2 -> 4*2=8 verts/side -> 16 verts/strip -> 48 floats
        for (const frameCount of [8, 16]) {
          // Reset back to rest before measuring.
          writeWebs((makeSample({}) as { frames: Float64Array }).frames);
          // Warm GPU upload state after initial detach if already detached.
          if (trackedMesh.geometry !== restGeo) {
            readBufferAttribute(trackedMesh.geometry, "position").onUploadCallback();
            readBufferAttribute(trackedMesh.geometry, "normal").onUploadCallback();
          }
          updatedStrips.length = 0;

          // Move ONLY rib c3 across frameCount frames: only adjacent strips 2 and 3 update!
          for (let f: number = 1; f <= frameCount; ++f) {
            const sample = makeSample({ c3: f * 2 }) as { frames: Float64Array };
            writeWebs(sample.frames);
            if (f === 1 && trackedMesh.geometry !== restGeo) {
              readBufferAttribute(trackedMesh.geometry, "position").onUploadCallback();
              readBufferAttribute(trackedMesh.geometry, "normal").onUploadCallback();
            } else if (f > 1) {
              const posBuffer = readBufferAttribute(trackedMesh.geometry, "position");
              const ranges = posBuffer.updateRanges;
              assert.equal(ranges.length, 1);
              assert.equal(ranges[0]!.start, 2 * floatsPerStrip);
              assert.equal(ranges[0]!.count, 2 * floatsPerStrip);
              posBuffer.onUploadCallback();
              readBufferAttribute(trackedMesh.geometry, "normal").onUploadCallback();
            }
          }
          assert.equal(updatedStrips.length, 2 * frameCount);
          assert.ok(updatedStrips.every((s): boolean => s === 2 || s === 3));
        }

        // Rigid world translation with unchanged internal joints performs ZERO strip updates!
        updatedStrips.length = 0;
        writeWebs((makeSample({ c3: 32 }, [5, 2, -3]) as { frames: Float64Array }).frames);
        assert.equal(updatedStrips.length, 0);

        // Failing control: moving ALL joints updates all 5 strips.
        updatedStrips.length = 0;
        writeWebs(
          (makeSample({ c1: 10, c2: 12, c3: 15, c4: 18, c5: 20 }) as { frames: Float64Array }).frames,
        );
        assert.deepEqual(
          [...updatedStrips].sort((a, b) => a - b),
          [0, 1, 2, 3, 4],
        );

        // Compare bindBody staged web output against Compiler partReader.webs at the exact same pose!
        const readerRes = compiler.parts.prepare("wing", {
          ports: [],
          controls: ["c1", "c2", "c3", "c4", "c5"],
        });
        assert.ok(readerRes.success);
        const testPose = { c1: 10, c2: -5, c3: 25, c4: -12, c5: 8 };
        try {
          binding.write(makeSample(testPose));
          const expectedRes = readerRes.value.webs!(testPose);
          assert.ok(expectedRes.success);
          const expectedMesh = expectedRes.value["membrane"]!;
          const actualPos = webMesh.geometry.getAttribute("position").array as Float32Array;
          const actualNorm = webMesh.geometry.getAttribute("normal").array as Float32Array;
          assert.equal(actualPos.length, expectedMesh.positions.length);
          for (let i: number = 0; i < actualPos.length; ++i) {
            assert.ok(
              Math.abs(actualPos[i]! - expectedMesh.positions[i]!) < 1e-5,
              `position mismatch at float ${i}: ${actualPos[i]} vs ${expectedMesh.positions[i]}`,
            );
            assert.ok(
              Math.abs(actualNorm[i]! - expectedMesh.normals![i]!) < 1e-5,
              `normal mismatch at float ${i}: ${actualNorm[i]} vs ${expectedMesh.normals![i]}`,
            );
          }
        } finally {
          readerRes.value.close();
        }
        // AutoMovieRenderExport.performance forwards webs on ISubject into staged binding.
        const exportTarget = prepared.instantiate();
        try {
          const exportMesh = exportTarget.model.parts.get("membrane")!;
          assert.ok(isMesh(exportMesh));
          assert.equal(readCollisionIntangible(exportMesh), false);
          const exported = AutoMovieRenderExport.performance({
            id: "wing-export",
            motion: stagedRes.value.motion,
            format: "glb",
            recipient: "viewer",
            read: (): {
              readonly second: number;
              readonly side: "right";
              readonly bodies: readonly IAutoMovieStagedSampleBody[];
              readonly relations: Int32Array;
            } => ({
              second: 0,
              side: "right",
              bodies: [makeSample({ c3: 15 })],
              relations: new Int32Array(0),
            }),
            subjects: [
              {
                body: "wing-body",
                model: appearanceRes.value,
                target: exportTarget.model,
                joints: jointsRes.value,
                webs,
              },
            ],
          });
          const generation = exported.source.acquire(exported.request);
          assert.ok(generation !== null);
          try {
            assert.equal(readCollisionIntangible(exportMesh), true);
            if (exported.request.type !== "scene")
              assert.fail(`Expected scene export request, received ${exported.request.type}`);
            assert.equal(exported.request.scene, "wing-export");
          } finally {
            generation.release?.();
          }
        } finally {
          exportTarget.dispose();
        }
      } finally {
        for (const r of ownedTracked) r.dispose();
        tracked.dispose();
      }

      // Sibling instance stayed completely untouched.
      assert.equal(siblingMesh.geometry, restGeo);
    } finally {
      instance.dispose();
      sibling.dispose();
      prepared.dispose();
    }
  });
});
