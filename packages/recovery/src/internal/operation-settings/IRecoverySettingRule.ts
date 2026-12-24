/** Which values of a setting have a meaning, and what one without is taken as. */
export interface IRecoverySettingRule {
  /** The value that stands in, or null to go on as when the setting is absent. */
  readonly assumed: number | null;

  /** Whether a fraction has no meaning. */
  readonly whole?: true;

  /** Lowest value, itself included. */
  readonly least?: number;

  /** Bound that the value stays above. */
  readonly above?: number;

  /** Highest value, itself included. */
  readonly most?: number;

  /** Bound that the value stays below. */
  readonly below?: number;
}
