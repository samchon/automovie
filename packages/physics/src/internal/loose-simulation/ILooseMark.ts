/** What a point or a piece keeps of a solid that it touches or overlaps. */
export interface ILooseMark {
  /** 0 apart, 1 in touch, 2 let go and not apart since, 3 stuck, 5 in touch and sliding with a friction of its own. */
  readonly mark: number;

  /**
   * Where a point holds to the solid, in the axes of its link, metres. Of a piece it is how far its matter has
   * drawn the spring of the friction, in the same axes. It counts only while both touch.
   */
  readonly anchor: readonly [number, number, number];

  /** Metres by which it overlapped the solid at the begin and still does. They push nothing. */
  readonly sunk: number;
}
