import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

// The scratch owner retains the renderer's identity without issuing GPU calls.
const renderer: THREE.WebGLRenderer = Object.create(
  THREE.WebGLRenderer.prototype,
) as THREE.WebGLRenderer;

test("reuses mask resources until resize, discard, or the end of the picture", (): void => {
  const disposed: string[] = [];
  const result: number = withCameraOcclusionScratch(renderer, (scratch) => {
    assert.equal(scratch.renderer, renderer);
    const first = scratch.masks(3, 2);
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

    const repeated = scratch.masks(3, 2);
    assert.equal(repeated.target, first.target);
    assert.equal(repeated.white, first.white);
    assert.equal(repeated.black, first.black);
    assert.equal(scratch.readback(3, 2), bytes);
    assert.equal(disposed.length, 0);

    const resized = scratch.masks(2, 2);
    const resizedBytes: Uint8Array = scratch.readback(2, 2);
    assert.equal(resized.target, first.target);
    assert.deepEqual([resized.target.width, resized.target.height], [2, 2]);
    assert.notEqual(resizedBytes, bytes);
    assert.equal(resizedBytes.length, 16);
    assert.deepEqual(disposed, ["first target"]);

    scratch.discardTarget();
    scratch.discardTarget();
    assert.deepEqual(disposed, ["first target", "first target"]);
    const replacement = scratch.masks(2, 2);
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
      withCameraOcclusionScratch(renderer, (scratch): never => {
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
