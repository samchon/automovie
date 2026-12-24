import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** One stream of a delivery beside what was ordered in its place. */
export interface IDeliveryTrack {
  /** The medium of the stream. */
  media: IAutoMovieDeliveryContentAudit.Media;

  /** The evidence of the file, `missing` when it has no stream here. */
  stream: IAutoMovieDeliveryContentAudit.IStream;

  /** The input the stream was encoded from, when it was measured. */
  reference?: IAutoMovieDeliveryContentAudit.IStream;

  /** Whether the delivery must have the stream. */
  required: boolean;

  /** The role ordered in this place, else the one the file states. */
  role?: string;

  /** How the file's sound track differs from the one ordered in its place. */
  misplaced?: {
    kind: "extra-stream" | "order-mismatch";
    reason: string;
  };
}
