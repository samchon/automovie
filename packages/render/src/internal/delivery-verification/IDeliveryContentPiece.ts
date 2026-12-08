import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

export interface IDeliveryContentPiece {
  outcome: IAutoMovieDeliveryContentAudit.Outcome;
  start: IAutoMovieDeliveryContentAudit.ITimestamp;
  end: IAutoMovieDeliveryContentAudit.ITimestamp;
}
