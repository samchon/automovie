import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICameraOcclusionMasks } from "./ICameraOcclusionMasks";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

describe("withCameraOcclusionScratch", (): void => {
  test("builds one target, two materials and one array for equal regions", (): void => {
    // Four subjects with 256 by 256 regions: the per-subject path built four
    // targets, eight materials and four readback arrays.
    const targets: Set<THREE.WebGLRenderTarget> = new Set();
    const materials: Set<THREE.MeshBasicMaterial> = new Set();
    const arrays: Set<Uint8Array> = new Set();
    withCameraOcclusionScratch((scratch): void => {
      for (let subject: number = 0; subject < 4; ++subject) {
        const masks: ICameraOcclusionMasks = scratch.masks(256, 256);
        targets.add(masks.target);
        materials.add(masks.white).add(masks.black);
        arrays.add(scratch.readback(256, 256));
      }
    });
    assert.deepEqual([targets.size, materials.size, arrays.size], [1, 2, 1]);
    const [bytes] = arrays;
    assert.equal(bytes?.length, 256 * 256 * 4);
  });

  test("keeps mask colors unlit, untoned and fogless", (): void => {
    withCameraOcclusionScratch((scratch): void => {
      const { target, white, black } = scratch.masks(3, 2);
      assert.deepEqual([white.color.getHex(), black.color.getHex()], [0xffffff, 0x000000]);
      for (const material of [white, black]) {
        assert.equal(material.toneMapped, false);
        assert.equal(material.fog, false);
      }
      assert.equal(target.samples, 0);
      assert.equal(target.depthBuffer, true);
      assert.equal(target.stencilBuffer, false);
    });
  });

  test("reuses mask resources until resize, discard, or the end of the picture", (): void => {
    const disposed: string[] = [];
    const result: number = withCameraOcclusionScratch((scratch): number => {
      const first: ICameraOcclusionMasks = scratch.masks(3, 2);
      const bytes: Uint8Array = scratch.readback(3, 2);
      first.target.addEventListener("dispose", (): void => {
        disposed.push("first target");
      });
      first.white.addEventListener("dispose", (): void => {
        disposed.push("white material");
      });
      first.black.addEventListener("dispose", (): void => {
        disposed.push("black material");
      });

      const repeated: ICameraOcclusionMasks = scratch.masks(3, 2);
      assert.equal(repeated.target, first.target);
      assert.equal(repeated.white, first.white);
      assert.equal(repeated.black, first.black);
      assert.equal(scratch.readback(3, 2), bytes);
      assert.equal(disposed.length, 0);

      // three's RenderTarget.setSize releases storage on a new extent.
      const resized: ICameraOcclusionMasks = scratch.masks(2, 2);
      const resizedBytes: Uint8Array = scratch.readback(2, 2);
      assert.equal(resized.target, first.target);
      assert.deepEqual([resized.target.width, resized.target.height], [2, 2]);
      assert.notEqual(resizedBytes, bytes);
      assert.equal(resizedBytes.length, 16);
      assert.deepEqual(disposed, ["first target"]);

      scratch.discardTarget();
      scratch.discardTarget();
      assert.deepEqual(disposed, ["first target", "first target"]);
      const replacement: ICameraOcclusionMasks = scratch.masks(2, 2);
      assert.notEqual(replacement.target, first.target);
      assert.equal(replacement.white, first.white);
      assert.equal(replacement.black, first.black);
      assert.notEqual(scratch.readback(2, 2), resizedBytes);
      replacement.target.addEventListener("dispose", (): void => {
        disposed.push("replacement target");
      });
      return 42;
    });

    assert.equal(result, 42);
    assert.deepEqual(disposed, [
      "first target",
      "first target",
      "replacement target",
      "white material",
      "black material",
    ]);
  });

  test("retires every mask resource after a failed picture even when disposal fails", (): void => {
    const pictureError: Error = new Error("Picture failed.");
    const disposalError: Error = new Error("White material disposal failed.");
    const disposed: string[] = [];

    assert.throws(
      (): void => {
        withCameraOcclusionScratch((scratch): never => {
          const { target, white, black } = scratch.masks(1, 1);
          target.addEventListener("dispose", (): void => {
            disposed.push("target");
          });
          white.addEventListener("dispose", (): never => {
            disposed.push("white");
            throw disposalError;
          });
          black.addEventListener("dispose", (): void => {
            disposed.push("black");
          });
          throw pictureError;
        });
      },
      (error: unknown): boolean => {
        assert.ok(error instanceof AggregateError);
        assert.deepEqual(error.errors, [pictureError, disposalError]);
        return true;
      },
    );
    assert.deepEqual(disposed, ["target", "white", "black"]);
  });

  test("builds nothing for a picture that requests no mask", (): void => {
    assert.equal(
      withCameraOcclusionScratch((): string => "clear"),
      "clear",
    );
  });
});
