import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieRenderPass,
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderDrawView,
  type IAutoMovieRenderViewerViewpoint,
} from "@automovie/render";
import * as THREE from "three";

import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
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
      assert.deepEqual(facts.colorsOf("hero/axis")?.colors, [0x00a0ff]);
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
    const only: THREE.Mesh = new THREE.Mesh();
    only.name = "only";
    const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({
      instance: {
        scene: new THREE.Scene().add(only),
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
    assert.deepEqual(facts.passes, AutoMovieRenderPass.describe());
    assert.deepEqual(facts.views, ["wide", "close", ...named]);
    assert.deepEqual(facts.viewOptions, [
      { kind: "film" },
      { kind: "scene", name: "wide" },
      { kind: "scene", name: "close" },
      ...named.map((name: string) => ({ kind: "viewpoint", name })),
      { kind: "fixed" },
    ]);
  });

  test("offers no free camera of a subject drawn only as composed", (): void => {
    const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({
      instance: {
        scene: new THREE.Scene(),
        views: { wide: () => ({ position: { x: 0, y: 0, z: 5 }, target: { x: 0, y: 0, z: 0 } }) },
        asComposed: true,
        ...{ width: 320, height: 240, durationSeconds: 2, fps: 24 },
      },
      seconds: 0,
    });
    assert.deepEqual(facts.views, ["wide"]);
    assert.deepEqual(facts.viewOptions, [{ kind: "film" }, { kind: "scene", name: "wide" }]);
  });

  test("orders the subject's events and leaves out those off its clock", (): void => {
    const event = (seconds: number, id: string) => ({ id, seconds, label: id });
    const facts: IAutoMovieViewerInspectorScene.IFacts = readInspectorFacts({
      instance: {
        scene: new THREE.Scene(),
        events: [event(2, "end"), event(-0.5, "lead-in"), event(0, "start"), event(2.5, "late"), event(1, "thunder")],
        width: 1,
        height: 1,
        durationSeconds: 2,
        fps: 24,
      },
      seconds: 0,
    });
    assert.deepEqual(facts.events.map(({ id }): string => id), ["start", "thunder", "end"]);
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
    assert.deepEqual(facts.events, []);
  });
});
