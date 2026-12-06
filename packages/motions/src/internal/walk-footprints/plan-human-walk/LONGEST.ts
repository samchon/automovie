/**
 * The longest step, hip heights: the trailing thigh at the hip's 30 degrees of
 * extension less a 2 degree margin, the leading one at its 20 degrees of
 * flexion at contact (Perry and Burnfield).
 */
export const LONGEST: number =
  Math.sin((28 * Math.PI) / 180) + Math.sin((20 * Math.PI) / 180);
