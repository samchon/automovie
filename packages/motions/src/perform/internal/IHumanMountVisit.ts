/*
 * One socket sample a mounted carrier's read is inside: the prop read and the
 * film second it is read at. A socket chain is the ordered array of the visits
 * it passed through, so a chain that returns to a prop at the same second is
 * refused rather than read forever.
 */
export interface IHumanMountVisit {
  /*
   * The prop read.
   */
  subject: string;

  /*
   * The film second it is read at.
   */
  seconds: number;
}
