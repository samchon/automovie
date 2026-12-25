/** Active runtime ownership handle stored non-enumerably on a bound light. */
export interface ILightPatternOwner {
  readonly baseDecay: number;
  readonly release: () => void;
}
