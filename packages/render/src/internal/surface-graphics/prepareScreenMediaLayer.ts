import type {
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
  readonly layer: ScreenMediaLayer;
  readonly sourceDuration?: number;
  readonly totalFrames?: number;
  readonly prepareShot?: (shotId: string, sourceSecond: number) => TFrame | null;
  readonly decodeFrame?: (frameIndex: number, sourceSecond: number) => TFrame | null;
}): {
  readonly preparedShots: number;
  readonly decodedFrames: number;
  readonly skippedOffscreen: number;
  readonly findings: readonly { readonly path: string; readonly reason: string }[];
  update(
    camera: THREE.Camera,
    screenSecond: number,
    depth?: number,
  ): {
    readonly visible: boolean;
    readonly backgroundOnly: boolean;
    readonly dark: boolean;
    readonly sourceSecond: number | null;
    readonly frameIndex: number | null;
    readonly frame: TFrame | null;
  };
  dispose(): void;
} {
  const { id, screenMesh, layer } = props;
  const decodedCache: Map<number, TFrame | null> = new Map();
  const findings: { readonly path: string; readonly reason: string }[] = [];
  let preparedShots: number = 0;
  let decodedFrames: number = 0;
  let skippedOffscreen: number = 0;

  function computeWorldBounds(): THREE.Sphere | null {
    const pos = screenMesh.geometry.getAttribute("position");
    if (!(pos instanceof THREE.BufferAttribute) || pos.count === 0) return null;
    const box: THREE.Box3 = new THREE.Box3().setFromBufferAttribute(pos);
    if (box.isEmpty()) return null;
    const localSphere: THREE.Sphere = box.getBoundingSphere(new THREE.Sphere());
    updateWorldPlacement(screenMesh);
    const e = screenMesh.matrixWorld.elements;
    const sx: number = Math.sqrt(e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!);
    const sy: number = Math.sqrt(e[4]! * e[4]! + e[5]! * e[5]! + e[6]! * e[6]!);
    const sz: number = Math.sqrt(e[8]! * e[8]! + e[9]! * e[9]! + e[10]! * e[10]!);
    const stretch: number = Math.sqrt(sx * sx + sy * sy + sz * sz);
    // Guard against overflow when scaling local radius by Frobenius matrix stretch.
    if (stretch === Infinity) return null;
    return new THREE.Sphere(
      localSphere.center.clone().applyMatrix4(screenMesh.matrixWorld),
      localSphere.radius * stretch,
    );
  }

  function mapClock(screenSecond: number): {
    readonly dark: boolean;
    readonly sourceSecond: number | null;
  } {
    const start: number = layer.trimStart ?? 0;
    const speed: number = layer.rate ?? 1;
    const raw: number = start + screenSecond * speed;
    const end: number | undefined =
      layer.trimEnd ??
      props.sourceDuration ??
      (layer.kind === "footage" && props.totalFrames !== undefined
        ? props.totalFrames / layer.fps
        : layer.kind === "footage" && layer.source.type === "sequence"
          ? layer.source.frames.length / layer.fps
          : undefined);
    if (raw < start) {
      if (layer.afterEnd === "dark") return { dark: true, sourceSecond: null };
      return { dark: false, sourceSecond: start };
    }
    if (end !== undefined && raw >= end) {
      if (layer.afterEnd === "dark") return { dark: true, sourceSecond: null };
      if (layer.afterEnd === "hold") return { dark: false, sourceSecond: end };
      const span: number = end - start;
      if (span <= 0) return { dark: true, sourceSecond: null };
      return {
        dark: false,
        sourceSecond: start + ((((raw - start) % span) + span) % span),
      };
    }
    return { dark: false, sourceSecond: raw };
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
    update(camera: THREE.Camera, screenSecond: number, depth: number = 0) {
      if (!screenMesh.visible) {
        ++skippedOffscreen;
        return {
          visible: false,
          backgroundOnly: false,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
        };
      }
      const bounds: THREE.Sphere | null = computeWorldBounds();
      const vis = planConservativeVisibility(camera, "beauty", [
        { id, object: screenMesh, bounds, unknownBounds: bounds === null },
      ]);
      if (vis.decisions[0]?.beauty !== true) {
        ++skippedOffscreen;
        return {
          visible: false,
          backgroundOnly: false,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
        };
      }
      if (depth >= 1) {
        return {
          visible: true,
          backgroundOnly: true,
          dark: false,
          sourceSecond: null,
          frameIndex: null,
          frame: null,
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
        };
      }

      if (layer.kind === "shot") {
        ++preparedShots;
        const frame: TFrame | null =
          props.prepareShot?.(layer.shot, clocked.sourceSecond) ?? null;
        return {
          visible: true,
          backgroundOnly: false,
          dark: false,
          sourceSecond: clocked.sourceSecond,
          frameIndex: null,
          frame,
        };
      }

      const total: number | undefined =
        props.totalFrames ??
        (layer.source.type === "sequence"
          ? layer.source.frames.length
          : undefined);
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
        };
      }

      let frame: TFrame | null;
      if (decodedCache.has(frameIndex)) {
        frame = decodedCache.get(frameIndex) ?? null;
      } else {
        ++decodedFrames;
        frame = props.decodeFrame?.(frameIndex, clocked.sourceSecond) ?? null;
        decodedCache.set(frameIndex, frame);
      }
      return {
        visible: true,
        backgroundOnly: false,
        dark: false,
        sourceSecond: clocked.sourceSecond,
        frameIndex,
        frame,
      };
    },
    dispose(): void {
      decodedCache.clear();
    },
  };
}
