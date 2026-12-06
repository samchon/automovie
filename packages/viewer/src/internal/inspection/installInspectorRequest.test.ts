import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  AutoMovieRenderInspection,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";

import { InspectionScene } from "../../../../../tooling/test-runner/src/support/render/InspectionScene";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { InspectorMountRecording } from "../../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { installInspectorRequest } from "./installInspectorRequest";
import { readInspectorAddress } from "./readInspectorAddress";

describe("installInspectorRequest", (): void => {
  /** The live fields the install reads and replaces. */
  interface ILive {
    instance: IAutoMovieRenderDrawScene;
    renderer: IAutoMovieViewerInspectorSceneHost.IRenderer;
    applied: IAutoMovieCapturePlanRequest;
    readMarks: IAutoMovieRenderDrawScene["marks"];
    inspection: IAutoMovieRenderInspectionHandle;
  }

  /**
   * A recorded subject inspected for contacts at 1 s, the second whose marks
   * are the axis and the contact, with that inspection lifted again as the
   * mount lifts it before installing another.
   */
  function live(): ILive {
    const instance: InspectorMountRecording.Instance = new InspectorMountRecording.Instance(
      4,
      new InspectorMountRecording.Subject(4),
    );
    const renderer: InspectorMountRecording.Renderer = new InspectorMountRecording.Renderer();
    const applied: IAutoMovieCapturePlanRequest = readInspectorAddress("marks=contact&at=1");
    const readMarks: IAutoMovieRenderDrawScene["marks"] = AutoMovieRenderDraw.prepareInspectionMarks(
      instance,
      applied.inspection,
    );
    const inspection: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene: instance.scene,
      request: applied.inspection,
      renderer,
      marks: readMarks?.(1) ?? [],
      markKinds: instance.markKinds,
    });
    inspection.restore();
    return { instance, renderer, applied, readMarks, inspection };
  }

  function counts(handle: IAutoMovieRenderInspectionHandle): [string, number][] {
    return handle.legend.map(({ label, count }: IAutoMovieInspectionLegendEntry): [string, number] => [
      label,
      count,
    ]);
  }

  test("installs a new request with marks read for its own inspection", (): void => {
    const now: ILive = live();
    const before: ILive = { ...now };
    const errors: unknown[] = [];
    const installed: boolean = installInspectorRequest({
      now,
      request: readInspectorAddress("marks=contact*&at=1"),
      seconds: 1,
      refused: (error: unknown): void => {
        errors.push(error);
      },
    });
    try {
      assert.equal(installed, true);
      assert.deepEqual(errors, []);
      assert.notEqual(now.inspection, before.inspection);
      assert.notEqual(now.readMarks, before.readMarks);
      assert.deepEqual(counts(now.inspection), [["contact", 1]]);
      assert.equal(now.applied, before.applied);
    } finally {
      now.inspection.restore();
    }
  });

  test("keeps the mark reader of a request with the applied inspection", (): void => {
    const now: ILive = live();
    const readMarks: IAutoMovieRenderDrawScene["marks"] = now.readMarks;
    const installed: boolean = installInspectorRequest({
      now,
      request: { ...now.applied },
      seconds: 1,
      refused: (): void => {},
    });
    try {
      assert.equal(installed, true);
      assert.equal(now.readMarks, readMarks);
      assert.deepEqual(counts(now.inspection), [["contact", 1]]);
    } finally {
      now.inspection.restore();
    }
  });

  test("draws trail marks after the supplied ones", (): void => {
    const now: ILive = live();
    const trail: IAutoMovieMark = InspectionScene.mark("hero/contact", "contact", 0x00c2a8, {
      type: "arrows",
      origins: [-2, 0, 0],
      vectors: [0, 1, 0],
    });
    // No contact is supplied at 0.25 s, so the only contact is the trail's.
    const installed: boolean = installInspectorRequest({
      now,
      request: readInspectorAddress("marks=contact*&at=0.25"),
      seconds: 0.25,
      trailMarks: [trail],
      refused: (): void => {},
    });
    try {
      assert.equal(installed, true);
      assert.deepEqual(counts(now.inspection), [["contact", 1]]);
    } finally {
      now.inspection.restore();
    }
  });

  test("reinstalls the applied request on refusal, keeps its mark reader and hands the refusal on", (): void => {
    const now: ILive = live();
    const before: ILive = { ...now };
    const errors: unknown[] = [];
    const installed: boolean = installInspectorRequest({
      now,
      request: readInspectorAddress("marks=nothing"),
      seconds: 1,
      refused: (error: unknown): void => {
        errors.push(error);
      },
    });
    try {
      assert.equal(installed, false);
      assert.equal(errors.length, 1);
      assert.ok(errors[0] instanceof Error);
      assert.equal(now.readMarks, before.readMarks);
      assert.notEqual(now.inspection, before.inspection);
      // The applied request's contact at 1 s is drawn again.
      assert.deepEqual(counts(now.inspection), [["contact", 1]]);
    } finally {
      now.inspection.restore();
    }
  });
});
