import type { ILooseCross } from "./ILooseCross";
import type { ILooseFault } from "./ILooseFault";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseOpenLimit } from "./ILooseOpenLimit";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseState } from "./ILooseState";
import type { ILooseStrike } from "./ILooseStrike";
import type { ILooseTouch } from "./ILooseTouch";

/** One step. */
export interface ILooseStep {
  /** Second of its end. */
  readonly second: number;

  /** Its seconds. */
  readonly length: number;

  /** Whether it went all of its way at the speeds of its end, as a step of first order does. Absent for no. */
  readonly isEven?: boolean;

  /** The state at its end, after the impacts there. */
  readonly state: ILooseState;

  /** What cords touch at its end. */
  readonly touches: readonly ILooseTouch[];

  /** What cords do to each other at its end. */
  readonly laps: readonly ILooseLapTouch[];

  /** What solids of rigid bodies touch at its end. */
  readonly hits: readonly ILooseHit[];

  /** Impacts at its end. */
  readonly strikes: readonly ILooseStrike[];

  /** What led things and rigid bodies receive, those of the touches included. What a joint hands on is not among them. */
  readonly loads: readonly ILooseLoad[];

  /** What the impacts give them, newton seconds in place of newtons. */
  readonly pushes: readonly ILooseLoad[];

  /** Metres by which the last round of the step still moved something. */
  readonly left: number;

  /**
   * Greatest way of something past a surface, over what it may go, or of anything over how far it was looked around it
   * where something that was left out came into reach. Above 1 it may have passed.
   */
  readonly way: number;

  /** The rigid pair with the largest unresolved swept travel ratio. */
  readonly rigidCrossing?: { readonly a: number; readonly b: number; readonly way: number };

  /** Initial readings until a mesh projection has finished changing the rigid poses. */
  readonly meetGaps?: readonly ILooseGap[] | undefined;

  /** First unresolved vertex-face or edge-edge crossing of the accepted cubics. */
  readonly meshCrossing?: ILooseFault;

  /** A possible passage through the interior of a facet between endpoint contacts. */
  readonly facetPassing?: { readonly facet: number; readonly solid: number };

  /** Metres by which what holds sheets and volumes together was left unmet in a small step. */
  readonly missed: number;

  /** Greatest depth of a touch whose give nobody stated, metres. */
  readonly depth: number;

  /** Numbers of the holds whose pull exceeded their bound. */
  readonly parted: readonly number[];

  /** Numbers of the joints whose load exceeded their bound. */
  readonly dropped: readonly number[];

  /** Greatest load of a hold or a joint over what it bears. Above 1 it parts. */
  readonly loaded?: number;

  /** Ties of rigid bodies whose pull exceeded their bound, once for each statement. */
  readonly snapped: readonly { readonly statement: number; readonly rigid: number }[];

  /** Ties of rigid bodies whose pull may have exceeded their bound within the step. Absent for none. */
  readonly opens?: readonly ILooseOpenLimit[];

  /** Loose parts and solids that stuck and let go, with their statement and the place where they did. */
  readonly loosened: readonly { readonly cord: number; readonly solid: number; readonly statement: number; readonly place: readonly [number, number, number] }[];

  /** Cords that stuck to each other and let go, with the place where they did. */
  readonly unlapped: readonly { readonly cross: ILooseCross; readonly place: readonly [number, number, number] }[];

  /** Pairs of solids that stuck and let go. */
  readonly freed: readonly ILooseMeet[];

  /** Speed-bounded near-pair search horizon computed during `stepLoose`, metres. */
  readonly near?: number;

  /** Initial cord gaps until the mesh projection checks its changes. Cleared before retention. */
  readonly pairGaps?: readonly { readonly pair: ILoosePair; readonly gap: number }[] | undefined;

  /** Earliest cord-to-cord lap crossing found during `stepLoose`, or `null` when none occurred. */
  readonly lapCrossing?: { readonly share: number; readonly near: number } | null;

  /** Weights actually used for the rigid position and momentum equations. */
  readonly balance?: { readonly far: number; readonly reach: number; readonly rate: number };

  /** Effective impulse duration for continuous `stepLoose` loads when multistep startup weighting differs from `length`. */
  readonly loadLength?: number;

  /** Index in `loads` where `sweepMeshes` reactions (always weighted by elapsed `length`) begin. */
  readonly meshLoadStart?: number;
}
