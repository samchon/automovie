/** What a shadow material that learned a caster's coverage draws with. */
export interface IShadowMask {
  /** The UV layout its program was last built for. */
  layout: string;

  /**
   * The share of light that passes the caster beyond its opacity, from 0 to 1,
   * or a negative number for a caster that is solid where it is not cut.
   */
  readonly passing: { value: number };
}
