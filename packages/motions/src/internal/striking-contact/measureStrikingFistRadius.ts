/** Read the staged half-width of a closed fist from the hand length. */
export function measureStrikingFistRadius(hand: number): number {
  return 0.23 * hand;
}
