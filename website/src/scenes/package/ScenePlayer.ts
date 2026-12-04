import {
  AutoMovieRenderFrameGrid,
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSceneResource,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import * as THREE from "three";

import { BakedClient } from "../../baked/BakedClient";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { TakeClient } from "../../takes/TakeClient";
import type { ITake } from "../../takes/structures/ITake";
import { SCENE_REFUSAL } from "../SCENE_REFUSAL";
import { SceneTrack } from "../SceneTrack";
import { computeSceneTake } from "../computeSceneTake";
import type { IScene } from "../structures/IScene";
import type { IScenePlayer } from "../structures/IScenePlayer";
import { SceneArchetype } from "./SceneArchetype";
import { scenePracticalLight } from "./scenePracticalLight";

/** A polygon drawing and its reusable pose input. */
interface IFigureDrawing {
  drawing: AutoMovieRenderHumanPolygon.IDrawing;
  offset: number;
  pose: { posed: SceneTrack.IPlacement[] };
}

/** One drawn prop frame or part and its packed entry. */
interface IPropBinding {
  target: THREE.Object3D;
  offset: number;
}

/** A prop's moving targets and timed practical lights. */
interface IPropDrawing {
  bindings: IPropBinding[];

  /** Each light's setter for a film second. */
  lights: ((seconds: number) => void)[];
}

/**
 * Plays a take the take worker computed: the polygon man of every performer,
 * drawn by `@automovie/render` from the take's rest bones, and every placed
 * archetype, posed at any second from the take's track. This module computes no
 * motion and imports neither the motion nor the Human package.
 */
export namespace ScenePlayer {
  /** Metres between the floor grid's lines. */
  const CELL: number = 0.5;

  /** The directions, from the action's middle, each named view looks from. */
  const VIEWS: Readonly<Record<IScene.ICamera["view"], THREE.Vector3>> = {
    "three-quarter": new THREE.Vector3(0.62, 0.42, 0.66).normalize(),
    front: new THREE.Vector3(0, 0.28, 1).normalize(),
    side: new THREE.Vector3(1, 0.28, 0).normalize(),
    top: new THREE.Vector3(0, 1, 0.02).normalize(),
  };

  /**
   * Compute one take of a scene and build its player.
   *
   * A refusal of a scene whose record marks `refusedUntil` is thrown as an
   * error named `SCENE_REFUSAL`, its message the packages' words, which the
   * view shows as the scene's known refusal; any other refusal is an error,
   * since an unmarked scene record must plan.
   *
   * @param scene The scene's record.
   * @param take The take's index.
   * @param signal Aborted when the view stops waiting.
   * @param baked Where the first take was baked, which plays from its bytes; a
   *   take never baked is computed instead.
   * @returns The player.
   * @throws {Error} When the packages refuse the take, the worker fails, a
   *   baked take is broken, or `signal` aborts.
   */
  export async function load(
    scene: IScene,
    take: number,
    signal?: AbortSignal,
    baked?: BakedClient.Kind,
  ): Promise<IScenePlayer> {
    // A take the build computed plays at once; the worker computes it only
    // when the site was served without a bake.
    if (baked !== undefined && take === 0) {
      let read: ITake | null = null;
      try {
        read = await BakedClient.take(baked, scene.id);
      } catch (error: unknown) {
        // Only a take that was never baked falls back; a broken one fails.
        if (!(error instanceof Error) || error.name !== BakedClient.MISSING)
          throw error;
      }
      if (signal?.aborted === true)
        throw new DOMException("The view stopped waiting.", "AbortError");
      if (read !== null) return build(scene, read);
    }
    const result: TakeClient.Result = await computeSceneTake(
      scene,
      take,
      signal,
    );
    if (result.kind === "take") return build(scene, result.take);
    if (scene.refusedUntil !== undefined) {
      const refused: Error = new Error(result.refusal.message);
      refused.name = SCENE_REFUSAL;
      throw refused;
    }
    throw new Error(
      `The packages refused the scene ${scene.id}, take ${take}: ${result.refusal.message}`,
    );
  }

  /** Build the scene of a computed take. */
  function build(record: IScene, take: ITake): IScenePlayer {
    const track: SceneTrack.ITrack = take.track;
    const { width, offsets, at }: SceneTrack.IReader = SceneTrack.prepare(track);
    if (
      take.duration < 0 ||
      track.fps <= 0 ||
      track.frames < 1 ||
      (track.duration !== undefined &&
        (track.duration !== take.duration ||
          track.frames !==
            AutoMovieRenderFrameGrid.last(take.duration, track.fps) + 1)) ||
      width === 0 ||
      track.orders.length !== take.figures.length + take.props.length ||
      track.orders.some((order: string[]): boolean => order.length === 0) ||
      track.values.length !== track.frames * width
    )
      throw new Error(`The scene ${record.id} has no trackable take.`);
    const scene: THREE.Scene = new THREE.Scene();
    const style: CSSStyleDeclaration = getComputedStyle(
      document.documentElement,
    );
    scene.background = new THREE.Color(
      style.getPropertyValue("--am-viewport").trim() || "#e9e6df",
    );
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8d8a83, 1.2));
    const sun: THREE.DirectionalLight = new THREE.DirectionalLight(
      0xffffff,
      1.5,
    );
    sun.position.set(2, 4, 3);
    scene.add(sun);
    const disposers: (() => void)[] = [];

    // Each figure under the matrix that puts Human's own frame in the world.
    const opening: SceneTrack.Read = at(0);
    const reflect: THREE.Matrix4 = new THREE.Matrix4().fromArray(
      take.reflection,
    );
    const figures: IFigureDrawing[] = take.figures.map(
      (figure: ITake.IFigure, i: number): IFigureDrawing => {
        const offset: number = offsets[i]!;
        const posed: SceneTrack.IPlacement[] = track.orders[i]!.map(
          (bone: string, entry: number): SceneTrack.IPlacement => {
            const placement: SceneTrack.IPlacement = {
              bone,
              position: [0, 0, 0],
              rotation: [0, 0, 0, 1],
            };
            opening(offset + entry * SceneTrack.STRIDE, placement);
            return placement;
          },
        );
        const drawing: AutoMovieRenderHumanPolygon.IDrawing =
          AutoMovieRenderHumanPolygon.build({ bones: figure.bones, posed });
        const group: THREE.Group = new THREE.Group();
        group.matrixAutoUpdate = false;
        group.matrix.copy(reflect);
        group.add(drawing.object);
        scene.add(group);
        disposers.push((): void => drawing.dispose());
        return { drawing, offset, pose: { posed } };
      },
    );

    // Each prop as its archetype, moved by its frame.
    const objects: readonly IPlaygroundComposition.IObject[] =
      record.composition?.objects ?? [];
    const props: IPropDrawing[] = take.props.map(
      (subject: string, i: number): IPropDrawing => {
        const placed: IPlaygroundComposition.IObject | undefined = objects.find(
          (o: IPlaygroundComposition.IObject): boolean => o.subject === subject,
        );
        const group: THREE.Group = new THREE.Group();
        const order: string[] = track.orders[figures.length + i]!;
        const offset: number = offsets[figures.length + i]!;
        const bindings: IPropBinding[] = [{ target: group, offset }];
        const lights: ((seconds: number) => void)[] = [];
        if (placed !== undefined) {
          const archetype: SceneArchetype.Model = SceneArchetype.model(placed);
          const model: IAutoMovieRenderModelObject =
            AutoMovieRenderSceneLayout.buildModel(archetype);
          group.add(model.object);
          for (let entry: number = 1; entry < order.length; entry++) {
            const target: THREE.Object3D | undefined = model.parts.get(
              order[entry]!.slice(SceneTrack.PROP_PART.length),
            );
            if (target !== undefined)
              bindings.push({
                target,
                offset: offset + entry * SceneTrack.STRIDE,
              });
          }
          for (const light of record.practicalLights ?? [])
            if (light.prop === subject)
              lights.push(
                scenePracticalLight(group, archetype, take.timeline, light),
              );
          disposers.push(
            AutoMovieRenderSceneResource.createSubtreeRetirement(model.object),
          );
        }
        scene.add(group);
        return { bindings, lights };
      },
    );

    const propTransform: SceneTrack.ITransform = {
      position: [0, 0, 0],
      rotation: [0, 0, 0, 1],
    };
    function placeProp(binding: IPropBinding, read: SceneTrack.Read): void {
      read(binding.offset, propTransform);
      binding.target.position.fromArray(propTransform.position);
      binding.target.quaternion.fromArray(propTransform.rotation);
    }
    function poseProps(read: SceneTrack.Read, seconds: number): void {
      for (const { bindings, lights } of props) {
        placeProp(bindings[0]!, read);
        for (const setLight of lights) setLight(seconds);
        for (let i: number = 1; i < bindings.length; i++)
          placeProp(bindings[i]!, read);
      }
    }
    function seek(seconds: number): void {
      const read: SceneTrack.Read = at(seconds);
      for (const { drawing, offset, pose } of figures) {
        for (let i: number = 0; i < pose.posed.length; i++)
          read(offset + i * SceneTrack.STRIDE, pose.posed[i]!);
        drawing.setPose(pose);
      }
      poseProps(read, seconds);
    }
    poseProps(opening, 0);

    // Start with the drawn bodies and props, then include every recorded
    // position. Interpolated positions lie between the recorded endpoints.
    const box: THREE.Box3 = new THREE.Box3().setFromObject(scene);
    const point: THREE.Vector3 = new THREE.Vector3();
    const propFrame: THREE.Vector3 = new THREE.Vector3();
    const propRotation: THREE.Quaternion = new THREE.Quaternion();
    const values: SceneTrack.Values = track.values;
    const figureWidth: number = offsets[figures.length] ?? width;
    for (let base: number = 0; base < values.length; base += width) {
      for (
        let offset: number = base;
        offset < base + figureWidth;
        offset += SceneTrack.STRIDE
      )
        box.expandByPoint(
          point
            .fromArray(values, offset)
            .divideScalar(SceneTrack.POSITION_SCALE)
            .applyMatrix4(reflect),
        );
      for (
        let group: number = figures.length;
        group < offsets.length;
        group++
      ) {
        const first: number = base + offsets[group]!;
        const end: number = base + (offsets[group + 1] ?? width);
        propFrame
          .fromArray(values, first)
          .divideScalar(SceneTrack.POSITION_SCALE);
        box.expandByPoint(propFrame);
        if (first + SceneTrack.STRIDE === end) continue;
        propRotation.fromArray(values, first + 3).normalize();
        for (
          let offset: number = first + SceneTrack.STRIDE;
          offset < end;
          offset += SceneTrack.STRIDE
        ) {
          point
            .fromArray(values, offset)
            .divideScalar(SceneTrack.POSITION_SCALE)
            .applyQuaternion(propRotation)
            .add(propFrame);
          box.expandByPoint(point);
        }
      }
    }
    box.min.y = Math.min(0, box.min.y);
    const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
    const floor: THREE.Box3 = box.clone().expandByScalar(1);
    const lines: number[] = [];
    for (
      let x: number = Math.ceil(floor.min.x / CELL) * CELL;
      x <= floor.max.x;
      x += CELL
    )
      lines.push(x, 0, floor.min.z, x, 0, floor.max.z);
    for (
      let z: number = Math.ceil(floor.min.z / CELL) * CELL;
      z <= floor.max.z;
      z += CELL
    )
      lines.push(floor.min.x, 0, z, floor.max.x, 0, z);
    const grid: THREE.LineSegments = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.Float32BufferAttribute(lines, 3),
      ),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(
          style.getPropertyValue("--am-viewport-grid").trim() || "#c9c4ba",
        ),
      }),
    );
    scene.add(grid);
    disposers.push((): void => {
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
    });

    // The camera stands where the record's view looks from, just far enough
    // for the action's box to fit the frame at the camera's aspect, which a
    // view sets to its canvas's shape: the box's corners are measured along
    // the view's own right and up, so a tall single figure and a wide pair
    // are both framed closely, with a tenth to spare.
    const bounds: THREE.Sphere = box.getBoundingSphere(new THREE.Sphere());
    const fieldOfView: number = 35;
    const aspect: number = 16 / 9;
    const tangent: number = Math.tan(THREE.MathUtils.degToRad(fieldOfView / 2));
    const corners: THREE.Vector3[] = [0, 1, 2, 3, 4, 5, 6, 7].map(
      (i: number): THREE.Vector3 =>
        new THREE.Vector3(
          i & 1 ? box.max.x : box.min.x,
          i & 2 ? box.max.y : box.min.y,
          i & 4 ? box.max.z : box.min.z,
        ).sub(centre),
    );
    function fit(toward: THREE.Vector3, ratio: number): number {
      if (record.camera.distance !== undefined) return record.camera.distance;
      const right: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
        .cross(toward)
        .normalize();
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
      const up: THREE.Vector3 = toward.clone().cross(right).normalize();
      let needed: number = 0;
      for (const corner of corners) {
        const near: number = corner.dot(toward);
        needed = Math.max(
          needed,
          Math.abs(corner.dot(up)) / tangent + near,
          Math.abs(corner.dot(right)) / (tangent * ratio) + near,
        );
      }
      return needed * 1.1;
    }
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      fieldOfView,
      aspect,
      0.05,
      fit(VIEWS["top"], aspect) +
        fit(VIEWS["side"], aspect) +
        bounds.radius * 4,
    );
    function frame(view: IScene.ICamera["view"]): void {
      camera.position
        .copy(centre)
        .addScaledVector(VIEWS[view], fit(VIEWS[view], camera.aspect));
      camera.lookAt(centre);
    }
    frame(record.camera.view);

    return {
      scene,
      camera,
      duration: take.duration,
      fps: track.fps,
      timeline: take.timeline,
      centre: centre.toArray() as [number, number, number],
      seek,
      frame,
      dispose: AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
        AutoMovieRenderSceneRenderMode.restoreState(disposers);
      }),
    };
  }
}
