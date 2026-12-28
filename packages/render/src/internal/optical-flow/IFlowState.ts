import type * as THREE from "three";

import type { createFrameReadings } from "../scene-assembly/createFrameReadings";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import type { IFlowTargets } from "./IFlowTargets";

/** What forward flow keeps on the GPU between two seconds. */
export interface IFlowState {
  /** The pictures of two seconds, so a kept one outlives the next. */
  readonly targets: readonly [IFlowTargets, IFlowTargets];

  /** The measured flow, before it is read back. */
  readonly flow: THREE.WebGLRenderTarget;

  /** The materials that note vertices, by the deformations they follow. */
  readonly places: Map<string, THREE.ShaderMaterial>;

  /** Per-state vertex deformation identity table keying `places`. */
  readonly deformationIds: Map<IVertexDeformation, number>;

  /** The materials that compare two seconds, for one shown side and for both. */
  readonly pair: {
    readonly single: THREE.ShaderMaterial;
    readonly double: THREE.ShaderMaterial;
  };

  /** The digest of an index as of the version it was taken at. */
  readonly topologies: ReturnType<typeof createFrameReadings<THREE.BufferAttribute, IFlowState.ITopology>>;

  /** Grow-only table of per-copy vertex offsets uploaded for flow comparison. */
  table?: THREE.DataTexture;

  /** Backing array of `table`, reused across frames while `table` holds. */
  tableData?: Float32Array<ArrayBuffer>;

  /** Reusable readback buffer for `flow` (`>= width * height * 4`). */
  read?: Float32Array;
}

export namespace IFlowState {
  /** One digest of an index. */
  export interface ITopology {
    /** The version of the index. */
    readonly version: number;

    /** The vertices the geometry had. */
    readonly vertices: number;

    /** The digest. */
    readonly text: string;
  }
}
