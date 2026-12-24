/** What a frame missed before its surfaces were made firmer. */
export interface ILooseTrial {
  /** Metres by which its steps missed the laws. */
  readonly error: number;

  /** Metres for each newton that a firm surface gave. */
  readonly give: number;
}
