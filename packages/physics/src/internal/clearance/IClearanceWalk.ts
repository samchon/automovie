import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearancePair } from "./IClearancePair";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import type { IChangingShapes } from "./IChangingShapes";

/** A request in the form in which its domain is walked. */
export interface IClearanceWalk {
  readonly props: AutoMoviePhysicsClearanceProof.IAsked;
  readonly links: readonly AutoMoviePhysicsClearancePreparing.ILink[];
  readonly pairs: readonly IClearancePair[];
  /** Distances that are 0 in every admitted pose. */
  readonly closed: readonly IClearancePair[];
  /** Metres by which each of them may miss 0 and count as closed. 0 where there is none. */
  readonly open: number;
  /** What is known of each pair, in the same order. */
  readonly findings: readonly IClearanceFinding[];
  readonly work: IClearanceWorkspace;
  /** Optional request-scoped dynamic shape reader when links change solids over the domain. */
  readonly shapes?: IChangingShapes;
  /** Whether a pose was placed that is admitted. */
  met: boolean;
}
