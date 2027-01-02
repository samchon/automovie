import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingBase,
  IAutoMovieStagingGoal,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJointWay } from "../../primitives/act/IAutoMovieMotionJointWay";
import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IActParts } from "./IActParts";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";

/** What a builder states with names of its own. Each does what the function of its name does. */
export interface ILabelled extends IOwnNames {
  /** The label, for a cycle that the builder states. */
  readonly label: string;

  readonly act: <Props extends IAutoMovieMotionStart>(
    props: Props,
    write: (
      given: Omit<Props, "id" | "location">,
    ) => IActParts & Pick<IAutoMovieStagingGroup, "bindings" | "phasePose">,
  ) => IAutoMovieStagingGroup;

  readonly borne: (
    stance: Pick<IAutoMovieMotionStance, "bearings">,
    end: IAutoMovieInstantReference | null,
  ) => readonly StatementDraft[];

  readonly keeping: (
    name: string,
    stays: AutoMovieMotionWhen | null,
    end: IAutoMovieInstantReference | null,
  ) => IAutoMovieInstantReference | IAutoMovieStagingGoal.IInterval;

  readonly lasts: (
    after: string,
    when: AutoMovieMotionWhen | null,
  ) => ILabelled.IMoments;

  readonly leading: (
    name: string,
    arrives: AutoMovieMotionWhen | undefined,
    end: IAutoMovieInstantReference | null,
  ) => IAutoMovieStagingBase["during"];

  readonly meets: (
    name: string,
    arrives: AutoMovieMotionWhen | undefined,
    stays: AutoMovieMotionWhen | null,
  ) => ILabelled.IMoments;

  readonly shareOf: (
    cycle: string,
    share: IAutoMovieStagingNumber,
    passed?: string | true,
    of?: IAutoMovieStagingNumber,
  ) => IAutoMovieInstantReference;

  readonly touchesOf: (
    tag: string,
    touches: readonly AutoMovieMotionReach.IRepeat.ITouch[],
  ) => readonly StatementDraft[];

  readonly wound: (
    joints: readonly IAutoMovieMotionJointWay[],
    through: string,
  ) => readonly StatementDraft[];
}
export namespace ILabelled {
  /** Moments of an act and its `end`, which is `null` where the act stays open. */
  export interface IMoments {
    readonly moments: readonly Omit<IAutoMovieStagingInstant, "location">[];
    readonly end: IAutoMovieInstantReference | null;
  }
}
