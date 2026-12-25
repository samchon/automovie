/** What counts as rest before the first second, and how long it is waited for. */
export interface ILooseSettling {
  /** Seconds in which the holds shut. Nothing rests before. */
  readonly shuts: number;

  /** Seconds after which everything is taken as it stands, those of the holds included. */
  readonly longest: number;

  /** Metres that no point goes farther than while everything rests. */
  readonly way: number;

  /** Seconds over which it must have stayed so. */
  readonly lasts: number;
}
