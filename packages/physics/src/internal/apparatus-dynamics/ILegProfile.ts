/** The share of the greatest crouch over a stroke whose clock runs from 0 to 1. */
export interface ILegProfile {
  value(share: number): number;
  rate(share: number): number;
  acceleration(share: number): number;
}
