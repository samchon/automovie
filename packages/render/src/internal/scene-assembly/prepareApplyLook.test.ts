import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { AutoMovieRenderSceneResource } from "../../scene/assembly/AutoMovieRenderSceneResource";
import { AutoMovieRenderPreparedModel } from "../../scene/mesh/AutoMovieRenderPreparedModel";
import type { IAutoMovieRenderLookDiagnostics } from "../../scene/mesh/IAutoMovieRenderLookDiagnostics";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { applyBandClippingShading } from "../surface-shaders/applyBandClippingShading";
import { isMesh } from "../three-kinds/isMesh";
import { readBufferAttribute } from "./readBufferAttribute";

function keyedSignLeaf(options: {
  readonly redColor?: string;
  readonly blueColor?: string;
  readonly depth?: number;
  readonly insertBeforeRed?: boolean;
  readonly imageScale?: readonly [number, number];
  readonly imageOffset?: readonly [number, number];
  readonly band?: readonly [number, number];
}): IAutoMoviePartLeaf {
  const segments: {
    readonly key: string;
    readonly type: "line";
    readonly to: { readonly x: number; readonly y: number };
  }[] = options.insertBeforeRed
    ? [
        { key: "lead", type: "line", to: { x: 0.02, y: -0.02 } },
        { key: "side-red", type: "line", to: { x: 0.2, y: 0 } },
        { key: "side-right", type: "line", to: { x: 0.2, y: 0.1 } },
        { key: "side-blue", type: "line", to: { x: 0, y: 0.1 } },
        { key: "side-left", type: "line", to: { x: 0, y: 0 } },
      ]
    : [
        { key: "side-red", type: "line", to: { x: 0.2, y: 0 } },
        { key: "side-right", type: "line", to: { x: 0.2, y: 0.1 } },
        { key: "side-blue", type: "line", to: { x: 0, y: 0.1 } },
        { key: "side-left", type: "line", to: { x: 0, y: 0 } },
      ];
  return {
    type: "leaf",
    element: {
      shape: {
        type: "extrusion",
        depth: options.depth ?? 0.04,
        outer: [],
        keyedOuter: {
          start: { x: 0, y: 0 },
          closed: true,
          segments,
        },
        paintZones: [
          {
            id: "zone-red",
            segment: "side-red",
            color: options.redColor ?? "#cc2222",
          },
          {
            id: "zone-blue",
            segment: "side-blue",
            color: options.blueColor ?? "#2244cc",
          },
        ],
      },
      material: "wood",
      color: "#d8cbb8",
      weight: { type: "measured", kg: 2 },
    },
    ...(options.band !== undefined || options.imageScale !== undefined
      ? {
          layers: [
            {
              type: "coat" as const,
              order: 1,
              faces: ["front"],
              color: "#ffffff",
              image: {
                id: "sign-label",
                chart: "planar" as const,
                scaleMeters: options.imageScale ?? [0.2, 0.1],
                offsetMeters: options.imageOffset ?? [0.01, 0.02],
                rotationDeg: 15,
                ...(options.band !== undefined ? { band: options.band } : {}),
              },
            },
          ],
        }
      : {}),
    ports: {},
  };
}

function signModel(
  id: string,
  options: Parameters<typeof keyedSignLeaf>[0] & {
    readonly mirror?: "x";
    readonly extraBoxCount?: number;
  } = {},
): IAutoMoviePartModel {
  const extraCount: number = options.extraBoxCount ?? 0;
  if (extraCount === 0) {
    return {
      type: "part-model",
      id,
      root: {
        part: keyedSignLeaf(options),
        ...(options.mirror !== undefined ? { mirror: options.mirror } : {}),
      },
    };
  }
  const uses: Record<
    string,
    {
      readonly part: IAutoMoviePart;
      readonly mirror?: "x";
    }
  > = {
    sign: {
      part: {
        ...keyedSignLeaf(options),
        ports: {
          mount: { frame: { xyz: [0.5, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
      ...(options.mirror !== undefined ? { mirror: options.mirror } : {}),
    },
  };
  const joins: Record<
    string,
    {
      readonly type: "fixed";
      readonly from: { readonly use: string; readonly name: string };
      readonly to: { readonly use: string; readonly name: string };
    }
  > = {};
  const boxPart: IAutoMoviePart = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
      material: "wood",
      color: "#888888",
      weight: { type: "measured", kg: 0.2 },
    },
    ports: {
      a: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      b: { frame: { xyz: [0.03, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
  };
  for (let i: number = 0; i < extraCount; ++i) {
    const key: string = `peg-${i}`;
    uses[key] = { part: boxPart };
    joins[`j-${i}`] = {
      type: "fixed",
      from: i === 0 ? { use: "sign", name: "mount" } : { use: `peg-${i - 1}`, name: "b" },
      to: { use: key, name: "a" },
    };
  }
  return {
    type: "part-model",
    id,
    root: {
      part: {
        type: "assembly",
        base: "sign",
        uses,
        joins,
      },
    },
  };
}

function mugModel(options: {
  readonly id?: string;
  readonly radius?: number;
  readonly height?: number;
  readonly scaleMeters: readonly [number, number];
  readonly offsetMeters: readonly [number, number];
  readonly band: readonly [number, number];
  readonly color?: string;
}): IAutoMoviePartModel {
  const radius: number = options.radius ?? 0.04;
  const height: number = options.height ?? 0.1;
  return {
    type: "part-model",
    id: options.id ?? "ceramic-mug",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius, height },
          material: "ceramic",
          color: options.color ?? "#e6e6e0",
          roughness: 0.35,
          weight: { type: "measured", kg: 0.35 },
        },
        layers: [
          {
            type: "coat",
            order: 1,
            faces: ["side"],
            color: "#ffffff",
            image: {
              id: "mug-print",
              chart: "cylinder",
              scaleMeters: options.scaleMeters,
              offsetMeters: options.offsetMeters,
              band: options.band,
            },
          },
        ],
        ports: {},
      },
    },
  };
}

function triangleCountOf(mesh: THREE.Mesh): number {
  const index = mesh.geometry.getIndex();
  if (index !== null) return index.count / 3;
  return mesh.geometry.getAttribute("position").count / 3;
}

describe("Render #8822 drawing groups, band clipping and in-place applyLook", (): void => {
  test("Consume real Compiler signpost and mug-band models automatically without caller options, single metric texture scaling, band clipping and segment/mirror stability", (): void => {
    const execs: string[] = [];
    const countExec = (name: string): number =>
      execs.filter((n: string): boolean => n === name).length;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") execs.push(name);
      },
    });

    // 1. Public Signpost path through Compiler parts.appearance + model.product(scene) -> Render (NO options.drawingGroups!).
    const spec: IAutoMoviePartModel = signModel("painted-sign", {
      redColor: "#cc2222",
      blueColor: "#2244cc",
      imageScale: [0.2, 0.1],
      imageOffset: [0.01, 0.02],
      band: [0.02, 0.08],
    });
    assert.ok(compiler.parts.replace([spec]).success);

    const signRef = { type: "reference" as const, target: "part-model" as const, id: "painted-sign" };
    const appearanceRes = compiler.parts.appearance("painted-sign");
    const sceneRes = compiler.model.product(signRef, { type: "scene" });
    assert.ok(appearanceRes.success, JSON.stringify(appearanceRes.success ? null : appearanceRes.errors));
    assert.ok(sceneRes.success, JSON.stringify(sceneRes.success ? null : sceneRes.errors));
    assert.deepEqual(sceneRes.value, appearanceRes.value);
    const model: IAutoMovieModel = appearanceRes.value;
    const drawingGroups = model.drawingGroups ?? [];
    assert.ok(
      drawingGroups.length >= 4,
      `expected Compiler to attach red, blue, front, and base drawingGroups; got ${drawingGroups.length}`,
    );

    const solidsRes = compiler.model.product(signRef, { type: "solids" });
    assert.ok(solidsRes.success);
    const nonEmptySolidParts = Object.entries(solidsRes.value).filter(
      ([, shapes]) => shapes.length > 0,
    );
    // Only the primary chunk carries the physical solid; secondary drawnOnly chunks add zero duplicate solids.
    assert.equal(nonEmptySolidParts.length, 1);

    const resolvedTextures: THREE.Texture[] = [];
    const resolveTexture = (): THREE.Texture => {
      const tex: THREE.Texture = new THREE.Texture();
      resolvedTextures.push(tex);
      return tex;
    };

    // Prepare WITHOUT options.drawingGroups — automatic adoption directly from Compiler's IAutoMovieModel.
    const prepared = AutoMovieRenderPreparedModel.prepare(model, resolveTexture);
    const instance = prepared.instantiate();
    // Also verify single-placement public consumer AutoMovieRenderSceneLayout.buildModel adopts automatically.
    const builtSingle = AutoMovieRenderSceneLayout.buildModel(model, resolveTexture);
    try {
      assert.equal(instance.model.parts.size, model.parts.length);
      assert.equal(builtSingle.parts.size, model.parts.length);
      // Zero spurious self-overlap draw faults between disjoint chunks of the same logical sign.
      assert.deepEqual(
        readDrawFaults(instance.model.object).filter(({ code }): boolean => code === "part-overlap"),
        [],
      );
      assert.deepEqual(
        readDrawFaults(builtSingle.object).filter(({ code }): boolean => code === "part-overlap"),
        [],
      );

      const redGroup = drawingGroups.find(({ zoneId }): boolean => zoneId === "zone-red");
      const blueGroup = drawingGroups.find(({ zoneId }): boolean => zoneId === "zone-blue");
      const frontGroup = drawingGroups.find(({ face }): boolean => face === "front");
      const baseGroup = drawingGroups.find(({ face }): boolean => face === null);
      assert.ok(redGroup && blueGroup && frontGroup && baseGroup);

      const redMesh = instance.model.parts.get(redGroup.partId);
      const blueMesh = instance.model.parts.get(blueGroup.partId);
      const frontMesh = instance.model.parts.get(frontGroup.partId);
      const baseMesh = instance.model.parts.get(baseGroup.partId);
      assert.ok(
        redMesh !== undefined && isMesh(redMesh) &&
          blueMesh !== undefined && isMesh(blueMesh) &&
          frontMesh !== undefined && isMesh(frontMesh) &&
          baseMesh !== undefined && isMesh(baseMesh),
      );

      // Total triangles across disjoint chunks equal one closed 4-sided box prism (12 triangles).
      const totalTris: number =
        triangleCountOf(redMesh) +
        triangleCountOf(blueMesh) +
        triangleCountOf(frontMesh) +
        triangleCountOf(baseMesh);
      assert.equal(totalTris, 12);

      // Distinct Three materials actually assigned to red side, blue side, printed front, and unaffected base/back cap.
      const redMat = redMesh.material as THREE.MeshPhysicalMaterial;
      const blueMat = blueMesh.material as THREE.MeshPhysicalMaterial;
      const frontMat = frontMesh.material as THREE.MeshPhysicalMaterial;
      const baseMat = baseMesh.material as THREE.MeshPhysicalMaterial;
      assert.notEqual(redMat, blueMat);
      assert.notEqual(redMat, baseMat);
      assert.notEqual(blueMat, baseMat);
      assert.notEqual(frontMat, baseMat);
      assert.ok(redMat.color.r > redMat.color.b * 4, "red zone actually red");
      assert.ok(blueMat.color.b > blueMat.color.r * 4, "blue zone actually blue");
      assert.ok(baseMat.color.r > 0.4 && baseMat.color.g > 0.4, "unaffected cap keeps warm base wood");

      // Single texture scaling: raw mesh UVs stay in surface metres (not pre-divided by scaleMeters),
      // while baseColorTexture.transform carries reciprocal metres-per-repeat and negative metric offset once.
      const frontUv = readBufferAttribute(frontMesh.geometry, "uv");
      let maxRawU: number = -Infinity;
      let maxRawV: number = -Infinity;
      for (let i: number = 0; i < frontUv.count; ++i) {
        if (frontUv.getX(i) > maxRawU) maxRawU = frontUv.getX(i);
        if (frontUv.getY(i) > maxRawV) maxRawV = frontUv.getY(i);
      }
      assert.ok(Math.abs(maxRawU - 0.2) < 1e-5, `expected raw surface-metre max U=0.2, got ${maxRawU}`);
      assert.ok(Math.abs(maxRawV - 0.1) < 1e-5, `expected raw surface-metre max V=0.1, got ${maxRawV}`);

      assert.ok(frontMat.map !== null);
      assert.ok(Math.abs(frontMat.map.repeat.x - 5) < 1e-6); // 1 / 0.2
      assert.ok(Math.abs(frontMat.map.repeat.y - 10) < 1e-6); // 1 / 0.1
      assert.ok(Math.abs(frontMat.map.offset.x - -0.05) < 1e-6); // -0.01 / 0.2
      assert.ok(Math.abs(frontMat.map.offset.y - -0.2) < 1e-6); // -0.02 / 0.1
      assert.ok(Math.abs(frontMat.map.rotation - (15 * Math.PI) / 180) < 1e-6);
      assert.equal(frontMat.map.colorSpace, THREE.SRGBColorSpace);

      // Automatic band clipping attached strictly to front band material on both prepared and buildModel paths.
      assert.deepEqual(frontMat.userData.automovieBand, [0.02, 0.08]);
      assert.equal(redMat.userData.automovieBand, undefined);
      assert.equal(baseMat.userData.automovieBand, undefined);
      assert.deepEqual(frontMesh.userData.automovieDrawingGroup, frontGroup);
      const singleFrontMesh = builtSingle.parts.get(frontGroup.partId)!;
      assert.ok(isMesh(singleFrontMesh));
      assert.deepEqual(
        (singleFrontMesh.material as THREE.MeshPhysicalMaterial).userData.automovieBand,
        [0.02, 0.08],
      );

      // Compile front material's shader patch and verify mapSample is gated by uAutomovieBand (not edge-clamped smear).
      const shader = {
        uniforms: {} as Record<string, THREE.IUniform>,
        vertexShader: [
          "#include <common>",
          "void main() {",
          "#include <uv_vertex>",
          "}",
        ].join("\n"),
        fragmentShader: [
          "#include <common>",
          "void main() {",
          "#include <map_fragment>",
          "}",
        ].join("\n"),
      };
      frontMat.onBeforeCompile(
        shader as unknown as THREE.WebGLProgramParametersWithUniforms,
        {} as THREE.WebGLRenderer,
      );
      const bandUniform = shader.uniforms.uAutomovieBand?.value as THREE.Vector2 | undefined;
      assert.ok(bandUniform instanceof THREE.Vector2);
      assert.equal(bandUniform.x, 0.02);
      assert.equal(bandUniform.y, 0.08);
      assert.ok(shader.vertexShader.includes("vAutomovieBandV = uv.y;"));
      assert.ok(
        shader.fragmentShader.includes(
          "step( uAutomovieBand.x, vAutomovieBandV ) * step( vAutomovieBandV, uAutomovieBand.y )",
        ),
      );

      // Invalid band interval reports warning fault without throwing.
      const badBandMat = new THREE.MeshStandardMaterial();
      try {
        applyBandClippingShading(badBandMat, [0.08, 0.02]);
        assert.ok(
          readDrawFaults(badBandMat).some(({ code }): boolean => code === "band-invalid"),
        );
      } finally {
        badBandMat.dispose();
      }
    } finally {
      AutoMovieRenderSceneResource.createSubtreeRetirement(builtSingle.object)();
      instance.dispose();
      prepared.dispose();
    }

    // 2. Segment insertion before painted key + mirroring through real Compiler -> Render (NO options).
    for (const variant of [
      signModel("sign-inserted", { insertBeforeRed: true, redColor: "#cc2222", blueColor: "#2244cc" }),
      signModel("sign-mirrored", { mirror: "x", redColor: "#cc2222", blueColor: "#2244cc" }),
    ]) {
      assert.ok(compiler.parts.replace([variant]).success);
      const varApp = compiler.parts.appearance(variant.id);
      assert.ok(varApp.success);
      const varGroups = varApp.value.drawingGroups ?? [];
      const prepVar = AutoMovieRenderPreparedModel.prepare(varApp.value);
      const instVar = prepVar.instantiate();
      try {
        const rGrp = varGroups.find(({ zoneId }): boolean => zoneId === "zone-red");
        const bGrp = varGroups.find(({ zoneId }): boolean => zoneId === "zone-blue");
        const baseGrp = varGroups.find(({ face }): boolean => face === null);
        assert.ok(rGrp && bGrp && baseGrp);
        const rMesh = instVar.model.parts.get(rGrp.partId);
        const bMesh = instVar.model.parts.get(bGrp.partId);
        const cMesh = instVar.model.parts.get(baseGrp.partId);
        assert.ok(
          rMesh && isMesh(rMesh) && bMesh && isMesh(bMesh) && cMesh && isMesh(cMesh),
        );
        const rMat = rMesh.material as THREE.MeshPhysicalMaterial;
        const bMat = bMesh.material as THREE.MeshPhysicalMaterial;
        const cMat = cMesh.material as THREE.MeshPhysicalMaterial;
        assert.ok(rMat.color.r > rMat.color.b * 4);
        assert.ok(bMat.color.b > bMat.color.r * 4);
        assert.notEqual(rMat, cMat);
        assert.notEqual(bMat, cMat);
      } finally {
        instVar.dispose();
        prepVar.dispose();
      }
    }

    // 3. Public Mug-Band path through real Compiler + Geometry 4891421c9ec cylinder chart -> Render (NO options).
    const radius: number = 0.04;
    const height: number = 0.1;
    const circumference: number = 2 * Math.PI * radius;
    const mug1: IAutoMoviePartModel = mugModel({
      radius,
      height,
      scaleMeters: [circumference, 0.06],
      offsetMeters: [0, 0.02],
      band: [0.02, 0.08],
    });
    execs.length = 0;
    assert.ok(compiler.parts.replace([mug1]).success);
    const mugApp1 = compiler.parts.appearance("ceramic-mug");
    assert.ok(mugApp1.success, JSON.stringify(mugApp1.success ? null : mugApp1.errors));
    assert.equal(countExec("partModel.compile"), 1);
    const mugGroups = mugApp1.value.drawingGroups ?? [];
    const sideGroup = mugGroups.find(({ face }): boolean => face === "side");
    const capGroup = mugGroups.find(({ face }): boolean => face === null);
    assert.ok(sideGroup !== undefined && capGroup !== undefined);

    const mugPrep = AutoMovieRenderPreparedModel.prepare(mugApp1.value, resolveTexture);
    const mugInst = mugPrep.instantiate();
    try {
      const sideMesh = mugInst.model.parts.get(sideGroup.partId);
      const capMesh = mugInst.model.parts.get(capGroup.partId);
      assert.ok(sideMesh !== undefined && isMesh(sideMesh) && capMesh !== undefined && isMesh(capMesh));

      // Verify unwrapped surface-metre cylinder UVs (u in [0, 2*pi*R], v in [0, height], seam-duplicated U endpoints).
      const uvAttr = readBufferAttribute(sideMesh.geometry, "uv");
      const posAttr = readBufferAttribute(sideMesh.geometry, "position");
      const normAttr = readBufferAttribute(sideMesh.geometry, "normal");
      let minU: number = Infinity;
      let maxU: number = -Infinity;
      let minV: number = Infinity;
      let maxV: number = -Infinity;
      let seamZeroIdx: number = -1;
      let seamFullIdx: number = -1;
      for (let i: number = 0; i < uvAttr.count; ++i) {
        const u: number = uvAttr.getX(i);
        const v: number = uvAttr.getY(i);
        if (u < minU) minU = u;
        if (u > maxU) maxU = u;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
        if (Math.abs(u) < 1e-5 && Math.abs(v) < 1e-5) seamZeroIdx = i;
        if (Math.abs(u - circumference) < 1e-4 && Math.abs(v) < 1e-5) seamFullIdx = i;
      }
      assert.ok(Math.abs(minU) < 1e-5 && Math.abs(maxU - circumference) < 1e-4);
      assert.ok(Math.abs(minV) < 1e-5 && Math.abs(maxV - height) < 1e-5);
      assert.ok(seamZeroIdx >= 0 && seamFullIdx >= 0 && seamZeroIdx !== seamFullIdx);
      assert.ok(Math.abs(posAttr.getX(seamZeroIdx) - posAttr.getX(seamFullIdx)) < 1e-5);
      assert.ok(Math.abs(normAttr.getX(seamZeroIdx) - normAttr.getX(seamFullIdx)) < 1e-5);
      assert.ok(Math.abs(normAttr.getZ(seamZeroIdx) - normAttr.getZ(seamFullIdx)) < 1e-5);

      // Single texture scaling + automatic band clipping on side only (unaffected caps have no band).
      const sideMat = sideMesh.material as THREE.MeshPhysicalMaterial;
      const capMat = capMesh.material as THREE.MeshPhysicalMaterial;
      assert.deepEqual(sideMat.userData.automovieBand, [0.02, 0.08]);
      assert.equal(capMat.userData.automovieBand, undefined);
      assert.ok(sideMat.map !== null);
      assert.ok(Math.abs(sideMat.map.repeat.x - 1 / circumference) < 1e-6);
      assert.ok(Math.abs(sideMat.map.repeat.y - 1 / 0.06) < 1e-6);
      assert.ok(Math.abs(sideMat.map.offset.y - -0.02 / 0.06) < 1e-6);

      // Appearance edit of mug scaleMeters, offsetMeters and band: ZERO Compiler reassembly, ZERO UV/position rebuild!
      const sideGeoBefore = sideMesh.geometry;
      const posVerBefore: number = posAttr.version;
      const uvVerBefore: number = uvAttr.version;
      const uvSnapshot: Float32Array = Float32Array.from(uvAttr.array as Float32Array);
      execs.length = 0;
      const mug2: IAutoMoviePartModel = mugModel({
        radius,
        height,
        scaleMeters: [circumference, 0.04],
        offsetMeters: [0, 0.03],
        band: [0.03, 0.07],
      });
      assert.ok(compiler.parts.replace([mug2]).success);
      const mugApp2 = compiler.parts.appearance("ceramic-mug");
      assert.ok(mugApp2.success);
      assert.equal(countExec("partModel.compile"), 0);
      assert.equal(countExec("partModel.forms"), 0);

      let mugDiag: IAutoMovieRenderLookDiagnostics | undefined;
      mugInst.applyLook({
        model: mugApp2.value,
        onDiagnostics: (d): void => {
          mugDiag = d;
        },
      });
      assert.ok(mugDiag !== undefined);
      assert.equal(mugDiag.positionUploads, 0);
      assert.equal(mugDiag.materialsBuilt, 1);
      assert.equal(mugDiag.meshesUpdated, 1);
      assert.equal(mugDiag.materialsReused, mugApp2.value.parts.length - 1);
      assert.equal(sideMesh.geometry, sideGeoBefore);
      assert.equal(readBufferAttribute(sideMesh.geometry, "position").version, posVerBefore);
      assert.equal(readBufferAttribute(sideMesh.geometry, "uv").version, uvVerBefore);
      assert.deepEqual(
        Array.from(readBufferAttribute(sideMesh.geometry, "uv").array as Float32Array),
        Array.from(uvSnapshot),
      );
      assert.equal(capMesh.material, capMat);
      const sideMat2 = sideMesh.material as THREE.MeshPhysicalMaterial;
      assert.deepEqual(sideMat2.userData.automovieBand, [0.03, 0.07]);
      assert.ok(sideMat2.map !== null);
      assert.ok(Math.abs(sideMat2.map.repeat.y - 1 / 0.04) < 1e-6);
      assert.ok(Math.abs(sideMat2.map.offset.y - -0.03 / 0.04) < 1e-6);

      // Positive control: physical radius edit DOES trigger Compiler reassembly.
      execs.length = 0;
      assert.ok(
        compiler.parts.replace([
          mugModel({
            radius: 0.045,
            height,
            scaleMeters: [2 * Math.PI * 0.045, 0.04],
            offsetMeters: [0, 0.03],
            band: [0.03, 0.07],
          }),
        ]).success,
      );
      assert.ok(compiler.parts.appearance("ceramic-mug").success);
      assert.equal(countExec("partModel.compile"), 1);
    } finally {
      mugInst.dispose();
      mugPrep.dispose();
      for (const tex of resolvedTextures) tex.dispose();
    }
  });

  test("Update only changed signpost zone material and band via applyLook through real Compiler with zero reassembly, zero UV/position uploads, O(changed) work at N and 2N, sibling isolation and undo", (): void => {
    for (const extraCount of [8, 16]) {
      const execs: string[] = [];
      const countExec = (name: string): number =>
        execs.filter((n: string): boolean => n === name).length;
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") execs.push(name);
        },
      });
      const baseSpec = signModel("sign-n", {
        redColor: "#cc2222",
        blueColor: "#2244cc",
        imageScale: [0.2, 0.1],
        imageOffset: [0.01, 0.02],
        band: [0.02, 0.08],
        extraBoxCount: extraCount,
      });
      assert.ok(compiler.parts.replace([baseSpec]).success);
      const app1 = compiler.parts.appearance("sign-n");
      assert.ok(app1.success);
      assert.equal(countExec("partModel.compile"), 1);
      const groups1 = app1.value.drawingGroups ?? [];

      const textures: THREE.Texture[] = [];
      const resolveTexture = (): THREE.Texture => {
        const t = new THREE.Texture();
        textures.push(t);
        return t;
      };
      // Automatic adoption from Compiler's IAutoMovieModel (NO options.drawingGroups!).
      const prepared = AutoMovieRenderPreparedModel.prepare(app1.value, resolveTexture);
      const instance = prepared.instantiate();
      const sibling = prepared.instantiate();
      try {
        const redGroup = groups1.find(({ zoneId }): boolean => zoneId === "zone-red")!;
        const blueGroup = groups1.find(({ zoneId }): boolean => zoneId === "zone-blue")!;
        const frontGroup = groups1.find(({ face }): boolean => face === "front")!;
        const redMesh = instance.model.parts.get(redGroup.partId)! as THREE.Mesh;
        const blueMesh = instance.model.parts.get(blueGroup.partId)! as THREE.Mesh;
        const frontMesh = instance.model.parts.get(frontGroup.partId)! as THREE.Mesh;
        const siblingRedMesh = sibling.model.parts.get(redGroup.partId)! as THREE.Mesh;

        // Snapshot geometry identity, position versions & UV versions across every mounted mesh.
        const initialGeos = new Map<string, THREE.BufferGeometry>();
        const initialPosVersions = new Map<string, number>();
        const initialUvVersions = new Map<string, number>();
        for (const [id, node] of instance.model.parts) {
          if (!isMesh(node)) continue;
          initialGeos.set(id, node.geometry);
          initialPosVersions.set(id, readBufferAttribute(node.geometry, "position").version);
          if (node.geometry.hasAttribute("uv"))
            initialUvVersions.set(id, readBufferAttribute(node.geometry, "uv").version);
        }
        const initialBlueMat = blueMesh.material;
        const initialFrontMat = frontMesh.material;
        const initialSiblingRedMat = siblingRedMesh.material;

        // 1. Change ONLY zone-red swatch (#cc2222 -> #22cc44): ZERO Compiler reassembly, 0 position/UV uploads, O(1) material build.
        execs.length = 0;
        const greenSpec = signModel("sign-n", {
          redColor: "#22cc44",
          blueColor: "#2244cc",
          imageScale: [0.2, 0.1],
          imageOffset: [0.01, 0.02],
          band: [0.02, 0.08],
          extraBoxCount: extraCount,
        });
        assert.ok(compiler.parts.replace([greenSpec]).success);
        const app2 = compiler.parts.appearance("sign-n");
        assert.ok(app2.success);
        assert.equal(countExec("partModel.compile"), 0);
        assert.equal(countExec("partModel.forms"), 0);
        assert.equal(countExec("partModel.bodyMass"), 0);

        let diag1: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: app2.value,
          onDiagnostics: (d): void => {
            diag1 = d;
          },
        });
        assert.ok(diag1 !== undefined);
        assert.equal(diag1.positionUploads, 0);
        assert.equal(diag1.materialsBuilt, 1);
        assert.equal(diag1.meshesUpdated, 1);
        assert.equal(diag1.materialsReused, app2.value.parts.length - 1);
        assert.equal(diag1.materialsDisposed, 0); // prior was shared template material, never disposed
        assert.equal(diag1.bandClippedParts, 1);

        const updatedRedMat = redMesh.material as THREE.MeshPhysicalMaterial;
        assert.ok(updatedRedMat.color.g > updatedRedMat.color.r * 4);
        assert.equal(blueMesh.material, initialBlueMat);
        assert.equal(frontMesh.material, initialFrontMat);
        assert.equal(siblingRedMesh.material, initialSiblingRedMat);

        for (const [id, node] of instance.model.parts) {
          if (!isMesh(node)) continue;
          assert.equal(node.geometry, initialGeos.get(id));
          assert.equal(
            readBufferAttribute(node.geometry, "position").version,
            initialPosVersions.get(id),
          );
          if (initialUvVersions.has(id))
            assert.equal(
              readBufferAttribute(node.geometry, "uv").version,
              initialUvVersions.get(id),
            );
        }

        // 2. Second edit on zone-red (#22cc44 -> #ccaa11): ZERO reassembly, disposes retired instance-owned green material.
        execs.length = 0;
        const goldSpec = signModel("sign-n", {
          redColor: "#ccaa11",
          blueColor: "#2244cc",
          imageScale: [0.2, 0.1],
          imageOffset: [0.01, 0.02],
          band: [0.02, 0.08],
          extraBoxCount: extraCount,
        });
        assert.ok(compiler.parts.replace([goldSpec]).success);
        const app3 = compiler.parts.appearance("sign-n");
        assert.ok(app3.success);
        assert.equal(countExec("partModel.compile"), 0);
        let diag2: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: app3.value,
          onDiagnostics: (d): void => {
            diag2 = d;
          },
        });
        assert.ok(diag2 !== undefined);
        assert.equal(diag2.positionUploads, 0);
        assert.equal(diag2.materialsBuilt, 1);
        assert.equal(diag2.materialsDisposed, 1);
        assert.equal(diag2.materialsReused, app3.value.parts.length - 1);

        // 3. Band & image-scale edit on front face via Compiler (NO drawingGroups option!): ZERO reassembly, ZERO UV rebuild.
        execs.length = 0;
        const bandSpec = signModel("sign-n", {
          redColor: "#ccaa11",
          blueColor: "#2244cc",
          imageScale: [0.4, 0.05],
          imageOffset: [0.01, 0.02],
          band: [0.03, 0.07],
          extraBoxCount: extraCount,
        });
        assert.ok(compiler.parts.replace([bandSpec]).success);
        const appBand = compiler.parts.appearance("sign-n");
        assert.ok(appBand.success);
        assert.equal(countExec("partModel.compile"), 0);
        assert.equal(countExec("partModel.forms"), 0);
        let diag3: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: appBand.value,
          onDiagnostics: (d): void => {
            diag3 = d;
          },
        });
        assert.ok(diag3 !== undefined);
        assert.equal(diag3.positionUploads, 0);
        assert.equal(diag3.materialsBuilt, 1);
        assert.equal(diag3.meshesUpdated, 1);
        assert.equal(diag3.materialsReused, appBand.value.parts.length - 1);
        const updatedFrontMat = frontMesh.material as THREE.MeshPhysicalMaterial;
        assert.deepEqual(updatedFrontMat.userData.automovieBand, [0.03, 0.07]);
        assert.ok(updatedFrontMat.map !== null);
        assert.ok(Math.abs(updatedFrontMat.map.repeat.x - 2.5) < 1e-6); // 1 / 0.4
        assert.ok(Math.abs(updatedFrontMat.map.repeat.y - 20) < 1e-6); // 1 / 0.05

        // 4. Undo back to baseSpec via Compiler restores exact colors, band and texture scale with 0 reassembly & 0 position uploads.
        execs.length = 0;
        assert.ok(compiler.parts.replace([baseSpec]).success);
        const appUndo = compiler.parts.appearance("sign-n");
        assert.ok(appUndo.success);
        assert.equal(countExec("partModel.compile"), 0);
        let diagUndo: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: appUndo.value,
          onDiagnostics: (d): void => {
            diagUndo = d;
          },
        });
        assert.ok(diagUndo !== undefined);
        assert.equal(diagUndo.positionUploads, 0);
        assert.equal(diagUndo.meshesUpdated, 2); // zone-red + front band restored
        assert.equal(diagUndo.materialsDisposed, 2);
        const restoredRedMat = redMesh.material as THREE.MeshPhysicalMaterial;
        assert.ok(
          Math.abs(
            restoredRedMat.color.r -
              (initialSiblingRedMat as THREE.MeshPhysicalMaterial).color.r,
          ) < 1e-6,
        );
        assert.deepEqual(
          (frontMesh.material as THREE.MeshPhysicalMaterial).userData.automovieBand,
          [0.02, 0.08],
        );

        // 5. Missing part id records look-part-missing fault without corrupting valid parts.
        instance.applyLook({
          model: {
            ...appUndo.value,
            parts: [
              ...appUndo.value.parts,
              {
                ...appUndo.value.parts[0]!,
                id: "nonexistent-part",
              },
            ],
          },
        });
        assert.ok(
          readDrawFaults(instance.model.object).some(
            ({ code, about }): boolean =>
              code === "look-part-missing" && about === "nonexistent-part",
          ),
        );

        // 6. Positive control: changing structural extrusion depth DOES re-assemble in Compiler.
        execs.length = 0;
        assert.ok(
          compiler.parts.replace([
            signModel("sign-n", {
              redColor: "#cc2222",
              blueColor: "#2244cc",
              depth: 0.06,
              imageScale: [0.2, 0.1],
              imageOffset: [0.01, 0.02],
              band: [0.02, 0.08],
              extraBoxCount: extraCount,
            }),
          ]).success,
        );
        assert.ok(compiler.parts.appearance("sign-n").success);
        assert.equal(countExec("partModel.compile"), 1);
      } finally {
        instance.dispose();
        sibling.dispose();
        prepared.dispose();
        for (const t of textures) t.dispose();
      }
    }
  });
});
