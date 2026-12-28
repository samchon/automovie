import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionFocus,
  IAutoMovieInspectionView,
} from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawView,
  type IAutoMovieRenderViewerSubjectBounds,
} from "@automovie/render";
import * as THREE from "three";

import { resolveInspectorCamera } from "./resolveInspectorCamera";

describe("resolveInspectorCamera", (): void => {
  const BOUNDS: IAutoMovieRenderViewerSubjectBounds = {
    min: { x: -1, y: 0, z: -1 },
    max: { x: 1, y: 2, z: 1 },
  };

  /** What the resolver and the inspection's bounds were asked, and the cameras. */
  interface IResolved {
    camera: THREE.Camera;
    resolved: THREE.PerspectiveCamera;
    asked: AutoMovieRenderInspectionCamera.IResolveViewProps[];
    /** The camera that stood in for the delivery camera. */
    copy: THREE.Camera;
    focuses: (IAutoMovieInspectionFocus | null | undefined)[];
    delivery: THREE.PerspectiveCamera;
    /** What the view told of its focus. */
    unframed: string[];
  }

  /**
   * Resolve `text` for a 640 by 320 subject whose delivery camera has aspect
   * `aspect`, with the subject's own `views` when given, to a camera of this
   * scale.
   */
  function resolve(
    text: string,
    aspect: number,
    views?: Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>>,
    scale: number = 1,
    unfocused: boolean = false,
  ): IResolved {
    const delivery: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, aspect);
    const resolved: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    resolved.scale.setScalar(scale);
    resolved.updateMatrixWorld();
    const asked: AutoMovieRenderInspectionCamera.IResolveViewProps[] = [];
    const focuses: (IAutoMovieInspectionFocus | null | undefined)[] = [];
    const unframed: string[] = [];
    const { camera }: { camera: THREE.Camera } = resolveInspectorCamera({
      resolveView: (
        props: AutoMovieRenderInspectionCamera.IResolveViewProps,
      ): AutoMovieRenderInspectionCamera.IResolveViewResult => {
        asked.push(props);
        return {
          camera: resolved,
          record: {
            view: props.text,
            projection: "perspective",
            position: { x: 0, y: 0, z: 5 },
            target: { x: 0, y: 0, z: 0 },
            up: { x: 0, y: 1, z: 0 },
            fovDeg: 50,
            metresPerPixel: null,
            near: 0.1,
            far: 100,
          },
        };
      },
      copyCamera: AutoMovieRenderInspectionCamera.createCopy(),
      instance: {
        camera: delivery,
        width: 640,
        height: 320,
        ...(views === undefined ? {} : { views }),
      },
      text,
      inspection: {
        bounds: (
          focus?: IAutoMovieInspectionFocus | null,
        ): IAutoMovieRenderViewerSubjectBounds | null => {
          focuses.push(focus);
          return unfocused && focus ? null : BOUNDS;
        },
      },
      seconds: 1.5,
      unframed: ({ reason }): void => void unframed.push(reason),
    });
    return { camera, resolved, asked, copy: asked[0]!.camera, focuses, delivery, unframed };
  }

  test("gives a stand-in of the delivery camera the raster's aspect, and the delivery camera nothing", (): void => {
    // The 640 by 320 raster has aspect 2.
    const expected: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 2);
    for (const aspect of [1, 2]) {
      const { copy, delivery } = resolve("front", aspect);
      assert.notEqual(copy, delivery);
      assert.deepEqual(
        copy.projectionMatrix.elements,
        expected.projectionMatrix.elements,
      );
      assert.equal(delivery.aspect, aspect);
      assert.deepEqual(
        delivery.projectionMatrix.elements,
        new THREE.PerspectiveCamera(50, aspect).projectionMatrix.elements,
      );
    }
  });

  test("refuses a view whose camera can draw nothing", (): void => {
    assert.throws((): unknown => resolve("front", 2, undefined, 0), /cannot draw/u);
  });

  test("frames a named view on the inspection's bounds of its focus", (): void => {
    const named: IResolved = resolve("front", 2);
    const view: IAutoMovieInspectionView =
      AutoMovieRenderInspectionRequest.parseView("front");
    assert.equal(view.type, "named");
    assert.deepEqual(named.focuses, [view.type === "named" ? view.focus : undefined]);
    assert.equal(named.camera, named.resolved);
    assert.deepEqual(named.asked, [
      {
        view,
        text: "front",
        bounds: BOUNDS,
        camera: named.copy,
        seconds: 1.5,
        width: 640,
        height: 320,
      },
    ]);
  });

  test("frames all that is drawn when the focus frames nothing, and tells it", (): void => {
    const missed: IResolved = resolve("front@focus=nobody", 2, undefined, 1, true);
    assert.deepEqual(missed.asked[0]?.bounds, BOUNDS);
    assert.equal(missed.unframed.length, 1);
    assert.match(missed.unframed[0]!, /"front@focus=nobody" matches nothing drawn/u);
    assert.deepEqual(resolve("front@focus=hero", 2).unframed, []);
  });

  test("asks no bounds for a placed view and passes the subject's own views", (): void => {
    const text: string = "0,0,5:0,0,0";
    const views: Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> = {};
    const placed: IResolved = resolve(text, 2, views);
    assert.deepEqual(placed.focuses, []);
    assert.equal(placed.asked.length, 1);
    assert.equal(placed.asked[0]?.bounds, null);
    assert.equal(placed.asked[0]?.views, views);
    assert.deepEqual(placed.asked[0]?.view, AutoMovieRenderInspectionRequest.parseView(text));
  });

  test("skips scene bounds for film and subject-owned named views while still framing fitted viewpoints", (): void => {
    const film: IResolved = resolve("film", 2);
    assert.deepEqual(film.focuses, []);
    assert.equal(film.asked[0]?.bounds, null);

    const ownViews: Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> = {
      heroCam: (): IAutoMovieRenderDrawView => ({
        position: { x: 0, y: 1, z: 3 },
        target: { x: 0, y: 1, z: 0 },
      }),
    };
    const subjectView: IResolved = resolve("heroCam", 2, ownViews);
    assert.deepEqual(subjectView.focuses, []);
    assert.equal(subjectView.asked[0]?.bounds, null);

    // Positive control: a fitted viewpoint not in subject views still requests bounds.
    const fitted: IResolved = resolve("front", 2, ownViews);
    assert.equal(fitted.focuses.length, 1);
    assert.deepEqual(fitted.asked[0]?.bounds, BOUNDS);
  });
});
