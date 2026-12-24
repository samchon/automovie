import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "./addRenderShaderPatch";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

function patch(key: string): IAutoMovieRenderMaterialShaderPatch {
  return { key, apply: (): void => {} };
}

describe("addRenderShaderPatch", (): void => {
  test("keeps all compiled tables and the previous patch when a replacement throws", (): void => {
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const renderers: THREE.WebGLRenderer[] = [
      {} as THREE.WebGLRenderer,
      {} as THREE.WebGLRenderer,
    ];
    const failure: Error = new Error("rejected revision");
    const original: IAutoMovieRenderMaterialShaderPatch = {
      key: "shade",
      apply(shader: IAutoMovieRenderMaterialShaderSource): void {
        shader.uniforms.tint = { value: 7 };
      },
    };
    try {
      addRenderShaderPatch(material, original);
      const tables: Array<Record<string, THREE.IUniform>> = renderers.map(
        (renderer: THREE.WebGLRenderer): Record<string, THREE.IUniform> => {
          const shader: THREE.WebGLProgramParametersWithUniforms = {
            vertexShader: "", fragmentShader: "", uniforms: {},
          } as THREE.WebGLProgramParametersWithUniforms;
          shader.uniforms.gain = { value: 1 };
          shader.uniforms.depth = { value: 2 };
          material.onBeforeCompile(shader, renderer);
          return shader.uniforms;
        },
      );
      const before: Array<Record<string, THREE.IUniform>> = tables.map(
        (table: Record<string, THREE.IUniform>): Record<string, THREE.IUniform> => ({ ...table }),
      );
      const sequence: readonly IAutoMovieRenderMaterialShaderPatch[] = readMaterialShaderPatches(material);
      const version: number = material.version;
      const cacheKey: () => string = material.customProgramCacheKey;
      const compile: THREE.MeshBasicMaterial["onBeforeCompile"] = material.onBeforeCompile;
      let calls: number = 0;
      assert.throws(
        (): void => addRenderShaderPatch(material, {
          key: "shade", revision: "broken",
          apply(shader: IAutoMovieRenderMaterialShaderSource): void {
            shader.uniforms.gain!.value = 9;
            delete shader.uniforms.depth;
            shader.uniforms.partial = { value: 3 };
            if (++calls === 2) throw failure;
          },
        }),
        (error: unknown): boolean => error === failure,
      );
      assert.equal(calls, 2);
      assert.equal(material.version, version);
      assert.equal(material.customProgramCacheKey, cacheKey);
      assert.equal(material.customProgramCacheKey(), "shade");
      assert.equal(material.onBeforeCompile, compile);
      assert.equal(readMaterialShaderPatches(material), sequence);
      assert.equal(sequence[0], original);
      for (const [index, table] of tables.entries()) {
        assert.equal(table.gain, before[index]!.gain);
        assert.equal(table.gain!.value, 1);
        assert.equal(table.depth, before[index]!.depth);
        assert.equal(table.tint, before[index]!.tint);
        assert.equal(table.tint!.value, 7);
        assert.equal(Object.hasOwn(table, "partial"), false);
      }
      addRenderShaderPatch(material, {
        key: "shade", revision: "recovered",
        apply(shader: IAutoMovieRenderMaterialShaderSource): void {
          shader.uniforms.gain!.value = 4;
          shader.uniforms.next = { value: 5 };
        },
      });
      for (const [index, table] of tables.entries()) {
        assert.equal(table.gain, before[index]!.gain);
        assert.equal(table.gain!.value, 4);
        assert.equal(table.depth, before[index]!.depth);
        assert.equal(table.next!.value, 5);
        assert.equal(Object.hasOwn(table, "tint"), false);
      }
      assert.equal(renderers.length, calls);
    } finally {
      material.dispose();
    }
  });

  test("rebinds a returning revision on the last table of each renderer", (): void => {
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const left: THREE.WebGLRenderer = {} as THREE.WebGLRenderer;
    const right: THREE.WebGLRenderer = {} as THREE.WebGLRenderer;
    function register(name: string, value: number): void {
      addRenderShaderPatch(material, {
        key: "shade",
        revision: name,
        apply(shader): void { shader.uniforms[name] = { value }; },
      });
    }
    function compile(renderer: THREE.WebGLRenderer): Record<string, THREE.IUniform> {
      const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" } as THREE.WebGLProgramParametersWithUniforms;
      material.onBeforeCompile(shader, renderer);
      return shader.uniforms;
    }
    try {
      register("warm", 1);
      const retired = compile(left);
      const unchanged = compile(right);
      register("cool", 2);
      const current = compile(left);
      current.clippingPlanes = { value: [] };
      register("warm", 3);
      for (const uniforms of [current, unchanged]) {
        assert.equal(uniforms.warm?.value, 3);
        assert.equal(uniforms.cool, undefined);
      }
      assert.ok(current.clippingPlanes);
      assert.equal(retired.warm, undefined);
    } finally {
      material.dispose();
    }
  });

  test("encodes ordered keys and revisions without aliasing Three parameters", (): void => {
    const seen: Set<string> = new Set();
    for (const sequence of [
      [patch("a+b")], [patch("a"), patch("b")], [patch("b"), patch("a")],
      [patch("")], [patch("%")], [patch("%002b")], [patch("+")],
      [patch("a,b")], [patch("💧")], [patch("\uD800")], [patch("a:b")],
      [{ ...patch("a"), revision: "b" }], [{ ...patch("a"), revision: "" }], [patch("a")],
    ]) {
      const material = new THREE.MeshBasicMaterial();
      for (const one of sequence) addRenderShaderPatch(material, one);
      const key: string = material.customProgramCacheKey();
      assert.ok(key.length > 0 && !key.includes(",") && !seen.has(key), key);
      seen.add(key);
      material.dispose();
    }
  });

  test("rebinds cached uniforms and invalidates changed sources", (): void => {
    const material = new THREE.MeshBasicMaterial();
    function register(value: number, revision: string): void {
      addRenderShaderPatch(material, {
        key: "amount", revision,
        apply(shader): void { shader.uniforms.amount = { value }; },
      });
    }
    register(1, "one");
    const first: string = material.customProgramCacheKey();
    const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" } as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    const version: number = material.version;
    register(2, "one");
    assert.equal(material.customProgramCacheKey(), first);
    assert.equal(shader.uniforms.amount!.value, 2);
    register(3, "two");
    assert.notEqual(material.customProgramCacheKey(), first);
    assert.ok(material.version > version);
    material.dispose();
  });

  test("appends patches in order and keys the program by their keys", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const wear: IAutoMovieRenderMaterialShaderPatch = patch("wear");
    const relief: IAutoMovieRenderMaterialShaderPatch = patch("relief");
    addRenderShaderPatch(material, wear);
    addRenderShaderPatch(material, relief);
    assert.deepEqual(readMaterialShaderPatches(material), [wear, relief]);
    assert.equal(material.customProgramCacheKey(), "wear+relief");
  });

  test("replaces a patch with the same key by moving the new one to the end", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const first: IAutoMovieRenderMaterialShaderPatch = patch("wear");
    const relief: IAutoMovieRenderMaterialShaderPatch = patch("relief");
    const second: IAutoMovieRenderMaterialShaderPatch = patch("wear");
    addRenderShaderPatch(material, first);
    addRenderShaderPatch(material, relief);
    addRenderShaderPatch(material, second);
    assert.deepEqual(readMaterialShaderPatches(material), [relief, second]);
    assert.equal(readMaterialShaderPatches(material)[1], second);
    assert.equal(material.customProgramCacheKey(), "relief+wear");
  });

  test("leaves an earlier list untouched when it adds", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    addRenderShaderPatch(material, patch("wear"));
    const before: readonly IAutoMovieRenderMaterialShaderPatch[] = readMaterialShaderPatches(material);
    addRenderShaderPatch(material, patch("relief"));
    assert.equal(before.length, 1);
    assert.notEqual(readMaterialShaderPatches(material), before);
  });

  test("keeps material.clone() and toJSON() clean without leaking functionless patch records into userData", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    let originalRuns: number = 0;
    let cloneRuns: number = 0;
    try {
      addRenderShaderPatch(material, {
        key: "original",
        apply: (): void => {
          ++originalRuns;
        },
      });
      assert.equal(material.userData.shaderPatches, undefined);
      const serialized: unknown = material.toJSON();
      assert.ok(serialized !== null && typeof serialized === "object");

      const cloned: THREE.MeshStandardMaterial = material.clone();
      try {
        assert.deepEqual(readMaterialShaderPatches(cloned), []);
        assert.equal(readMaterialShaderPatches(cloned), readMaterialShaderPatches(cloned));
        assert.equal(cloned.userData.shaderPatches, undefined);
        addRenderShaderPatch(cloned, {
          key: "cloned",
          apply: (): void => {
            ++cloneRuns;
          },
        });
        assert.deepEqual(
          readMaterialShaderPatches(cloned).map(
            (entry: IAutoMovieRenderMaterialShaderPatch): string => entry.key,
          ),
          ["cloned"],
        );
        cloned.onBeforeCompile(
          { vertexShader: "", fragmentShader: "", uniforms: {} } as unknown as THREE.WebGLProgramParametersWithUniforms,
          {} as THREE.WebGLRenderer,
        );
        assert.equal(cloneRuns, 1);
        assert.equal(originalRuns, 0);
      } finally {
        cloned.dispose();
      }
    } finally {
      material.dispose();
    }
  });
});
