/**
 * A key's instant, which every keyed command orders.
 */
export interface IKeyed<Instant extends string> {
  time: Instant;
}
