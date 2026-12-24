import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearancePart } from "./IClearancePart";

/** A pair in the form in which it is proven. */
export interface IClearancePair {
  /** Its number in the request. */
  readonly number: number;
  readonly type: "apart" | "inside" | "measured";
  readonly a: IClearancePart;
  readonly b: IClearancePart;
  readonly gap: number;
  /** The balls of both sides, four numbers each. */
  readonly balls: Float64Array;
  /** The last link that carries both. */
  readonly common: number;
  readonly read: AutoMoviePhysicsClearanceProof.IMeasured["read"] | null;
}
