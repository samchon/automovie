/** Place the rest endpoint so that a settling travel slows without reversing. */
export function readStrikingTravelRest(from: number, velocity: number, span: number): number {
  return from + 0.5 * velocity * span;
}
