/*
 * A mounted presentation: a rider seated in the saddle turns the trunk toward a
 * target before the arms present to it, since the seat and the legs keep the
 * pelvis facing the horse's travel.
 *
 * A standing presentation reaches `HumanWeaponPresent.TURN` off the heading by
 * the arms alone. In the saddle the trunk adds its own axial rotation, which
 * `prepareTurnedStrikingBlade` splits `HUMAN_TRUNK_POSE_CHEST` to the chest
 * and the rest to the lumbar spine, so a rider presents as far off the horse's
 * heading as the chest's and the spine's axial ranges (`AutoMovieEngineDefaultHumanoidRom`,
 * the bound `HumanSupportAim` keeps a moving support's aim within) allow plus
 * the arms' own `TURN`, which reaches behind the rider's shoulders, short of
 * dead astern: there the horse must turn.
 */
/**
 * The trunk turn a body can take to each side.
 */
export interface IHumanMountedPresentationRange {
  /**
   * The largest turn to the performer's left, degrees, at least 0.
   */
  left: number;

  /**
   * The largest turn to the performer's right, degrees, at most 0.
   */
  right: number;
}
