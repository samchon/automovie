import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

export interface IDeliveryInterval {
  start: IAutoMovieDeliveryContentAudit.ITimestamp;
  end: IAutoMovieDeliveryContentAudit.ITimestamp;
}
