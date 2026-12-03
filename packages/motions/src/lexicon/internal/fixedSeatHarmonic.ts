/*
 * The harmonic's coefficients and the least of two.
 */
export namespace fixedSeatHarmonic {
  /*
   * `A + B cos t + C sin t`.
   */
  export interface IHarmonic {
    /*
     * `A`.
     */
    constant: number;
    /*
     * `B`.
     */
    cosine: number;
    /*
     * `C`.
     */
    sine: number;
  }

  /*
   * Prepare the turn within `[−half, half]` where the greater of two harmonics
   * is least: at an end, at either harmonic's own extremum or where the two
   * cross, whichever reads least, the incoming turn kept on a tie.
   * Parameter half: The range's half width, radians.
   * Returns: The reader of the turn, radians, from the first harmonic, the
   * second and the turn the search arrives with, radians.
   */
  export function prepareBest(
    half: number,
  ): (left: IHarmonic, right: IHarmonic, incoming: number) => number {
    return (left: IHarmonic, right: IHarmonic, incoming: number): number => {
      const candidates: number[] = [incoming, -half, half];
      for (const f of [left, right])
        candidates.push(Math.atan2(-f.sine, -f.cosine));
      const a: number = left.constant - right.constant;
      const b: number = left.cosine - right.cosine;
      const c: number = left.sine - right.sine;
      const radius: number = Math.hypot(b, c);
      if (radius > 0 && Math.abs(a) <= radius) {
        const phase: number = Math.atan2(c, b);
        const separation: number = Math.acos(-a / radius);
        for (const angle of [phase - separation, phase + separation])
          candidates.push(Math.atan2(Math.sin(angle), Math.cos(angle)));
      }
      let chosen: number = incoming;
      let least: number = Infinity;
      for (const angle of candidates) {
        if (angle < -half || angle > half) continue;
        const x: number = Math.cos(angle);
        const y: number = Math.sin(angle);
        const score: number = Math.max(
          left.constant + left.cosine * x + left.sine * y,
          right.constant + right.cosine * x + right.sine * y,
        );
        if (score < least) {
          least = score;
          chosen = angle;
        }
      }
      return chosen;
    };
  }
}
