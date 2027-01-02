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
import type { AutoMovieViewer } from "@automovie/viewer";
import * as THREE from "three";

import type { IGalleryAdapter } from "../IGalleryAdapter";
import type { IGalleryRequest } from "../structures/IGalleryRequest";
import type { IGalleryView } from "../structures/IGalleryView";
import type { NamedView } from "../../stage/NamedView";
import { ViewReach } from "../../stage/ViewReach";
import { lightSubject } from "../../stage/lightSubject";
import { tokenColor } from "../../stage/tokenColor";
import { viewAngles } from "../../stage/viewAngles";
import { GalleryArchetype } from "./GalleryArchetype";
import { prepareGalleryMarks } from "./prepareGalleryMarks";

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
  /** An affordance id over the canvas, with its size as the page's styles draw it. */
  interface ITag {
    /** The element that shows the id. */
    element: HTMLElement;

    /** Its width, pixels. */
    width: number;

    /** Its height, pixels. */
    height: number;

    /** The label's inset, also used to leave its contact visible. */
    gap: number;
  }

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
   * @param start The viewer's frame loop.
   * @returns The stage.
   */
  export function mount(
    canvas: HTMLCanvasElement,
    labels: HTMLElement,
    start: (...args: Parameters<typeof AutoMovieViewer.mount>) => Pick<AutoMovieViewer.IHandle, "stop">,
  ): IGalleryAdapter.IStage {
    const scene: THREE.Scene = new THREE.Scene();
    lightSubject(scene);

    // The viewport's colours follow the page's theme through two custom
    // properties, read again whenever the theme changes.
    let dirty = true;
    function paint(): void {
      dirty = true;
      scene.background = tokenColor(canvas, "--am-viewport");
      gridColor.copy(tokenColor(canvas, "--am-viewport-grid"));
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
    let { azimuth, elevation }: viewAngles.IAngles = viewAngles("three-quarter");
    let radius: number = 1;
    let distance: number = ViewReach.whole(camera, radius);

    let gridCell: number = ViewReach.cell(radius);
    let content: IContent | null = null;
    let inspection: IAutoMovieRenderInspectionHandle | null = null;
    const tags: Map<string, ITag> = new Map();
    const projected: THREE.Vector3 = new THREE.Vector3();

    const viewer = start(
      canvas,
      scene,
      camera,
      (): AutoMovieViewer.FrameOutcome => {
        ViewReach.stand(camera, target, { azimuth, elevation }, distance);
        camera.updateMatrixWorld(true);

        // Each affordance id sits over its contact, hidden when the contact
        // is behind the camera.
        const width: number = canvas.clientWidth;
        const height: number = canvas.clientHeight;
        const placed: { x: number; y: number; tag: ITag }[] = [];
        for (const anchor of content?.anchors ?? []) {
          const tag: ITag | undefined = tags.get(anchor.id);
          if (tag === undefined) continue;
          const { style }: HTMLElement = tag.element;
          projected.copy(anchor.at).project(camera);
          style.display = projected.z > 1 || projected.z < -1 ? "none" : "";
          if (style.display === "none") continue;

          // Turn the label towards the picture at the right edge. Keep the
          // placed labels in reading order to scan their free vertical gaps once.
          const point: number = ((projected.x + 1) / 2) * width;
          const right: number = point + tag.gap;
          const x: number = Math.max(0, Math.min(width - tag.width,
            right + tag.width <= width ? right : point - tag.gap - tag.width,
          ));
          const natural: number = Math.max(0, Math.min(height - tag.height,
            ((1 - projected.y) / 2) * height + tag.gap,
          ));
          let y: number = natural;
          let best: number = Infinity;
          let top: number = 0;
          for (let index: number = 0; index <= placed.length; index++) {
            const other = placed[index];
            if (other && (x >= other.x + other.tag.width || x + tag.width <= other.x))
              continue;
            const bottom: number = (other?.y ?? height) - tag.height;
            if (top <= bottom) {
              const candidate: number = Math.max(top, Math.min(bottom, natural));
              const offset: number = Math.abs(candidate - natural);
              if (offset < best) {
                best = offset;
                y = candidate;
              }
              if (best === 0) break;
            }
            if (other) top = Math.max(top, other.y + other.tag.height);
          }
          let slot: number = placed.length;
          while (slot > 0 && placed[slot - 1]!.y > y) --slot;
          placed.splice(slot, 0, { x, y, tag });
          style.transform = `translate(${x}px, ${y}px)`;
        }
        // The stage only moves the camera and its tags; the mount draws.
        return false;
      },
      {
        shouldDraw: () => dirty,
        onDrawn: () => {
          dirty = false;
        },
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
      dirty = true;
      azimuth = (azimuth + byAzimuth) % 360;
      elevation = Math.min(89, Math.max(-20, elevation + byElevation));
      distance = ViewReach.distance(camera, radius, distance * zoom);
      ViewReach.fitDepth(camera, radius, distance);
    }

    /** Put the camera where the whole subject fits the view. */
    function whole(view: NamedView.Name): void {
      dirty = true;
      ({ azimuth, elevation } = viewAngles(view));
      distance = ViewReach.whole(camera, radius);
      ViewReach.fitDepth(camera, radius, distance);
    }

    /** Put the camera back on the whole subject and lay the floor under it. */
    function frame(box: THREE.Box3): void {
      box.expandByPoint(new THREE.Vector3(box.min.x, 0, box.min.z));
      // A model without a drawn part still has a size to frame.
      radius = Math.max(1e-3, box.getSize(new THREE.Vector3()).length() / 2);
      box.getCenter(target);
      whole("three-quarter");

      gridCell = ViewReach.cell(radius);
      const lines: number[] = ViewReach.floor(box, gridCell);
      removeGrid();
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

    function removeGrid(): void {
      grid?.removeFromParent();
      grid?.geometry.dispose();
      grid = null;
    }

    function clear(): void {
      dirty = true;
      inspection?.restore();
      inspection = null;
      content?.object.removeFromParent();
      content?.release();
      content = null;
      labels.replaceChildren();
      tags.clear();
    }

    let revision = 0;
    async function show(
      request: IGalleryRequest,
      reframe: boolean,
    ): Promise<IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>> {
      const current = ++revision;
      // Let the page paint its busy state before the synchronous build.
      await new Promise<void>((resolve) => setTimeout(resolve, 30));
      if (current !== revision) throw new DOMException("The request was superseded.", "AbortError");
      clear();
      try {
        const prepared = archetype(request);
        let made: IArchetypeView;
        if (prepared.success) made = prepared.value;
        else if (prepared.value !== null) made = prepared.value;
        else {
          removeGrid();
          return { ...prepared, value: null };
        }
        content = made.content;
        scene.add(content.object);
        content.object.updateMatrixWorld(true);
        if (reframe || grid === null)
          frame(made.bounds ?? new THREE.Box3().setFromObject(content.object));

        if (request.affordances && content.marks.length !== 0) {
          inspection = AutoMovieRenderInspection.apply({
            scene,
            request: AutoMovieRenderInspectionRequest.parseRequest(
              (name: string): string | null =>
                name === "marks" ? "affordance/*" : null,
            ),
            marks: content.marks,
          });
          const elements: HTMLElement[] = [];
          for (const anchor of content.anchors) {
            const element: HTMLElement = document.createElement("span");
            element.className = "am-viewport-tag";
            element.textContent = anchor.id;
            labels.append(element);
            elements.push(element);
          }
          for (const element of elements) {
            const box: DOMRect = element.getBoundingClientRect();
            tags.set(element.textContent!, {
              element,
              width: Math.ceil(box.width),
              height: Math.ceil(box.height),
              gap: parseFloat(getComputedStyle(element).paddingLeft),
            });
          }
        }
        return { ...prepared, value: { ...made.view, grid: gridCell } };
      } catch (error) {
        clear();
        removeGrid();
        throw error;
      }
    }

    return {
      show,
      orbit,
      view: whole,
      unmount: (): void => {
        ++revision;
        themed.disconnect();
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        canvas.removeEventListener("wheel", wheel);
        clear();
        removeGrid();
        gridMaterial.dispose();
        viewer.stop();
      },
    };
  }

  /** A drawn model and its display listing. */
  interface IArchetypeView {
    content: IContent;
    bounds: THREE.Box3 | undefined;
    view: Omit<IGalleryView, "grid">;
  }

  /** Build an archetype and its affordance marks. */
  function archetype(request: IGalleryRequest): IAutoMovieResult<IArchetypeView, IAutoMovieError, IArchetypeView | null> {
    const prepared: ReturnType<typeof GalleryArchetype.build> = GalleryArchetype.build(request);
    let built: GalleryArchetype.IBuilt;
    if (prepared.success) built = prepared.value;
    else if (prepared.value !== null) built = prepared.value;
    else return { ...prepared, value: null };
    // Each request supplies its own pose. Only its scene data goes on stage.
    built.archetype.reader.close?.();
    const model: IAutoMovieRenderModelObject =
      AutoMovieRenderSceneLayout.buildModel(built.archetype);
    model.object.name = "subject";
    const { marks, anchors, bounds } = prepareGalleryMarks(
      built.archetype, model.object, request.affordances,
    );
    const value: IArchetypeView = {
      bounds,
      content: {
        object: model.object,
        marks,
        anchors,
        release: AutoMovieRenderSceneResource.createSubtreeRetirement(
          model.object,
        ),
      },
      view: built.view,
    };
    return { ...prepared, value };
  }
}
