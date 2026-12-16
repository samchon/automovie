import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

/** A stable path may be sampled repeatedly, but cannot name two copies. */
export interface IObservedInstancePart {
  readonly mesh: THREE.InstancedMesh;
  readonly index: number;
  readonly part: IAutoMovieInspectionDiagnostics.IPart;
}
