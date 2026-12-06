import {
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderDrawView,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";
import * as THREE from "three";

import { InspectionScene } from "../../../../../tooling/test-runner/src/support/render/InspectionScene";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { InspectorMountRecording } from "../../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { readInspectorFacts } from "./readInspectorFacts";

describe("readInspectorFacts", (): void => {
  const named: string[] = AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints().map(
    ({ id }: IAutoMovieRenderViewerViewpoint): string => id,
  );

  test("lists the scene's paths, then the paths of the marks supplied at the placed second", (): void => {
    const subject: InspectorMountRecording.Subject = new InspectorMountRecording.Subject(4);
    const instance: InspectorMountRecording.Instance = new InspectorMountRecording.Instance(4, subject);
    // The axis is supplied at every second, the contact only on [1, 1.25).
    const cases: [number, string[]][] = [
      [0.5, ["hero", "prop", "hero/axis"]],
      [1, ["hero", "prop", "hero/axis", "hero/contact"]],
      [1.25, ["hero", "prop", "hero/axis"]],
    ];
    for (const [seconds, paths] of cases) {
      const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({ instance, seconds });
      assert.deepEqual(facts.paths, paths);
      assert.deepEqual(facts.marks, instance.marks(seconds));
      assert.deepEqual(facts.markKinds, ["contact"]);
      assert.deepEqual(facts.views, named);
      assert.deepEqual(
        [facts.width, facts.height, facts.durationSeconds, facts.fps],
        [640, 360, 4, 30],
      );
    }
  });

  test("reads no marks and no kinds from a subject that supplies none, and lists its own views first", (): void => {
    const view: () => IAutoMovieRenderDrawView = (): IAutoMovieRenderDrawView => ({
      position: { x: 0, y: 0, z: 5 },
      target: { x: 0, y: 0, z: 0 },
    });
    const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({
      instance: {
        scene: InspectionScene.scene(InspectionScene.quad("only")),
        views: { wide: view, close: view },
        width: 320,
        height: 240,
        durationSeconds: 2,
        fps: 24,
      },
      seconds: 0,
    });
    assert.deepEqual(facts.paths, ["only"]);
    assert.deepEqual(facts.marks, []);
    assert.deepEqual(facts.markKinds, []);
    assert.deepEqual(facts.views, ["wide", "close", ...named]);
  });

  test("lists nothing for an empty scene", (): void => {
    const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({
      instance: {
        scene: new THREE.Scene(),
        width: 1,
        height: 1,
        durationSeconds: 0,
        fps: 1,
      },
      seconds: 0,
    });
    assert.deepEqual(facts.paths, []);
  });
});
