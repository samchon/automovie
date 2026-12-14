import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
} from "@automovie/interface";

import type { IResult as IHumanPropSweepResult } from "../../human-performance-reading/human-prop-sweep/IResult";

/** A sweep can supply the leg it prepared along with its contact result. */
export interface ILegsProps extends Omit<
  IAutoMovieMotionHumanPropOutcome.ILegsProps,
  "meet" | "settle"
> {
  /** The disposition of the first contact, already read for its flight. */
  firstOutcome: IAutoMovieProjectileContinue.IOutcome | undefined;

  /** A fixed support under a level launch, up to its edge. */
  support?: {
    resistance: number;
    edge: number;
    faces: ReadonlySet<string>;
    receding: ReadonlySet<string>;
  };

  /** The launch's absolute second, when it is placed on a film. */
  launchTime?: number;

  meet(
    projectile: IAutoMovieProjectile,
    base: number,
    leave?: string,
    departing?: string,
    supporting?: ReadonlySet<string>,
    until?: number,
  ): IAutoMovieMotionHumanPropOutcome.IMeeting | IHumanPropSweepResult | null;

  /** Place a later contact once its material response is admitted. */
  settle(
    meeting: IAutoMovieMotionHumanPropOutcome.IMeeting,
    projectile: IAutoMovieProjectile,
    base: number,
    outcome: IAutoMovieProjectileContinue.IOutcome | undefined,
  ): IAutoMovieMotionHumanPropFlight.IContact;
}
