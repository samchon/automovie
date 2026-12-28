import * as THREE from "three";

import { createFrameReadings } from "../scene-assembly/createFrameReadings";
import type { IFlowState } from "./IFlowState";
import type { IFlowTargets } from "./IFlowTargets";
import { makeFlowMaterial } from "./makeFlowMaterial";

/** Open the state of forward flow. The GPU gives it room as it is drawn into. */
export function createFlowState(): IFlowState {
  return {
    targets: [targets(), targets()],
    flow: target(false),
    places: new Map(),
    deformationIds: new Map(),
    pair: { single: makeFlowMaterial(true), double: makeFlowMaterial(false) },
    topologies: createFrameReadings<THREE.BufferAttribute, IFlowState.ITopology>(),
  };
}

function targets(): IFlowTargets {
  return { bodies: target(true), vertices: target(false) };
}

function target(depthBuffer: boolean): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(1, 1, {
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer,
    generateMipmaps: false,
    colorSpace: THREE.NoColorSpace,
  });
}
