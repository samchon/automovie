/** How far a ball that still hops a little is away from one that lies. */
export interface IFlightHops {
  /** Seconds after which it lies at the latest. */
  readonly lasts: number;

  /** Metres along the normal by which one of both is above the face at most. */
  readonly rises: number;

  /** Its greatest speed along the normal, metres per second. */
  readonly speed: number;

  /** Greatest slip of one of both beside that of a ball that lies, metres per second. It is gone when it lies. */
  readonly slip: number;

  /** Metres that this gives at most. */
  readonly way: number;

  /** What the slip of the given ball has at the begin for one that lies, beside its own, metres per second. */
  readonly raise: readonly number[];

  /** By how much that of the true one may differ from it in addition. */
  readonly slipped: number;
}
