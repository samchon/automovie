import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieMotionHumanColliders } from "@automovie/interface";

/*
 * A pose's bones and placed segments, as `poseBones` and
 * `HumanColliderPlacement` give them.
 */
export interface IPrepareHumanArmRoomRead {
  /*
   * Each bone's frame.
   */
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
  /*
   * The placed segments, in the profile's order.
   */
  placed: IAutoMovieMotionHumanColliders.IPlaced[];
}
