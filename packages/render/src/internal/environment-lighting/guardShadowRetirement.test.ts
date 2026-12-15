import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderShadowRetirement } from "../../scene/lighting/IAutoMovieRenderShadowRetirement";
import type { IAutoMovieRenderShadowRetirementHost } from "../../scene/lighting/IAutoMovieRenderShadowRetirementHost";
import { guardShadowRetirement } from "./guardShadowRetirement";

function host(): IAutoMovieRenderShadowRetirementHost {
  return { shadowMap: { enabled: true } };
}

describe("guardShadowRetirement", (): void => {
  test("passes a host with no outstanding retirement and no attempt without writing a record", (): void => {
    const renderer: IAutoMovieRenderShadowRetirementHost = host();
    guardShadowRetirement(undefined, renderer);
    assert.equal(renderer.autoMovieShadowRetirement, undefined);
    assert.equal("autoMovieShadowRetirement" in renderer, false);
  });

  test("refuses with the error of an outstanding retirement, whatever else is asked", (): void => {
    const renderer: IAutoMovieRenderShadowRetirementHost = host();
    const failure: Error = new Error("earlier failure");
    renderer.autoMovieShadowRetirement = {
      scene: undefined,
      resources: [],
      nativeDepth: [],
      error: failure,
    };
    let ran: boolean = false;
    for (const attempt of [
      undefined,
      {
        resources: [],
        nativeDepth: [],
        run: (): void => {
          ran = true;
        },
      },
    ])
      assert.throws(
        () => guardShadowRetirement(undefined, renderer, attempt),
        (error: unknown): boolean => error === failure,
      );
    assert.equal(ran, false);
  });

  test("records the resources while the attempt runs and clears the record when it succeeds", (): void => {
    const renderer: IAutoMovieRenderShadowRetirementHost = host();
    const scene: THREE.Scene = new THREE.Scene();
    const texture: THREE.Texture = new THREE.Texture();
    const resources: (THREE.Texture | THREE.RenderTarget)[] = [texture];
    const seen: string[] = [];
    guardShadowRetirement(scene, renderer, {
      resources,
      nativeDepth: [],
      run: (): void => {
        const record: IAutoMovieRenderShadowRetirement | undefined =
          renderer.autoMovieShadowRetirement;
        assert.ok(record !== undefined);
        seen.push(String(record.error));
        assert.equal(record.scene, scene);
        assert.deepEqual(record.resources, [texture]);
        // The record holds its own copy, not the caller's array.
        assert.notEqual(record.resources, resources);
        // A read made during the attempt is refused with that record's error.
        assert.throws(
          () => guardShadowRetirement(scene, renderer),
          /^Error: The scene's shadow resources are still being retired\.$/,
        );
      },
    });
    assert.deepEqual(seen, ["Error: The scene's shadow resources are still being retired."]);
    assert.equal(renderer.autoMovieShadowRetirement, undefined);
  });

  test("keeps the record with the failure of a failed attempt and rethrows it", (): void => {
    const renderer: IAutoMovieRenderShadowRetirementHost = host();
    const failure: Error = new Error("dispose failed");
    assert.throws(
      () =>
        guardShadowRetirement(undefined, renderer, {
          resources: [],
          nativeDepth: [],
          run: (): void => {
            throw failure;
          },
        }),
      (error: unknown): boolean => error === failure,
    );
    assert.equal(renderer.autoMovieShadowRetirement?.error, failure);
    // Every later guarded read meets the same failure.
    assert.throws(
      () => guardShadowRetirement(undefined, renderer),
      (error: unknown): boolean => error === failure,
    );
  });
});
