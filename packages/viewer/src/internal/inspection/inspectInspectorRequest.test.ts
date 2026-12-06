import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";
import type { IAutoMovieRenderInspectionHandle } from "@automovie/render";
import type * as THREE from "three";

import { InspectionScene } from "../../../../../tooling/test-runner/src/support/render/InspectionScene";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { InspectorMountRecording } from "../../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";
import { inspectInspectorRequest } from "./inspectInspectorRequest";
import { readInspectorAddress } from "./readInspectorAddress";

describe("inspectInspectorRequest", (): void => {
  const contact: IAutoMovieMark = InspectionScene.mark("hero/contact", "contact", 0x00c2a8, {
    type: "arrows",
    origins: [-2, 0, 0],
    vectors: [0, 1, 0],
  });

  function counts(handle: IAutoMovieRenderInspectionHandle): [string, number][] {
    return handle.legend.map(({ label, count }: IAutoMovieInspectionLegendEntry): [string, number] => [
      label,
      count,
    ]);
  }

  test("draws the supplied marks the request asks for", (): void => {
    const handle: IAutoMovieRenderInspectionHandle = inspectInspectorRequest({
      instance: { scene: InspectionScene.scene(InspectionScene.quad("hero")), markKinds: ["contact"] },
      renderer: new InspectorMountRecording.Renderer(),
      request: readInspectorAddress("marks=contact&at=1"),
      marks: [contact],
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
      instance: { scene: InspectionScene.scene(InspectionScene.quad("hero")), markKinds: ["contact"] },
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
        instance: { scene: InspectionScene.scene(InspectionScene.quad("hero")) },
        renderer: new InspectorMountRecording.Renderer(),
        request,
        marks: undefined,
      }),
    );
  });

  test("leaves the scene as it was when the inspection is refused", (): void => {
    const scene: THREE.Scene = InspectionScene.scene(InspectionScene.quad("hero"), InspectionScene.quad("prop", 2));
    const before: string[] = scene.children.map(({ name }: { name: string }): string => name);
    assert.throws((): IAutoMovieRenderInspectionHandle =>
      inspectInspectorRequest({
        instance: { scene, markKinds: ["contact"] },
        renderer: new InspectorMountRecording.Renderer(),
        request: readInspectorAddress("marks=nothing"),
        marks: [contact],
      }),
    );
    assert.deepEqual(
      scene.children.map(({ name }: { name: string }): string => name),
      before,
    );
  });
});
