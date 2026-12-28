import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderStrandsObject } from "../../scene/mesh/IAutoMovieRenderStrandsObject";
import { drawChosenMaterials } from "../raster-processing/drawChosenMaterials";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { STRAND_OFFSET } from "./STRAND_OFFSET";
import { bindStrands } from "./bindStrands";
import { drawWithStrands } from "./drawWithStrands";

/**
 * What a scene of strands is during and after a beauty draw. The blended
 * picture itself needs a GPU.
 */
describe("drawWithStrands", (): void => {
  interface IStage {
    scene: THREE.Scene;
    mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>;
    material: THREE.MeshStandardMaterial;
    strands: IAutoMovieRenderStrandsObject;
  }

  function stage(): IStage {
    const geometry: THREE.BufferGeometry = new THREE.PlaneGeometry(0.0001, 1);
    geometry.setAttribute(
      STRAND_OFFSET,
      new THREE.BufferAttribute(new Float32Array(12), 3),
    );
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const mesh: IStage["mesh"] = new THREE.Mesh(geometry, material);
    mesh.name = "lock";
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(mesh);
    return { scene, mesh, material, strands: bindStrands(mesh) };
  }

  /** The materials the mesh draws with inside one beauty draw. */
  function drawn({ scene, mesh }: IStage): THREE.Material[] {
    let materials: THREE.Material[] = [];
    drawWithStrands(scene, (): void => {
      materials = [mesh.material].flat();
    });
    return materials;
  }

  test("draws the same triangles as a solid and a blended group, then gives the mesh back", (): void => {
    const set: IStage = stage();
    const { scene, mesh, material } = set;
    let calls: number = 0;
    drawWithStrands(scene, (): void => {
      ++calls;
      const [solid, thin]: THREE.Material[] = [mesh.material].flat();
      assert.deepEqual(
        [solid!.transparent, solid!.depthWrite, thin!.transparent, thin!.depthWrite],
        [false, true, true, false],
      );
      assert.deepEqual(mesh.geometry.groups, [
        { start: 0, count: Infinity, materialIndex: 0 },
        { start: 0, count: Infinity, materialIndex: 1 },
      ]);
    });
    assert.equal(calls, 1);
    assert.equal(mesh.material, material);
    assert.deepEqual(mesh.geometry.groups, []);

    const failure: Error = new Error("lost context");
    assert.throws(
      (): void =>
        drawWithStrands(scene, (): void => {
          throw failure;
        }),
      failure,
    );
    assert.equal(mesh.material, material);
    assert.deepEqual(mesh.geometry.groups, []);
  });

  test("inspects the source across nested material filters and detects a changed strand slot", (): void => {
    const { scene, mesh, material, strands }: IStage = stage();
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    const renderer: THREE.WebGLRenderer = {
      shadowMap: { render(): void {} },
    } as unknown as THREE.WebGLRenderer;
    function read(): THREE.Material | null {
      return AutoMovieRenderInspection.visibleMaterial(mesh, camera);
    }
    try {
      drawWithStrands(scene, (): void => {
        const pair: THREE.Mesh["material"] = mesh.material;
        assert.ok(Array.isArray(pair));
        const solid: THREE.Material = pair[0]!;
        for (const keepSolid of [false, true]) {
          assert.throws((): void => drawChosenMaterials(renderer, scene,
            (_: THREE.Object3D, part: THREE.Material): boolean => keepSolid && part === solid,
            (): void => {
              assert.equal(mesh.layers.test(camera.layers), keepSolid);
              assert.equal(read(), material);
              throw new Error("lost light");
            }), /lost light/u);
          assert.equal(mesh.material, pair);
          assert.equal(read(), material);
        }
        solid.visible = false;
        assert.equal(read(), null);
        solid.visible = true;
        pair[0] = pair[1]!;
        assert.equal(read(), null);
      });
      assert.equal(mesh.material, material);
      assert.equal(read(), material);
    } finally {
      strands.dispose();
      mesh.geometry.dispose();
      material.dispose();
    }
  });

  test("splits each group of a mesh with several materials", (): void => {
    const set: IStage = stage();
    const { scene, mesh, material } = set;
    const other: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    mesh.material = [material, other];
    mesh.geometry.addGroup(0, 3, 1);
    mesh.geometry.addGroup(3, 3, 0);
    drawWithStrands(scene, (): void => {
      assert.deepEqual(
        [mesh.material].flat().map(({ type }: THREE.Material): string => type),
        ["MeshStandardMaterial", "MeshStandardMaterial", "MeshBasicMaterial", "MeshBasicMaterial"],
      );
      assert.deepEqual(mesh.geometry.groups, [
        { start: 0, count: 3, materialIndex: 2 },
        { start: 0, count: 3, materialIndex: 3 },
        { start: 3, count: 3, materialIndex: 0 },
        { start: 3, count: 3, materialIndex: 1 },
      ]);
    });
  });

  test("follows the edits of the source and its shader patches", (): void => {
    const set: IStage = stage();
    const first: THREE.Material[] = drawn(set);
    set.material.color.set(0x123456);
    const second: THREE.Material[] = drawn(set);
    assert.deepEqual(second, first);
    for (const made of second)
      assert.equal((made as THREE.MeshStandardMaterial).color.getHex(), 0x123456);

    addRenderShaderPatch(set.material, { key: "film", apply: (): void => {} });
    const third: THREE.Material[] = drawn(set);
    assert.ok(third.every((made, i: number): boolean => made !== second[i]));
    assert.deepEqual(
      third.map((made): string[] => readMaterialShaderPatches(made).map(({ key }) => key)),
      [["film", "automovie-strand-solid"], ["film", "automovie-strand-thin"]],
    );
  });

  test("shares the user data of the source instead of writing it out for each draw", (): void => {
    const set: IStage = stage();
    let written: number = 0;
    set.material.userData = {
      toJSON: (): object => {
        ++written;
        return {};
      },
    };
    drawn(set);
    written = 0;
    for (const made of drawn(set)) assert.equal(made.userData, set.material.userData);
    assert.equal(written, 0);
  });

  test("patches both strand passes in Three's shader sources with complementary coverage", (): void => {
    const set: IStage = stage();
    for (const made of drawn(set))
      for (const { vertexShader, fragmentShader } of [
        THREE.ShaderLib.physical, THREE.ShaderLib.basic, THREE.ShaderLib.lambert, THREE.ShaderLib.phong,
      ])
        {
          const shader = { vertexShader, fragmentShader, uniforms: {} };
          for (const patch of readMaterialShaderPatches(made)) patch.apply(shader);
          assert.match(shader.vertexShader, /vAutomovieStrandCoverage = min\(/u);
          assert.match(shader.fragmentShader, made.transparent
            ? /if \(vAutomovieStrandCoverage >= [^)]+\) discard;/u
            : /if \(vAutomovieStrandCoverage < [^)]+\) discard;/u);
          assert.equal(shader.fragmentShader.includes("diffuseColor.a *= vAutomovieStrandCoverage;"), made.transparent);
        }
  });

  test("releases its materials with the source and with the binding", (): void => {
    const set: IStage = stage();
    let released: number = 0;
    function watch(): void {
      for (const made of drawn(set))
        made.addEventListener("dispose", (): void => {
          ++released;
        });
    }
    watch();
    set.material.dispose();
    assert.equal(released, 2);
    watch();
    set.strands.dispose();
    assert.equal(released, 4);
    set.strands.dispose();
    assert.equal(released, 4);
    assert.deepEqual(drawn(set), [set.material]);
  });

  test("draws strands without offsets whole and names them, and leaves a custom program as it is", (): void => {
    const set: IStage = stage();
    set.mesh.geometry.deleteAttribute(STRAND_OFFSET);
    assert.deepEqual(drawn(set), [set.material]);
    assert.deepEqual(readDrawFaults(set.mesh).map(({ code }) => code), ["strand-offsets"]);
    const custom: THREE.ShaderMaterial = new THREE.ShaderMaterial();
    set.mesh.material = custom;
    assert.deepEqual(drawn(set), [custom]);
    assert.throws((): unknown => bindStrands(set.mesh), /bound already/u);
    const previous: number = set.strands.width;
    set.strands.width = previous / 2;
    for (const width of [0, -previous]) {
      assert.throws((): void => {
        set.strands.width = width;
      }, RangeError);
      assert.equal(set.strands.width, previous / 2);
    }
  });
});
