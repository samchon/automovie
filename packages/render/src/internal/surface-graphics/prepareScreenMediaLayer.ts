import type {
  IAutoMovieFilmView,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
} from "@automovie/interface";
import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { planConservativeVisibility } from "../visibility/planConservativeVisibility";

type ScreenMediaLayer =
  | IAutoMovieSurfaceGraphicLayerShot
  | IAutoMovieSurfaceGraphicLayerFootage;

/**
 * Manage on-demand shot rendering or moving-footage frame decoding for a
 * mounted surface graphic screen, performing zero shot preparation and zero
 * frame decoding when the screen lies outside the camera picture (#8801 G3).
 */
export function prepareScreenMediaLayer<TFrame>(props: {
  readonly id: string;
  readonly screenMesh: THREE.Mesh;
  readonly screenMeshes?: readonly THREE.Mesh[];
  readonly layer: ScreenMediaLayer;
  readonly sourceDuration?: number;
  readonly totalFrames?: number | (() => number | undefined);
  readonly maxCachedFrames?: number;
  readonly prepareShot?: (shotId: string, sourceSecond: number) => TFrame | null;
  readonly decodeFrame?: (frameIndex: number, sourceSecond: number) => TFrame | null;
  readonly disposeFrame?: (frame: TFrame) => void;
}): {
  readonly preparedShots: number;
  readonly decodedFrames: number;
  readonly skippedOffscreen: number;
  readonly findings: readonly { readonly path: string; readonly reason: string }[];
  plan(
    camera: THREE.Camera | undefined,
    screenSecond: number,
    depth?: number,
    resolved?: IAutoMovieFilmView.IScreenLayer,
  ): {
    readonly visible: boolean;
    readonly backgroundOnly: boolean;
    readonly dark: boolean;
    readonly sourceSecond: number | null;
    readonly frameIndex: number | null;
  };
  clearMissing(): void;
  update(
    camera: THREE.Camera | undefined,
    screenSecond: number,
    depth?: number,
    resolved?: IAutoMovieFilmView.IScreenLayer,
  ): {
    readonly visible: boolean;
    readonly backgroundOnly: boolean;
    readonly dark: boolean;
    readonly sourceSecond: number | null;
    readonly frameIndex: number | null;
    readonly frame: TFrame | null;
    readonly cached: boolean;
  };
  dispose(): void;
} {
  const { id, screenMesh, layer } = props;
  const maxCachedFrames: number =
    props.maxCachedFrames !== undefined &&
    Number.isInteger(props.maxCachedFrames) &&
    props.maxCachedFrames > 0
      ? props.maxCachedFrames
      : 4;
  const meshes: readonly THREE.Mesh[] =
    props.screenMeshes !== undefined && props.screenMeshes.length > 0
      ? props.screenMeshes
      : [screenMesh];
  const decodedCache: Map<number, TFrame | null> = new Map();
  const findings: { readonly path: string; readonly reason: string }[] = [];
  const localSpheres: Map<THREE.Mesh, THREE.Sphere | null> = new Map();
  const scratchCenter: THREE.Vector3 = new THREE.Vector3();
  let preparedShots: number = 0;
  let decodedFrames: number = 0;
  let skippedOffscreen: number = 0;
  let lastShotSecond: number | null = null;
  let lastShotFrame: TFrame | null = null;
  let hasShotFrame: boolean = false;
  let disposed: boolean = false;

  function readTotalFrames(): number | undefined {
    if (typeof props.totalFrames === "function") return props.totalFrames();
    if (props.totalFrames !== undefined) return props.totalFrames;
    return layer.kind === "footage" && layer.source.type === "sequence"
      ? layer.source.frames.length
      : undefined;
  }

  function touchCachedFrame(frameIndex: number): TFrame | null {
    const value: TFrame | null = decodedCache.get(frameIndex) ?? null;
    decodedCache.delete(frameIndex);
    decodedCache.set(frameIndex, value);
    return value;
  }

  function storeCachedFrame(frameIndex: number, frame: TFrame | null): void {
    if (decodedCache.has(frameIndex)) decodedCache.delete(frameIndex);
    decodedCache.set(frameIndex, frame);
    while (decodedCache.size > maxCachedFrames) {
      const oldestKey: number | undefined = decodedCache.keys().next().value;
      if (oldestKey === undefined) break;
      const evicted: TFrame | null | undefined = decodedCache.get(oldestKey);
      decodedCache.delete(oldestKey);
      if (evicted !== null && evicted !== undefined) {
        props.disposeFrame?.(evicted);
      }
    }
  }

  function localBoundsOf(mesh: THREE.Mesh): THREE.Sphere | null {
    if (localSpheres.has(mesh)) return localSpheres.get(mesh) ?? null;
    const pos = mesh.geometry.getAttribute("position");
    if (!(pos instanceof THREE.BufferAttribute) || pos.count === 0) {
      localSpheres.set(mesh, null);
      return null;
    }
    if (mesh.geometry.boundingSphere === null) {
      mesh.geometry.computeBoundingSphere();
    }
    const sphere: THREE.Sphere | null =
      mesh.geometry.boundingSphere === null
        ? null
        : mesh.geometry.boundingSphere.clone();
    localSpheres.set(mesh, sphere);
    return sphere;
  }

  function computeWorldBounds(mesh: THREE.Mesh): THREE.Sphere | null {
    const localSphere: THREE.Sphere | null = localBoundsOf(mesh);
    if (localSphere === null) return null;
    updateWorldPlacement(mesh);
    const e = mesh.matrixWorld.elements;
    const sx: number = Math.sqrt(e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!);
    const sy: number = Math.sqrt(e[4]! * e[4]! + e[5]! * e[5]! + e[6]! * e[6]!);
    const sz: number = Math.sqrt(e[8]! * e[8]! + e[9]! * e[9]! + e[10]! * e[10]!);
    const stretch: number = Math.sqrt(sx * sx + sy * sy + sz * sz);
    // Guard against overflow when scaling local radius by Frobenius matrix stretch.
    if (!Number.isFinite(stretch)) return null;
    scratchCenter.copy(localSphere.center).applyMatrix4(mesh.matrixWorld);
    return new THREE.Sphere(scratchCenter.clone(), localSphere.radius * stretch);
  }

  function isEffectivelyVisible(object: THREE.Object3D): boolean {
    let cursor: THREE.Object3D | null = object;
    while (cursor !== null) {
      if (!cursor.visible) return false;
      cursor = cursor.parent;
    }
    return true;
  }

  function mapClock(screenSecond: number): {
    readonly dark: boolean;
    readonly sourceSecond: number | null;
  } {
    const start: number = layer.trimStart ?? 0;
    const speed: number = layer.rate ?? 1;
    if (
      !Number.isFinite(screenSecond) ||
      !Number.isFinite(start) ||
      start < 0 ||
      !Number.isFinite(speed) ||
      speed <= 0
    ) {
      return { dark: true, sourceSecond: null };
    }
    const totalForClock: number | undefined = readTotalFrames();
    const end: number | undefined =
      layer.trimEnd ??
      props.sourceDuration ??
      (layer.kind === "footage" && totalForClock !== undefined
        ? totalForClock / layer.fps
        : undefined);
    if (end !== undefined && !Number.isFinite(end)) {
      return { dark: true, sourceSecond: null };
    }
    const raw: number = start + screenSecond * speed;
    if (!Number.isFinite(raw)) {
      return { dark: true, sourceSecond: null };
    }
    if (raw < start) {
      if (layer.afterEnd === "dark") return { dark: true, sourceSecond: null };
      if (layer.afterEnd === "hold" || end === undefined || end <= start) {
        return { dark: false, sourceSecond: start };
      }
      const span: number = end - start;
      return {
        dark: false,
        sourceSecond: start + ((((raw - start) % span) + span) % span),
      };
    }
    if (end !== undefined) {
      if (end <= start) return { dark: true, sourceSecond: null };
      if (raw >= end) {
        if (layer.afterEnd === "dark") return { dark: true, sourceSecond: null };
        if (layer.afterEnd === "hold") return { dark: false, sourceSecond: end };
        const span: number = end - start;
        return {
          dark: false,
          sourceSecond: start + ((((raw - start) % span) + span) % span),
        };
      }
    }
    return { dark: false, sourceSecond: raw };
  }

  function isInCameraView(camera: THREE.Camera | undefined): boolean {
    const visibleMeshes: THREE.Mesh[] = meshes.filter(isEffectivelyVisible);
    if (visibleMeshes.length === 0) return false;
    if (camera === undefined) return true;
    const candidates = visibleMeshes.map((mesh, idx) => {
      const bounds: THREE.Sphere | null = computeWorldBounds(mesh);
      return {
        id: `${id}:${idx}`,
        object: mesh,
        bounds,
        unknownBounds: bounds === null,
      };
    });
    const vis = planConservativeVisibility(camera, "beauty", candidates);
    return vis.decisions.some((decision) => decision.beauty === true);
  }

  return {
    get preparedShots(): number {
      return preparedShots;
    },
    get decodedFrames(): number {
      return decodedFrames;
    },
    get skippedOffscreen(): number {
      return skippedOffscreen;
    },
    findings,
    plan(
      camera: THREE.Camera | undefined,
      screenSecond: number,
      depth: number = 0,
      resolved?: IAutoMovieFilmView.IScreenLayer,
    ) {
      if (disposed) {
        return {
          visible: false,
          backgroundOnly: false,
          dark: true,
          sourceSecond: null,
          frameIndex: null,
        };
      }
      if (!isInCameraView(camera)) {
        return {
          visible: false,
          backgroundOnly: false,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
        };
      }
      if (depth >= 1 || resolved?.renderBackgroundOnly === true) {
        return {
          visible: true,
          backgroundOnly: true,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
        };
      }
      if (resolved !== undefined && resolved.kind === layer.kind) {
        if (resolved.dark || resolved.sourceSecond === null) {
          return {
            visible: true,
            backgroundOnly: false,
            dark: true,
            sourceSecond: resolved.sourceSecond,
            frameIndex: null,
          };
        }
        return {
          visible: true,
          backgroundOnly: false,
          dark: layer.kind === "footage" && resolved.frameIndex === null,
          sourceSecond: resolved.sourceSecond,
          frameIndex: resolved.frameIndex,
        };
      }
      const clocked = mapClock(screenSecond);
      if (clocked.dark || clocked.sourceSecond === null) {
        return {
          visible: true,
          backgroundOnly: false,
          dark: true,
          sourceSecond: null,
          frameIndex: null,
        };
      }
      if (layer.kind === "shot") {
        return {
          visible: true,
          backgroundOnly: false,
          dark: false,
          sourceSecond: clocked.sourceSecond,
          frameIndex: null,
        };
      }
      const total: number | undefined = readTotalFrames();
      let frameIndex: number = Math.floor(clocked.sourceSecond * layer.fps);
      if (
        total !== undefined &&
        total > 0 &&
        layer.afterEnd === "hold" &&
        frameIndex >= total
      ) {
        frameIndex = total - 1;
      }
      if (total !== undefined && (frameIndex < 0 || frameIndex >= total)) {
        return {
          visible: true,
          backgroundOnly: false,
          dark: true,
          sourceSecond: clocked.sourceSecond,
          frameIndex: null,
        };
      }
      return {
        visible: true,
        backgroundOnly: false,
        dark: false,
        sourceSecond: clocked.sourceSecond,
        frameIndex,
      };
    },
    clearMissing(): void {
      for (const [key, value] of decodedCache.entries()) {
        if (value === null) decodedCache.delete(key);
      }
    },
    update(
      camera: THREE.Camera | undefined,
      screenSecond: number,
      depth: number = 0,
      resolved?: IAutoMovieFilmView.IScreenLayer,
    ) {
      if (disposed) {
        return {
          visible: false,
          backgroundOnly: false,
          dark: true,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
          cached: false,
        };
      }
      if (!isInCameraView(camera)) {
        ++skippedOffscreen;
        return {
          visible: false,
          backgroundOnly: false,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
          cached: false,
        };
      }
      if (depth >= 1 || resolved?.renderBackgroundOnly === true) {
        return {
          visible: true,
          backgroundOnly: true,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
          cached: false,
        };
      }

      if (resolved !== undefined && resolved.kind === layer.kind) {
        if (resolved.dark || resolved.sourceSecond === null) {
          return {
            visible: true,
            backgroundOnly: false,
            dark: true,
            sourceSecond: resolved.sourceSecond,
            frameIndex: null,
            frame: null,
            cached: false,
          };
        }
        if (layer.kind === "shot") {
          const targetShot: string = resolved.shot ?? layer.shot;
          if (hasShotFrame && Object.is(lastShotSecond, resolved.sourceSecond)) {
            return {
              visible: true,
              backgroundOnly: false,
              dark: false,
              sourceSecond: resolved.sourceSecond,
              frameIndex: null,
              frame: lastShotFrame,
              cached: true,
            };
          }
          ++preparedShots;
          const frame: TFrame | null =
            props.prepareShot?.(targetShot, resolved.sourceSecond) ?? null;
          lastShotSecond = resolved.sourceSecond;
          lastShotFrame = frame;
          hasShotFrame = true;
          return {
            visible: true,
            backgroundOnly: false,
            dark: false,
            sourceSecond: resolved.sourceSecond,
            frameIndex: null,
            frame,
            cached: false,
          };
        }
        if (resolved.frameIndex === null) {
          return {
            visible: true,
            backgroundOnly: false,
            dark: true,
            sourceSecond: resolved.sourceSecond,
            frameIndex: null,
            frame: null,
            cached: false,
          };
        }
        let frame: TFrame | null;
        let cached: boolean;
        if (decodedCache.has(resolved.frameIndex)) {
          frame = touchCachedFrame(resolved.frameIndex);
          cached = true;
        } else {
          ++decodedFrames;
          frame =
            props.decodeFrame?.(resolved.frameIndex, resolved.sourceSecond) ??
            null;
          storeCachedFrame(resolved.frameIndex, frame);
          cached = false;
        }
        return {
          visible: true,
          backgroundOnly: false,
          dark: false,
          sourceSecond: resolved.sourceSecond,
          frameIndex: resolved.frameIndex,
          frame,
          cached,
        };
      }

      const clocked = mapClock(screenSecond);
      if (clocked.dark || clocked.sourceSecond === null) {
        return {
          visible: true,
          backgroundOnly: false,
          dark: true,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
          cached: false,
        };
      }

      if (layer.kind === "shot") {
        if (hasShotFrame && Object.is(lastShotSecond, clocked.sourceSecond)) {
          return {
            visible: true,
            backgroundOnly: false,
            dark: false,
            sourceSecond: clocked.sourceSecond,
            frameIndex: null,
            frame: lastShotFrame,
            cached: true,
          };
        }
        ++preparedShots;
        const frame: TFrame | null =
          props.prepareShot?.(layer.shot, clocked.sourceSecond) ?? null;
        lastShotSecond = clocked.sourceSecond;
        lastShotFrame = frame;
        hasShotFrame = true;
        return {
          visible: true,
          backgroundOnly: false,
          dark: false,
          sourceSecond: clocked.sourceSecond,
          frameIndex: null,
          frame,
          cached: false,
        };
      }

      const total: number | undefined = readTotalFrames();
      let frameIndex: number = Math.floor(clocked.sourceSecond * layer.fps);
      if (
        total !== undefined &&
        total > 0 &&
        layer.afterEnd === "hold" &&
        frameIndex >= total
      ) {
        frameIndex = total - 1;
      }
      if (total !== undefined && (frameIndex < 0 || frameIndex >= total)) {
        findings.push({
          path: `screen.${id}`,
          reason: `No footage frame at source second ${clocked.sourceSecond} (frame ${frameIndex}, total ${total}).`,
        });
        return {
          visible: true,
          backgroundOnly: false,
          dark: true,
          sourceSecond: clocked.sourceSecond,
          frameIndex: null,
          frame: null,
          cached: false,
        };
      }

      let frame: TFrame | null;
      let cached: boolean;
      if (decodedCache.has(frameIndex)) {
        frame = touchCachedFrame(frameIndex);
        cached = true;
      } else {
        ++decodedFrames;
        frame = props.decodeFrame?.(frameIndex, clocked.sourceSecond) ?? null;
        storeCachedFrame(frameIndex, frame);
        cached = false;
      }
      return {
        visible: true,
        backgroundOnly: false,
        dark: false,
        sourceSecond: clocked.sourceSecond,
        frameIndex,
        frame,
        cached,
      };
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (props.disposeFrame !== undefined) {
        for (const frame of decodedCache.values()) {
          if (frame !== null) props.disposeFrame(frame);
        }
        if (hasShotFrame && lastShotFrame !== null) {
          props.disposeFrame(lastShotFrame);
        }
      }
      decodedCache.clear();
      localSpheres.clear();
      lastShotFrame = null;
      lastShotSecond = null;
      hasShotFrame = false;
    },
  };
}
