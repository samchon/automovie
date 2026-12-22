import type { ISoftBodyDihedralFold } from "../soft-body-bending/ISoftBodyDihedralFold";

export interface IFabricBend {
  readonly vertices: readonly number[];
  readonly angle: ISoftBodyDihedralFold["angle"];
  readonly gradient: ISoftBodyDihedralFold["gradient"];
  /** Angle at which the edge rests, in radians. Zero away from a fold. */
  readonly rest: number;
  /** Change of the flat sheet's angle per metre that each vertex rises. */
  readonly levers: readonly [number, number, number, number];
}
