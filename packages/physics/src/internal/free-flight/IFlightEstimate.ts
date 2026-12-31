/** What is only estimated of a flight that is followed in steps. */
export interface IFlightEstimate {
  /** Whether forces carry it off in the air, or the steps on a surface, through a solid and behind them do. */
  readonly type: "drift" | "steps";

  /** How far it may be off, as a multiple of what counts as met. */
  readonly left: number;

  /** Share of a picture that its steps take at most. */
  readonly fineness: number;
}
