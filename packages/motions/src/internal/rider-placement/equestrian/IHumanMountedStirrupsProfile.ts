/*
 * The out-of-saddle seats of a mounted performance: the two-point seat, the
 * racing crouch and standing in the stirrups, each with both soles' balls on
 * their stirrups and the seat clear of the saddle, solved in the carrier
 * contact's frame (`HumanMountedSeats.IContext`).
 *
 * The two-point seat keeps "the seat clear of the saddle, the weight in the
 * stirrups and the hands forward" (Horse Illustrated, the two-point position);
 * the racing crouch rides short stirrups with the trunk level so the jockey
 * stays level while the horse moves beneath (Pfau et al. 2009, Science
 * 325:289); standing in the stirrups straightens the knees. No source read
 * gives the clearances, the trunk inclinations or the knee flexion, so each is
 * provisional and named in `profile`.
 */
/**
 * How an out-of-saddle seat stands over its stirrups.
 */
export interface IHumanMountedStirrupsProfile {
  /**
   * The seat socket above the saddle, thigh lengths; absent where `knee` sets
   * the height.
   */
  clear?: number;

  /**
   * The knee flexion that sets the height, degrees; absent where `clear`
   * does.
   */
  knee?: number;

  /**
   * The pelvis's forward inclination, degrees.
   */
  pitch: number;

  /**
   * How far the hips stand behind the stirrups, thigh lengths.
   */
  back: number;

  /**
   * The share of the carrier's rise and fall the pelvis is kept out of, 0
   * carried with the saddle to 1 level in space.
   */
  decouple: number;

  /**
   * How far up the reins toward the bit the hands take them, forearm lengths:
   * the shortened reins of a rider out of the saddle, the hands forward on
   * the neck.
   */
  reins: number;
}
