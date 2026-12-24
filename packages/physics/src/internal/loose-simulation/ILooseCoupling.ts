/** Things that push each other in a step, so that all of them share blocks of the system. */
export interface ILooseCoupling {
  /** Numbers of the points. */
  readonly points: readonly number[];

  /** Numbers of the rigid bodies. */
  readonly rigids: readonly number[];
}
