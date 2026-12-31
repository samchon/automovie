import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";
import type { IAutoMovieRenderInspectionHandle } from "@automovie/render";
import type * as THREE from "three";

import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import { inspectInspectorRequest } from "./inspectInspectorRequest";
import { readInspectorAddress } from "./readInspectorAddress";

describe("inspectInspectorRequest", (): void => {
  /** The two quads of a recorded subject. */
  function stage(): THREE.Scene {
    return new InspectorMountRecording.Instance(
      4,
      new InspectorMountRecording.Subject(4),
    ).scene;
  }

  function counts(handle: IAutoMovieRenderInspectionHandle): [string, number][] {
    return handle.legend.map(({ label, count }: IAutoMovieInspectionLegendEntry): [string, number] => [
      label,
      count,
    ]);
  }

  test("draws the supplied marks the request asks for", (): void => {
    const handle: IAutoMovieRenderInspectionHandle = inspectInspectorRequest({
      instance: { scene: stage(), markKinds: ["contact"] },
      renderer: new InspectorMountRecording.Renderer(),
      request: readInspectorAddress("marks=contact&at=1"),
      marks: [InspectorMountRecording.CONTACT],
    });
    try {
      assert.deepEqual(counts(handle), [["contact", 1]]);
    } finally {
      handle.restore();
    }
  });

  test("admits a declared kind with no supplied marks and refuses it undeclared", (): void => {
    const request: IAutoMovieCapturePlanRequest = readInspectorAddress("marks=contact&at=0.25");
    const declared: IAutoMovieRenderInspectionHandle = inspectInspectorRequest({
      instance: { scene: stage(), markKinds: ["contact"] },
      renderer: new InspectorMountRecording.Renderer(),
      request,
      marks: undefined,
    });
    try {
      assert.deepEqual(counts(declared), []);
    } finally {
      declared.restore();
    }
    assert.throws((): IAutoMovieRenderInspectionHandle =>
      inspectInspectorRequest({
        instance: { scene: stage() },
        renderer: new InspectorMountRecording.Renderer(),
        request,
        marks: undefined,
      }),
      /Inspection marks patterns match no kind: contact/u,
    );
  });

  test("leaves the scene as it was when the inspection is refused", (): void => {
    const scene: THREE.Scene = stage();
    const before: string[] = scene.children.map(({ name }: { name: string }): string => name);
    assert.throws((): IAutoMovieRenderInspectionHandle =>
      inspectInspectorRequest({
        instance: { scene, markKinds: ["contact"] },
        renderer: new InspectorMountRecording.Renderer(),
        request: readInspectorAddress("marks=nothing"),
        marks: [InspectorMountRecording.CONTACT],
      }),
      /Inspection marks patterns match no kind: nothing/u,
    );
    assert.deepEqual(
      scene.children.map(({ name }: { name: string }): string => name),
      before,
    );
  });
});
