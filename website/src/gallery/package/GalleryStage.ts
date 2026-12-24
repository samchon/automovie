import { AutoMovieGeometryAffordanceMarks } from "@automovie/geometry";
import type { IAutoMovieError, IAutoMovieMark, IAutoMovieResult } from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionRequest,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import { AutoMovieViewer } from "@automovie/viewer";
import * as THREE from "three";

import type { IGalleryAdapter } from "../IGalleryAdapter";
import type { IGalleryRequest } from "../structures/IGalleryRequest";
import type { IGalleryView } from "../structures/IGalleryView";
import { ViewReach } from "../../stage/ViewReach";
import { GalleryArchetype } from "./GalleryArchetype";

/**
 * The gallery's drawing: one subject on a floor grid, turned by an orbiting
 * camera.
 *
 * Everything drawn comes from the packages. A model is built by `render`'s
 * `buildModel`, the affordance marks by `AutoMovieGeometryAffordanceMarks` and
 * drawn by `render`'s inspection, and the canvas loop is `viewer`'s
 * `AutoMovieViewer.mount`. This module owns only the camera's orbit and where
 * the affordance ids are placed over the canvas.
 */
export namespace GalleryStage {
  /** Maximum affordance mark arrow length, metres, matching the geometry default. */
  const LONGEST_MARK_ARROW: number = 0.12;

  /**
   * The camera's distance from a subject, in diagonals of the subject's box:
   * far enough that the whole box and its marks fit the view.
   */
  const DISTANCE: number = 2.2;

  /**
   * Pixels one character of an affordance id advances, at the tag's 12 px
   * monospaced face.
   */
  const TAG_ADVANCE: number = 7.3;

  /** Pixels of padding and margin around an affordance id. */
  const TAG_PADDING: number = 14;

  /** Pixels from one line of affordance ids to the next. */
  const TAG_LINE: number = 19;

  /**
   * The direction each named view looks from, as azimuth and elevation in
   * degrees.
   */
  const VIEWS: Readonly<
    Record<IGalleryAdapter.View, readonly [number, number]>
  > = {
    front: [0, 5],
    back: [180, 5],
    left: [90, 5],
    right: [-90, 5],
    top: [0, 89],
    quarter: [35, 22],
  };

  /** What is drawn now, and how to release it. */
  interface IContent {
    /** The object in the scene. */
    object: THREE.Object3D;

    /** The affordance marks, when the subject has any. */
    marks: IAutoMovieMark[];

    /** Where each affordance id is placed, in the world. */
    anchors: { id: string; at: THREE.Vector3 }[];

    /** Release the object's geometry and materials. */
    release(): void;
  }

  /**
   * Start drawing into a canvas.
   *
   * @param canvas The canvas.
   * @param labels The element over the canvas that holds the affordance ids.
   * @returns The stage.
   */
  export function mount(
    canvas: HTMLCanvasElement,
    labels: HTMLElement,
  ): IGalleryAdapter.IStage {
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key: THREE.DirectionalLight = new THREE.DirectionalLight(
      0xffffff,
      1.8,
    );
    key.position.set(1.5, 3, 2.5);
    scene.add(key, key.target);

    // The viewport's colours follow the page's theme through two custom
    // properties, read again whenever the theme changes.
    function paint(): void {
      const style: CSSStyleDeclaration = getComputedStyle(canvas);
      scene.background = new THREE.Color(
        style.getPropertyValue("--am-viewport").trim() || "#eef1f5",
      );
      gridColor.set(
        style.getPropertyValue("--am-viewport-grid").trim() || "#c3c8d0",
      );
    }
    const gridColor: THREE.Color = new THREE.Color();
    const gridMaterial: THREE.LineBasicMaterial = new THREE.LineBasicMaterial({
      color: gridColor,
    });
    let grid: THREE.LineSegments | null = null;
    paint();

    // The constructor copies the colour, so the material is handed the
    // colour object itself and a later repaint recolours the grid.
    gridMaterial.color = gridColor;
    const themed: MutationObserver = new MutationObserver(paint);
    themed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });

    // The camera orbits a target at a distance; every control changes these
    // four numbers and the frame loop places the camera from them. The first
    // subject drawn sets the target, its radius and the distance.
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(35, 1);
    const target: THREE.Vector3 = new THREE.Vector3();
    let azimuth: number = VIEWS.quarter[0];
    let elevation: number = VIEWS.quarter[1];
    let radius: number = 1;
    let distance: number = 2 * DISTANCE;

    let gridCell: number = ViewReach.cell(radius);
    let content: IContent | null = null;
    let inspection: IAutoMovieRenderInspectionHandle | null = null;
    const tags: Map<string, HTMLElement> = new Map();
    const projected: THREE.Vector3 = new THREE.Vector3();

    const viewer: AutoMovieViewer.IHandle = AutoMovieViewer.mount(
      canvas,
      scene,
      camera,
      (): AutoMovieViewer.FrameOutcome => {
        const a: number = THREE.MathUtils.degToRad(azimuth);
        const e: number = THREE.MathUtils.degToRad(elevation);
        camera.position.set(
          target.x + distance * Math.cos(e) * Math.sin(a),
          target.y + distance * Math.sin(e),
          target.z + distance * Math.cos(e) * Math.cos(a),
        );
        camera.lookAt(target);
        camera.updateMatrixWorld(true);

        // Each affordance id sits over its contact, hidden when the contact
        // is behind the camera.
        const width: number = canvas.clientWidth;
        const height: number = canvas.clientHeight;
        const placed: { x: number; y: number; w: number }[] = [];
        for (const anchor of content?.anchors ?? []) {
          const tag: HTMLElement | undefined = tags.get(anchor.id);
          if (tag === undefined) continue;
          projected.copy(anchor.at).project(camera);
          tag.style.display = projected.z > 1 || projected.z < -1 ? "none" : "";
          if (tag.style.display === "none") continue;

          // Contacts that project onto one place would stack their ids on
          // top of each other, so an id moves down a line until it is clear
          // of the ones placed before it.
          const w: number = anchor.id.length * TAG_ADVANCE + TAG_PADDING;
          const x: number = ((projected.x + 1) / 2) * width;
          let y: number = ((1 - projected.y) / 2) * height;
          const natural: number = y;
          for (let tries: number = 1; tries <= 10; tries++) {
            const hit: boolean = placed.some(
              (other: { x: number; y: number; w: number }): boolean =>
                x < other.x + other.w &&
                other.x < x + w &&
                Math.abs(y - other.y) < TAG_LINE,
            );
            if (!hit) break;

            // One line down, one up, two down, two up: the nearest free line.
            y =
              natural +
              (tries % 2 === 1 ? 1 : -1) * Math.ceil(tries / 2) * TAG_LINE;
          }
          placed.push({ x, y, w });
          tag.style.transform = `translate(${x}px, ${y}px)`;
        }
        // The stage only moves the camera and its tags; the mount draws.
        return false;
      },
    );

    // Dragging turns the camera; the wheel and a pinch change its distance.
    let dragging: { x: number; y: number } | null = null;
    function down(event: PointerEvent): void {
      dragging = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent): void {
      if (dragging === null) return;
      orbit(
        -(event.clientX - dragging.x) * 0.4,
        (event.clientY - dragging.y) * 0.4,
        1,
      );
      dragging = { x: event.clientX, y: event.clientY };
    }
    function up(): void {
      dragging = null;
    }
    function wheel(event: WheelEvent): void {
      // The page scrolls as usual unless the pointer is held to zoom, so a
      // reader scrolling past the canvas is not caught in it.
      if (
        !event.ctrlKey &&
        !event.shiftKey &&
        document.activeElement !== canvas
      )
        return;
      event.preventDefault();
      orbit(0, 0, event.deltaY > 0 ? 1.1 : 1 / 1.1);
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false });

    function orbit(byAzimuth: number, byElevation: number, zoom: number): void {
      azimuth = (azimuth + byAzimuth) % 360;
      elevation = Math.min(89, Math.max(-20, elevation + byElevation));
      distance = ViewReach.distance(camera, radius, distance * zoom);
      ViewReach.fitDepth(camera, radius, distance);
    }

    /** Put the camera where the whole subject fits the view. */
    function whole(view: IGalleryAdapter.View): void {
      [azimuth, elevation] = VIEWS[view];
      distance = 2 * radius * DISTANCE;
      ViewReach.fitDepth(camera, radius, distance);
    }

    /** Put the camera back on the whole subject and lay the floor under it. */
    function frame(object: THREE.Object3D): void {
      const box: THREE.Box3 = new THREE.Box3().setFromObject(object);
      box.expandByPoint(new THREE.Vector3(box.min.x, 0, box.min.z));
      // A model without a drawn part still has a size to frame.
      radius = Math.max(1e-3, box.getSize(new THREE.Vector3()).length() / 2);
      box.getCenter(target);
      whole("quarter");

      gridCell = ViewReach.cell(radius);
      const lines: number[] = ViewReach.floor(box, gridCell);
      if (grid !== null) {
        grid.removeFromParent();
        grid.geometry.dispose();
      }
      grid = new THREE.LineSegments(
        new THREE.BufferGeometry().setAttribute(
          "position",
          new THREE.Float32BufferAttribute(lines, 3),
        ),
        gridMaterial,
      );
      grid.name = "ground";
      AutoMovieRenderSceneRenderMode.markHelper(grid);
      scene.add(grid);
    }

    function clear(): void {
      inspection?.restore();
      inspection = null;
      content?.object.removeFromParent();
      content?.release();
      content = null;
      for (const tag of tags.values()) tag.remove();
      tags.clear();
    }

    return {
      show: async (
        request: IGalleryRequest,
        reframe: boolean,
      ): Promise<IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>> => {
        // Let the page paint its busy state before the synchronous build.
        await new Promise((resolve: (value: void) => void): void => {
          setTimeout(resolve, 30);
        });
        const prepared: ReturnType<typeof archetype> = archetype(request);
        let made: IArchetypeView;
        if (prepared.success) made = prepared.value;
        else if (prepared.value !== null) made = prepared.value;
        else return { ...prepared, value: null };
        clear();
        content = made.content;
        scene.add(content.object);
        content.object.updateMatrixWorld(true);
        if (reframe || grid === null) frame(content.object);

        if (request.affordances && content.marks.length !== 0) {
          inspection = AutoMovieRenderInspection.apply({
            scene,
            request: AutoMovieRenderInspectionRequest.parseRequest(
              (name: string): string | null =>
                name === "marks" ? "affordance/*" : null,
            ),
            marks: content.marks,
          });
          for (const anchor of content.anchors) {
            const tag: HTMLElement = document.createElement("span");
            tag.className = "am-viewport-tag";
            tag.textContent = anchor.id;
            labels.append(tag);
            tags.set(anchor.id, tag);
          }
        }
        return { ...prepared, value: { ...made.view, grid: gridCell } };
      },
      orbit,
      view: whole,
      unmount: (): void => {
        themed.disconnect();
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        canvas.removeEventListener("wheel", wheel);
        clear();
        if (grid !== null) grid.geometry.dispose();
        gridMaterial.dispose();
        viewer.stop();
      },
    };
  }

  /** A drawn model and its display listing. */
  interface IArchetypeView {
    content: IContent;
    view: Omit<IGalleryView, "grid">;
  }

  /** Build an archetype and its affordance marks. */
  function archetype(request: IGalleryRequest): IAutoMovieResult<IArchetypeView, IAutoMovieError, IArchetypeView | null> {
    const prepared: ReturnType<typeof GalleryArchetype.build> = GalleryArchetype.build(request);
    let built: GalleryArchetype.IBuilt;
    if (prepared.success) built = prepared.value;
    else if (prepared.value !== null) built = prepared.value;
    else return { ...prepared, value: null };
    const model: IAutoMovieRenderModelObject =
      AutoMovieRenderSceneLayout.buildModel(built.archetype);
    model.object.name = "subject";
    const box: THREE.Box3 = new THREE.Box3().setFromObject(model.object);
    // An arrow a fifth of the model's diagonal, never longer than
    // 0.12 m, so a mug's contacts are not drawn larger than the mug.
    const arrow: number = Math.max(
      0.01,
      Math.min(
        LONGEST_MARK_ARROW,
        0.2 * box.getSize(new THREE.Vector3()).length(),
      ),
    );
    const value: IArchetypeView = {
      content: {
        object: model.object,
        marks: AutoMovieGeometryAffordanceMarks.of({
          path: "subject",
          affordances: built.archetype.affordances,
          arrow,
        }),
        anchors: built.archetype.affordances.map((affordance) => ({
          id: affordance.id,
          at: new THREE.Vector3(
            affordance.frame.translation.x,
            affordance.frame.translation.y,
            affordance.frame.translation.z,
          ),
        })),
        release: AutoMovieRenderSceneResource.createSubtreeRetirement(
          model.object,
        ),
      },
      view: built.view,
    };
    return { ...prepared, value };
  }
}
