import * as THREE from "three";

import type { AutoMovieRenderViewerSubjectKind } from "./AutoMovieRenderViewerSubjectKind";
import type { IAutoMovieRenderUpdateComparisonCameraProps } from "./IAutoMovieRenderUpdateComparisonCameraProps";
import type { IAutoMovieRenderViewerSnapshot } from "./IAutoMovieRenderViewerSnapshot";
import type { IAutoMovieRenderViewerSnapshotOptions } from "./IAutoMovieRenderViewerSnapshotOptions";
import type { IAutoMovieRenderViewerSnapshotRenderer } from "./IAutoMovieRenderViewerSnapshotRenderer";
import type { IAutoMovieRenderViewerSubject } from "./IAutoMovieRenderViewerSubject";
import type { IAutoMovieRenderViewerSubjectLens } from "./IAutoMovieRenderViewerSubjectLens";
import type { IAutoMovieRenderViewerSubjectPose } from "./IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerSubjectView } from "./IAutoMovieRenderViewerSubjectView";
import type { IAutoMovieRenderViewerSubjectViewRequest } from "./IAutoMovieRenderViewerSubjectViewRequest";
import type { IAutoMovieRenderViewerTurntableOptions } from "./IAutoMovieRenderViewerTurntableOptions";
import type { IAutoMovieRenderViewerViewpoint } from "./IAutoMovieRenderViewerViewpoint";
import { AUTOMOVIE_MATRIX_ELEMENT_LIMIT } from "../internal/formation-instancing/AUTOMOVIE_MATRIX_ELEMENT_LIMIT";

const SUBJECT_KINDS: readonly AutoMovieRenderViewerSubjectKind[] = [
  "built-environment",
  "building",
  "storey",
  "space",
  "element",
  "part",
  "model",
  "prototype",
  "mesh",
  "primitive",
  "formation",
  "slot",
  "instance-set",
  "instance",
];

/** Public operations for Auto Movie Render Subject Viewpoint. */
export namespace AutoMovieRenderSubjectViewpoint {
  /** Render and encode one viewer snapshot through the borrowed renderer. */
  export function captureSnapshot(
    renderer: IAutoMovieRenderViewerSnapshotRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    options: IAutoMovieRenderViewerSnapshotOptions = {},
  ): IAutoMovieRenderViewerSnapshot {
    const mimeType: string = options.mimeType ?? "image/png";
    renderer.render(scene, camera);
    return {
      width: renderer.domElement.width,
      height: renderer.domElement.height,
      mimeType,
      dataUrl: renderer.domElement.toDataURL(mimeType, options.quality),
    };
  }

  /** Update a matched parallel comparison from a standalone perspective view. */
  export function updateComparisonCamera(
    input: IAutoMovieRenderUpdateComparisonCameraProps,
  ): void {
    const source: THREE.PerspectiveCamera = input.perspective;
    const distance: number = source.position.distanceTo(input.target);
    const halfHeight: number =
      distance * Math.tan((source.getEffectiveFOV() * Math.PI) / 360);
    const halfWidth: number = halfHeight * source.aspect;
    if (
      source.parent !== null ||
      input.comparison.parent !== null ||
      !source.matrixAutoUpdate ||
      !input.comparison.matrixAutoUpdate ||
      input.comparison.scale.x !== 1 ||
      input.comparison.scale.y !== 1 ||
      input.comparison.scale.z !== 1 ||
      source.scale.x !== 1 ||
      source.scale.y !== 1 ||
      source.scale.z !== 1 ||
      source.fov <= 0 ||
      source.fov >= 180 ||
      source.zoom <= 0 ||
      source.filmOffset !== 0 ||
      source.view?.enabled === true ||
      Math.abs(source.quaternion.lengthSq() - 1) > 64 * Number.EPSILON ||
      halfHeight <= 0 ||
      halfWidth <= 0 ||
      source.near <= 0 ||
      source.far <= source.near ||
      input.halfSeparation <= 0
    )
      throw new Error("Comparison requires a standalone unit camera chart");
    source.updateMatrixWorld(true);
    const comparison: THREE.OrthographicCamera = input.comparison;
    comparison.left = -halfWidth;
    comparison.right = halfWidth;
    comparison.top = halfHeight;
    comparison.bottom = -halfHeight;
    comparison.near = source.near;
    comparison.far = source.far;
    comparison.zoom = 1;
    if (comparison.view?.enabled) comparison.clearViewOffset();
    comparison.position.copy(source.position);
    comparison.quaternion.copy(source.quaternion);
    comparison.updateMatrixWorld(true);
    comparison.updateProjectionMatrix();
    // A projection or inverse past the matrix element limit, or a collapsed one, names no chart.
    if (
      [
        ...comparison.projectionMatrix.elements,
        ...comparison.projectionMatrixInverse.elements,
      ].some(
        (value: number): boolean =>
          Math.abs(value) > AUTOMOVIE_MATRIX_ELEMENT_LIMIT,
      ) ||
      comparison.projectionMatrix.determinant() === 0
    )
      throw new Error("Comparison projection exceeds native chart limits");
    input.offset
      .setFromMatrixColumn(source.matrixWorld, 0)
      .multiplyScalar(input.halfSeparation);
  }

  /**
   * Format a caller-supplied subject as kind:id or kind:id@revision without
   * escaping. Round-trip requires a nonempty id, a nonempty revision without @
   * when present, and an id without @ when revision is null.
   */
  export function autoMovieViewerSubjectKey(
    subject: IAutoMovieRenderViewerSubject,
  ): string {
    return subject.revision === null
      ? `${subject.kind}:${subject.id}`
      : `${subject.kind}:${subject.id}@${subject.revision}`;
  }

  /**
   * Parse the first colon as category boundary and last @ as revision boundary.
   * Unknown category, missing id and empty explicit revision refuse; this
   * grammar does not resolve source existence or unambiguously represent a
   * revision containing @.
   */
  export function parseAutoMovieViewerSubjectKey(
    key: string,
  ): IAutoMovieRenderViewerSubject {
    const separator: number = key.indexOf(":");
    if (separator === -1)
      throw new Error(
        `subject key "${key}" names no kind; write it as "<kind>:<id>"`,
      );
    const named: string = key.slice(0, separator);
    const kind: AutoMovieRenderViewerSubjectKind | undefined = SUBJECT_KINDS.find(
      (candidate: AutoMovieRenderViewerSubjectKind): boolean => candidate === named,
    );
    if (kind === undefined)
      throw new Error(
        `subject key "${key}" names unknown kind "${named}"; known kinds are ${SUBJECT_KINDS.join(", ")}`,
      );
    const rest: string = key.slice(separator + 1);
    // Last `@` wins, so an id that legitimately contains one keeps it and only
    // the trailing revision is split off.
    const revisionAt: number = rest.lastIndexOf("@");
    const id: string = revisionAt === -1 ? rest : rest.slice(0, revisionAt);
    const revision: string | null =
      revisionAt === -1 ? null : rest.slice(revisionAt + 1);
    if (id.length === 0)
      throw new Error(`subject key "${key}" names no id after its kind`);
    if (revision !== null && revision.length === 0)
      throw new Error(`subject key "${key}" ends in an empty revision`);
    return { kind, id, revision };
  }

  /**
   * The eight views an inspection asks for by name: the six along the world
   * axes and two three-quarter views.
   *
   * A view is named by where the camera stands, looking at the subject's
   * centre. For a subject built facing +Z these are its own front, back and
   * sides.
   *
   * | Id                   | Camera                                         | Reads                            |
   * | -------------------- | ---------------------------------------------- | -------------------------------- |
   * | `front`              | On +Z                                          | The XY silhouette                |
   * | `back`               | On -Z                                          | The XY silhouette, mirrored      |
   * | `right`              | On +X                                          | The ZY profile                   |
   * | `left`               | On -X                                          | The ZY profile, mirrored         |
   * | `top`                | On +Y, looking down, with -Z up in the picture | The XZ plan                      |
   * | `bottom`             | On -Y, looking up, with +Z up in the picture   | The XZ plan, mirrored            |
   * | `three-quarter`      | Between +Z and +X, raised 20 degrees           | Front and side together          |
   * | `three-quarter-back` | Between -Z and -X, raised 20 degrees           | Back and the other side together |
   *
   * `distanceFactor` multiplies the distance at which the subject fills the
   * frame, 1.25 when omitted as in the turntable plan. It throws when the
   * factor is not positive.
   */
  export function autoMovieViewerNamedViewpoints(
    distanceFactor: number = 1.25,
  ): IAutoMovieRenderViewerViewpoint[] {
    if (distanceFactor <= 0)
      throw new RangeError(
        `named viewpoint distance factor must be positive, not ${distanceFactor}`,
      );
    const views: [id: string, azimuthDeg: number, elevationDeg: number][] = [
      ["front", 0, 0],
      ["back", 180, 0],
      ["right", 90, 0],
      ["left", 270, 0],
      ["top", 0, 90],
      ["bottom", 0, -90],
      ["three-quarter", 45, 20],
      ["three-quarter-back", 225, 20],
    ];
    return views.map(
      ([id, azimuthDeg, elevationDeg]: [
        string,
        number,
        number,
      ]): IAutoMovieRenderViewerViewpoint => ({
        id,
        azimuthDeg,
        elevationDeg,
        distanceFactor,
      }),
    );
  }

  /**
   * Generate fresh viewpoints in elevation-ring then azimuth order, with
   * rounded whole-degree ids. Positive integer count, a nonempty ring list,
   * positive multiplier and duplicate ids are checked; finite angles/multiplier
   * and a practical output bound remain caller premises.
   */
  export function autoMovieViewerTurntableViewpoints(
    options: IAutoMovieRenderViewerTurntableOptions,
  ): IAutoMovieRenderViewerViewpoint[] {
    if (options.azimuthCount < 1)
      throw new RangeError(
        `turntable azimuth count must be a positive integer, not ${options.azimuthCount}`,
      );
    if (options.elevationsDeg.length === 0)
      throw new RangeError("turntable plan needs at least one elevation ring");
    const distanceFactor: number = options.distanceFactor ?? 1.25;
    if (distanceFactor <= 0)
      throw new RangeError(
        `turntable distance factor must be positive, not ${distanceFactor}`,
      );
    const viewpoints: IAutoMovieRenderViewerViewpoint[] = [];
    const taken: Set<string> = new Set<string>();
    for (const elevationDeg of options.elevationsDeg)
      for (let index: number = 0; index < options.azimuthCount; index++) {
        const azimuthDeg: number = (360 / options.azimuthCount) * index;
        const id: string = `az${degreeLabel(azimuthDeg)}-el${degreeLabel(elevationDeg)}`;
        // Two rings rounding to one label would give two viewpoints the same name, leaving a coverage tally unable to distinguish them.
        if (taken.has(id))
          throw new RangeError(
            `turntable plan produces viewpoint id "${id}" twice; separate its elevation rings by at least one degree`,
          );
        taken.add(id);
        viewpoints.push({ id, azimuthDeg, elevationDeg, distanceFactor });
      }
    return viewpoints;
  }

  /**
   * Apply an admitted inspection pose to a borrowed perspective camera and
   * update its projection and world matrix. World position is written as local
   * position, requiring an unparented camera or identity parent transform;
   * failure does not roll back earlier mutations.
   */
  export function applyAutoMovieViewerSubjectPose(
    camera: THREE.PerspectiveCamera,
    pose: IAutoMovieRenderViewerSubjectPose,
  ): void {
    camera.position.set(pose.position.x, pose.position.y, pose.position.z);
    camera.fov = pose.lens.fovDeg;
    camera.aspect = pose.lens.aspect;
    camera.near = pose.near;
    camera.far = pose.far;
    camera.up.set(0, 1, 0);
    camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
    camera.updateProjectionMatrix();
    // The populations resolve against a world matrix, and `lookAt` only writes
    // the local quaternion; a frame drawn before this reads last frame's eye.
    camera.updateMatrixWorld(true);
  }

  /**
   * Apply pose, resolve populations, then synchronously draw/encode one
   * inspection image. Subject and pose are supplied labels and borrowed
   * references; equal labels do not guarantee equal scene pixels, source
   * freshness or actual hardware readiness.
   */
  export function captureAutoMovieViewerSubjectView(
    request: IAutoMovieRenderViewerSubjectViewRequest,
  ): IAutoMovieRenderViewerSubjectView {
    AutoMovieRenderSubjectViewpoint.applyAutoMovieViewerSubjectPose(
      request.camera,
      request.pose,
    );
    request.resolveForCamera(
      request.camera,
      request.renderer.domElement.height,
    );
    return {
      subject: request.subject,
      viewpoint: request.viewpoint ?? null,
      pose: request.pose,
      image: AutoMovieRenderSubjectViewpoint.captureSnapshot(
        request.renderer,
        request.scene,
        request.camera,
        request.snapshot,
      ),
      deliveryEvidence: false,
    };
  }

  /**
   * Resolve an inspection heading into a target one metre ahead: yaw zero faces
   * -Z, positive yaw faces -X, and positive pitch points upward. The returned
   * pose borrows position and lens; clip range is checked only by ordered
   * comparisons.
   */
  export function poseFromHeading(
    position: IViewerPoseFromHeadingImplementationPosition,
    headingDeg: IViewerPoseFromHeadingImplementationHeadingDeg,
    lens: IAutoMovieRenderViewerSubjectLens,
    clip: IViewerPoseFromHeadingImplementationClip,
  ): IAutoMovieRenderViewerSubjectPose {
    if (clip.near <= 0 || clip.far <= clip.near)
      throw new RangeError(
        `inspection clip range must satisfy 0 < near < far, not near=${clip.near} far=${clip.far}`,
      );
    const yaw: number = THREE.MathUtils.degToRad(headingDeg.yaw);
    const pitch: number = THREE.MathUtils.degToRad(headingDeg.pitch);
    const horizontal: number = Math.cos(pitch);
    // A point one metre ahead fixes orientation. It need not lie inside the
    // supplied clip range; looking toward it does not make it a visible subject.
    return {
      position,
      target: {
        x: position.x - Math.sin(yaw) * horizontal,
        y: position.y + Math.sin(pitch),
        z: position.z - Math.cos(yaw) * horizontal,
      },
      lens,
      near: clip.near,
      far: clip.far,
    };
  }

  /** An inspection heading in degrees. */
  export interface IHeading {
    /** Turn about the vertical, degrees; zero faces -Z, positive faces -X. */
    yaw: number;
    /** Elevation, degrees; positive points upward. */
    pitch: number;
  }

  /** The pose's clip range, checked only by ordered comparisons. */
  export interface IClipPlanes {
    /** Near clip distance, metres. */
    near: number;
    /** Far clip distance, metres. */
    far: number;
  }
}

/*
 * Signed whole degrees as a fixed-width label, so ids sort as they read.
 */
function degreeLabel(degrees: number): string {
  const rounded: number = Math.round(degrees);
  const magnitude: string = Math.abs(rounded).toString().padStart(3, "0");
  return rounded < 0 ? `n${magnitude}` : magnitude;
}

interface IViewerPoseFromHeadingImplementationPosition {
  x: number;
  y: number;
  z: number;
}

interface IViewerPoseFromHeadingImplementationHeadingDeg {
  yaw: number;
  pitch: number;
}

interface IViewerPoseFromHeadingImplementationClip {
  near: number;
  far: number;
}
