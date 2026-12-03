/**
 * Whether an actor and a shot can carry an authored performance that depends on
 * specific face channels and framed body points, such as a signed exchange.
 */
export namespace IAutoMovieRenderExpressionReadiness {
  /** The essential expression channels a built model can and cannot show. */
  export interface IChannels {
    /** Channels the model displays, in the order asked. */
    carried: string[];

    /** Channels nothing on the model receives, in the order asked. */
    missing: string[];
  }
}
