import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderPreparedModel } from "../../scene/mesh/AutoMovieRenderPreparedModel";
import type { IAutoMovieRenderDrawingGroup } from "../../scene/mesh/IAutoMovieRenderDrawingGroup";
import type { IAutoMovieRenderLookDiagnostics } from "../../scene/mesh/IAutoMovieRenderLookDiagnostics";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { applyBandClippingShading } from "../surface-shaders/applyBandClippingShading";
import { isMesh } from "../three-kinds/isMesh";
import { readBufferAttribute } from "./readBufferAttribute";

function keyedSignLeaf(options: {
  readonly redColor?: string;
  readonly blueColor?: string;
  readonly insertBeforeRed?: boolean;
  readonly imageScale?: readonly [number, number];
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
        depth: 0.04,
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
                offsetMeters: [0.01, 0.02],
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
      part: keyedSignLeaf(options),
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
  // Attach sign port and chain N unrelated boxes so they stay disjoint in space.
  uses.sign = {
    part: {
      ...keyedSignLeaf(options),
      ports: {
        mount: { frame: { xyz: [0.5, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    },
    ...(options.mirror !== undefined ? { mirror: options.mirror } : {}),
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

function triangleCountOf(mesh: THREE.Mesh): number {
  const index = mesh.geometry.getIndex();
  if (index !== null) return index.count / 3;
  return mesh.geometry.getAttribute("position").count / 3;
}

describe("Render #8822 drawing groups, band clipping and in-place applyLook", (): void => {
  test("Consume disjoint drawnOnly chunks, metric texture transforms, band clipping via provenance and segment/mirror stability without duplicate solids", (): void => {
    const spec: IAutoMoviePartModel = signModel("painted-sign", {
      redColor: "#cc2222",
      blueColor: "#2244cc",
      imageScale: [0.2, 0.1],
      band: [0.02, 0.08],
    });

    // Compile via Geometry assemblePart (real #8822 producer of disjoint chunks + drawingGroups).
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: spec.id,
      root: spec.root,
    });
    assert.ok(assembled.success, JSON.stringify(assembled.success ? null : assembled.errors));
    const model: IAutoMovieModel = assembled.value.scene;
    const drawingGroups: readonly IAutoMovieRenderDrawingGroup[] =
      assembled.value.drawingGroups ?? [];
    assert.ok(drawingGroups.length >= 4, `expected red, blue, front, and base chunks; got ${drawingGroups.length}`);

    const nonEmptySolidParts = Object.entries(assembled.value.solids).filter(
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

    const prepared = AutoMovieRenderPreparedModel.prepare(model, resolveTexture, {
      drawingGroups,
    });
    const instance = prepared.instantiate();
    try {
      // Exact 1:1 mesh count with compiled disjoint chunks (zero redundant meshes).
      assert.equal(instance.model.parts.size, model.parts.length);
      // Zero spurious self-overlap draw faults between disjoint chunks of the same logical sign.
      const overlaps = readDrawFaults(instance.model.object).filter(
        ({ code }): boolean => code === "part-overlap",
      );
      assert.deepEqual(overlaps, []);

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

      // Metric texture transform (reciprocal metres per repeat, offset, rotation) applied onto front map.
      assert.ok(frontMat.map !== null);
      assert.ok(Math.abs(frontMat.map.repeat.x - 5) < 1e-6); // 1 / 0.2
      assert.ok(Math.abs(frontMat.map.repeat.y - 10) < 1e-6); // 1 / 0.1
      assert.ok(Math.abs(frontMat.map.offset.x - 0.05) < 1e-6); // 0.01 / 0.2
      assert.ok(Math.abs(frontMat.map.offset.y - 0.2) < 1e-6); // 0.02 / 0.1
      assert.ok(Math.abs(frontMat.map.rotation - (15 * Math.PI) / 180) < 1e-6);
      assert.equal(frontMat.map.colorSpace, THREE.SRGBColorSpace);

      // Band clipping provenance attached strictly to the front band material, never leaking to red/blue/base.
      assert.deepEqual(frontMat.userData.automovieBand, [0.02, 0.08]);
      assert.equal(redMat.userData.automovieBand, undefined);
      assert.equal(baseMat.userData.automovieBand, undefined);
      assert.deepEqual(frontMesh.userData.automovieDrawingGroup, frontGroup);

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
      instance.dispose();
      prepared.dispose();
      for (const tex of resolvedTextures) tex.dispose();
    }

    // Segment insertion before painted segment + mirroring still binds red/blue materials to their keyed faces cleanly.
    for (const variant of [
      signModel("sign-inserted", { insertBeforeRed: true, redColor: "#cc2222", blueColor: "#2244cc" }),
      signModel("sign-mirrored", { mirror: "x", redColor: "#cc2222", blueColor: "#2244cc" }),
    ]) {
      const assembledVar = AutoMovieGeometryModel.assemblePart({
        id: variant.id,
        root: variant.root,
      });
      assert.ok(assembledVar.success);
      const varGroups = assembledVar.value.drawingGroups ?? [];
      const prepVar = AutoMovieRenderPreparedModel.prepare(assembledVar.value.scene, undefined, {
        drawingGroups: varGroups,
      });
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

    // Cylindrical mug wall with unwrapped surface-metres chart (R * deltaTheta, y - y0)
    // from +X toward +Z, seam-duplicated vertices at theta=0 and theta=2*pi with matching normals,
    // reciprocal metres-per-repeat texture transform, and clipped height band [0.02, 0.08].
    const radius: number = 0.04;
    const height: number = 0.1;
    const segs: number = 16;
    const mugPositions: number[] = [];
    const mugNormals: number[] = [];
    const mugUvs: number[] = [];
    const mugIndices: number[] = [];
    for (let i: number = 0; i <= segs; ++i) {
      const theta: number = (i / segs) * 2 * Math.PI;
      const nx: number = Math.cos(theta);
      const nz: number = Math.sin(theta);
      const uMeters: number = radius * theta;
      mugPositions.push(radius * nx, 0, radius * nz);
      mugNormals.push(nx, 0, nz);
      mugUvs.push(uMeters, 0);
      mugPositions.push(radius * nx, height, radius * nz);
      mugNormals.push(nx, 0, nz);
      mugUvs.push(uMeters, height);
    }
    for (let i: number = 0; i < segs; ++i) {
      const a: number = 2 * i;
      const b: number = a + 1;
      const c: number = a + 2;
      const d: number = a + 3;
      mugIndices.push(a, c, d, a, d, b);
    }
    const circumference: number = 2 * Math.PI * radius;
    const mugModel: IAutoMovieModel = {
      id: "mug",
      name: "mug",
      origin: "generated",
      body: null,
      asset: null,
      materials: [
        {
          id: "mug-band-mat",
          name: "mug-band-mat",
          baseColor: { r: 0.9, g: 0.9, b: 0.88, a: 1, hex: "#e6e6e0" },
          metallic: 0,
          roughness: 0.35,
          emissive: null,
          opacity: 1,
          baseColorTexture: {
            asset: "mug-print",
            texCoord: 0,
            coordinateSource: "surface-metres",
            colorSpace: "srgb",
            transform: {
              scale: { x: 1 / circumference, y: 1 / 0.06 },
              offset: { x: 0, y: -0.02 / 0.06 },
              rotationDeg: 0,
            },
          },
        },
      ],
      parts: [
        {
          id: "mug#wall",
          name: "mug",
          attachedBone: null,
          transform: null,
          material: "mug-band-mat",
          geometry: {
            type: "mesh",
            mesh: {
              positions: mugPositions,
              normals: mugNormals,
              uvs: mugUvs,
              indices: mugIndices,
              skin: null,
            },
          },
        },
      ],
    };
    const mugGroups: readonly IAutoMovieRenderDrawingGroup[] = [
      {
        partId: "mug#wall",
        occurrence: ["mug"],
        face: "side",
        material: "mug-band-mat",
        band: [0.02, 0.08],
      },
    ];
    const mugTex: THREE.Texture = new THREE.Texture();
    const mugPrep = AutoMovieRenderPreparedModel.prepare(
      mugModel,
      (): THREE.Texture => mugTex,
      { drawingGroups: mugGroups },
    );
    const mugInst = mugPrep.instantiate();
    try {
      const wallMesh = mugInst.model.parts.get("mug#wall")!;
      assert.ok(isMesh(wallMesh));
      const uvAttr = readBufferAttribute(wallMesh.geometry, "uv");
      const normAttr = readBufferAttribute(wallMesh.geometry, "normal");
      // Seam endpoints share position & normal (+X) while carrying distinct unwrapped U (0 vs 2*pi*R).
      assert.ok(Math.abs(uvAttr.getX(0) - 0) < 1e-6);
      assert.ok(Math.abs(uvAttr.getX(2 * segs) - circumference) < 1e-5);
      assert.ok(Math.abs(normAttr.getX(0) - normAttr.getX(2 * segs)) < 1e-6);
      assert.ok(Math.abs(normAttr.getZ(0) - normAttr.getZ(2 * segs)) < 1e-6);
      // Unwrapped +X toward +Z at theta = pi/2 gives U = R * pi/2.
      assert.ok(Math.abs(uvAttr.getX(2 * (segs / 4)) - radius * (Math.PI / 2)) < 1e-5);
      const wallMat = wallMesh.material as THREE.MeshPhysicalMaterial;
      assert.deepEqual(wallMat.userData.automovieBand, [0.02, 0.08]);
      assert.ok(wallMat.map !== null);
      assert.ok(Math.abs(wallMat.map.repeat.x - 1 / circumference) < 1e-6);
      assert.ok(Math.abs(wallMat.map.repeat.y - 1 / 0.06) < 1e-6);
    } finally {
      mugInst.dispose();
      mugPrep.dispose();
      mugTex.dispose();
    }
  });

  test("Update only changed zone material and band via applyLook with zero position uploads, O(changed) work at N and 2N, sibling isolation and undo", (): void => {
    for (const extraCount of [8, 16]) {
      const baseSpec = signModel("sign-n", {
        redColor: "#cc2222",
        blueColor: "#2244cc",
        imageScale: [0.2, 0.1],
        band: [0.02, 0.08],
        extraBoxCount: extraCount,
      });
      const asm1 = AutoMovieGeometryModel.assemblePart({ id: baseSpec.id, root: baseSpec.root });
      assert.ok(asm1.success);
      const groups1: readonly IAutoMovieRenderDrawingGroup[] = asm1.value.drawingGroups ?? [];

      const textures: THREE.Texture[] = [];
      const resolveTexture = (): THREE.Texture => {
        const t = new THREE.Texture();
        textures.push(t);
        return t;
      };
      const prepared = AutoMovieRenderPreparedModel.prepare(asm1.value.scene, resolveTexture, {
        drawingGroups: groups1,
      });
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

        // Snapshot geometry identity & position buffer versions across every mounted mesh.
        const initialGeos = new Map<string, THREE.BufferGeometry>();
        const initialPosVersions = new Map<string, number>();
        for (const [id, node] of instance.model.parts) {
          if (!isMesh(node)) continue;
          initialGeos.set(id, node.geometry);
          initialPosVersions.set(id, readBufferAttribute(node.geometry, "position").version);
        }
        const initialBlueMat = blueMesh.material;
        const initialFrontMat = frontMesh.material;
        const initialSiblingRedMat = siblingRedMesh.material;

        // 1. Change ONLY zone-red swatch color (#cc2222 -> #22cc44): O(1) material build, 0 position uploads.
        const greenSpec = signModel("sign-n", {
          redColor: "#22cc44",
          blueColor: "#2244cc",
          imageScale: [0.2, 0.1],
          band: [0.02, 0.08],
          extraBoxCount: extraCount,
        });
        const asm2 = AutoMovieGeometryModel.assemblePart({ id: greenSpec.id, root: greenSpec.root });
        assert.ok(asm2.success);

        let diag1: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: asm2.value.scene,
          onDiagnostics: (d): void => {
            diag1 = d;
          },
        });
        assert.ok(diag1 !== undefined);
        assert.equal(diag1.positionUploads, 0);
        assert.equal(diag1.materialsBuilt, 1);
        assert.equal(diag1.meshesUpdated, 1);
        assert.equal(diag1.materialsReused, asm2.value.scene.parts.length - 1);
        assert.equal(diag1.materialsDisposed, 0); // prior was shared template material, never disposed
        assert.equal(diag1.bandClippedParts, 1);

        // Verify actual material color changed on zone-red while unaffected blue/front/pegs reused identical refs.
        const updatedRedMat = redMesh.material as THREE.MeshPhysicalMaterial;
        assert.ok(updatedRedMat.color.g > updatedRedMat.color.r * 4);
        assert.equal(blueMesh.material, initialBlueMat);
        assert.equal(frontMesh.material, initialFrontMat);
        assert.equal(siblingRedMesh.material, initialSiblingRedMat);

        // Zero geometry rebuilds and zero position buffer version bumps across all N+4 parts.
        for (const [id, node] of instance.model.parts) {
          if (!isMesh(node)) continue;
          assert.equal(node.geometry, initialGeos.get(id));
          assert.equal(
            readBufferAttribute(node.geometry, "position").version,
            initialPosVersions.get(id),
          );
        }

        // 2. Second edit on zone-red (#22cc44 -> #ccaa11) disposes retired instance-owned green material.
        const goldSpec = signModel("sign-n", {
          redColor: "#ccaa11",
          blueColor: "#2244cc",
          imageScale: [0.2, 0.1],
          band: [0.02, 0.08],
          extraBoxCount: extraCount,
        });
        const asm3 = AutoMovieGeometryModel.assemblePart({ id: goldSpec.id, root: goldSpec.root });
        assert.ok(asm3.success);
        let diag2: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: asm3.value.scene,
          onDiagnostics: (d): void => {
            diag2 = d;
          },
        });
        assert.ok(diag2 !== undefined);
        assert.equal(diag2.positionUploads, 0);
        assert.equal(diag2.materialsBuilt, 1);
        assert.equal(diag2.materialsDisposed, 1);
        assert.equal(diag2.materialsReused, asm3.value.scene.parts.length - 1);

        // 3. Band-only edit on front face updates band uniform cleanly while reusing all other parts.
        const bandGroups2: readonly IAutoMovieRenderDrawingGroup[] = groups1.map((g) =>
          g.face === "front" ? { ...g, band: [0.03, 0.07] as const } : g,
        );
        let diag3: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: asm3.value.scene,
          drawingGroups: bandGroups2,
          onDiagnostics: (d): void => {
            diag3 = d;
          },
        });
        assert.ok(diag3 !== undefined);
        assert.equal(diag3.positionUploads, 0);
        assert.equal(diag3.materialsBuilt, 1);
        assert.equal(diag3.meshesUpdated, 1);
        assert.equal(diag3.materialsReused, asm3.value.scene.parts.length - 1);
        assert.deepEqual(
          (frontMesh.material as THREE.MeshPhysicalMaterial).userData.automovieBand,
          [0.03, 0.07],
        );

        // 4. Undo back to baseSpec + original bands restores exact original colors and band with 0 position uploads.
        let diagUndo: IAutoMovieRenderLookDiagnostics | undefined;
        instance.applyLook({
          model: asm1.value.scene,
          drawingGroups: groups1,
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
            ...asm1.value.scene,
            parts: [
              ...asm1.value.scene.parts,
              {
                ...asm1.value.scene.parts[0]!,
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
      } finally {
        instance.dispose();
        sibling.dispose();
        prepared.dispose();
        for (const t of textures) t.dispose();
      }
    }

    // 6. Live Compiler parts.replace -> parts.appearance whole-part swatch edit via applyLook (0 position uploads).
    using compiler = new AutoMovieCompiler();
    const boxSpec = (color: string): IAutoMoviePartModel => ({
      type: "part-model",
      id: "swatch-box",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
            material: "wood",
            color,
            weight: { type: "measured", kg: 1 },
          },
          ports: {},
        },
      },
    });
    assert.ok(compiler.parts.replace([boxSpec("#cc2222")]).success);
    const compApp1 = compiler.parts.appearance("swatch-box");
    assert.ok(compApp1.success);
    const compPrep = AutoMovieRenderPreparedModel.prepare(compApp1.value);
    const compInst = compPrep.instantiate();
    try {
      const boxMesh = compInst.model.parts.get("swatch-box")! as THREE.Mesh;
      const posVer: number = readBufferAttribute(boxMesh.geometry, "position").version;
      assert.ok(compiler.parts.replace([boxSpec("#22cc44")]).success);
      const compApp2 = compiler.parts.appearance("swatch-box");
      assert.ok(compApp2.success);
      let compDiag: IAutoMovieRenderLookDiagnostics | undefined;
      compInst.applyLook({
        model: compApp2.value,
        onDiagnostics: (d): void => {
          compDiag = d;
        },
      });
      assert.ok(compDiag !== undefined);
      assert.equal(compDiag.positionUploads, 0);
      assert.equal(compDiag.materialsBuilt, 1);
      assert.equal(readBufferAttribute(boxMesh.geometry, "position").version, posVer);
      const nextMat = boxMesh.material as THREE.MeshPhysicalMaterial;
      assert.ok(nextMat.color.g > nextMat.color.r * 4);
    } finally {
      compInst.dispose();
      compPrep.dispose();
    }
  });
});
