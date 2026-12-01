import { AutoMovieMotionHumanGaitLaws } from "./internal/AutoMovieMotionHumanGaitLaws";
import { AutoMovieMotionHumanGaitRows } from "./internal/AutoMovieMotionHumanGaitRows";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanCaneSweep,
  IAutoMovieMotionHumanCarry,
  IAutoMovieMotionHumanCrutchSit,
  IAutoMovieMotionHumanCrutchStairs,
  IAutoMovieMotionHumanCrutchWalk,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieProfile,
} from "@automovie/interface";

/**
 * The gaits: walking and running to a floor point, travel relative to a person,
 * passing an opening and walking with a load, with the styled gaits and the
 * aided walks, which run the walk's stepping plan.
 *
 * Every gait shares one speed model: a pace is a Froude number `Fr` and the
 * speed is `v = sqrt(Fr g l)` for the hip height `l` (`walk.FROUDE`,
 * `run.GAITS`): a body with a longer leg is faster by the square root of `l`,
 * its step is longer by `l` and its steps a minute fall by the square root of
 * `l`. Every speed and steps a minute stated on these types is at the reference
 * hip, 0.93 m (`walkRoot.REFERENCE_HIP`). `stride` changes the step and the
 * steps a minute inversely and leaves the speed; `manner.pace` multiplies the
 * speed (`IAutoMovieMotionManner.pace`).
 *
 * `WalkPace` and `RunPace` name the closed paces. A style that fixes more than
 * the pace is a preset, data spread into `walk`'s parameters beside the
 * destination: `AutoMovieMotionHumanGait.STROLL`, `HURRY` and `TRUDGE`
 * (`IStridePreset`) and `SWAGGER` (`ICarriagePreset`); a preset adds no method.
 * The approach has presets too: `FOLLOW` and `ESCORT`
 * (`ITrackingApproachPreset`) and `CONFRONT` (`IFacingApproachPreset`). A jog
 * and a sprint fix only the run's pace, so they are `pace: "jog"` and `pace:
 * "sprint"`, with no preset.
 *
 * Every method appends its action to the chain and returns the chain. Its
 * `anchor` is the action's id, unique in the composition, which another action
 * syncs to (`sync({ of })`) or is cut on (`until({ of, event })`).
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `walk`: Walking to a floor point in whole steps, ending with the feet side by
 *   side.
 * - `run`: Running to a floor point, at a jog, a run or a sprint: the walk's
 *   footprint plan in a running gait, with a flight phase between stances.
 * - `approach`: Walking up to a person, a prop or a point and stopping at an
 *   interpersonal distance, facing it.
 * - `carryLoad`: Walking to a floor point while carrying a load or pushing a
 *   wheeled one: a bag in one hand, a box in both hands before the body, a
 *   child on the hip, or a cart or stroller pushed by its handle.
 * - `aidWalk`: A floor-aid gait with an explicit prop curve and body fitting on
 *   the same clock.
 * - `crutchWalk`: Walking on two crutches: a crutch gait on the support law, the
 *   crutches advancing on their own track and the body swinging on the hands.
 * - `caneSweep`: Sweep a long cane while walking, performed over the walk.
 * - `walkStation`: A stepping plan walked to keep station on a moving point: a
 *   formation's slot, a steered trajectory, or a person followed.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `STROLL`: The stroll preset: the `slow` walk (about 0.82 m/s at the reference
 *   hip) on steps 0.9 times the pace's, about 94 steps a minute, the arms swung
 *   0.8; leisure, waiting about, a quiet street.
 * - `HURRY`: The hurry preset: the `fast` walk (about 1.72 m/s at the reference
 *   hip) on steps 1.1 times the pace's, about 125 steps a minute, the arms
 *   swung 1.3; late for something, a purposeful errand that is not a run.
 * - `TRUDGE`: The trudge preset: the `slow` walk (about 0.82 m/s at the reference
 *   hip) on steps 0.8 times the pace's, about 106 steps a minute, the arms
 *   swung 0.4; exhaustion, defeat, a long march home.
 * - `SWAGGER`: The swagger preset: the `normal` walk (about 1.5 m/s at the
 *   reference hip), the arms swung 1.5 and the elbows held 20 degrees out;
 *   confidence, a challenge, showing off.
 * - `FOLLOW`: The follow preset: come up behind the person (`from: "behind"`) to
 *   the social distance (`at: "social"`, `HumanProxemics.GAPS`), matching their
 *   speed on the way (`track: "pace"`), as a follower closes the gap.
 * - `ESCORT`: The escort preset: come to the person's left side (`from: "left"`)
 *   at the personal distance (`at: "personal"`, `HumanProxemics.GAPS`),
 *   matching their speed on the way (`track: "pace"`), as an escort takes
 *   station.
 * - `CONFRONT`: The confront preset: step up in front of the person (`from:
 *   "front"`) face to face (`at: "faceToFace"`, `HumanProxemics.GAPS`), as a
 *   confrontation begins.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `crutchSit`: Sit down onto a chair with two crutches, or rise from it, in the
 *   prescribed order (Cornell Health and HealthLinkBC, Using crutches).
 * - `crutchStairs`: Climbing stairs on two crutches: "up with the good, down with
 *   the bad" (HealthLinkBC, Using crutches).
 * - `HUMANOID_GAITS`: The five canonical humanoid gaits, the locomotion the
 *   `locomote` verb's `gait` enum names
 *   (`walk`/`run`/`sprint`/`sneak`/`march`), as ready {@link IAutoMovieGait}
 *   data a host drops into an actor context.
 * - `HUMANOID_PROFILE`: The canonical humanoid profile fixture: the same
 *   locomotion vocabulary as {@link HUMANOID_GAITS}, packaged as reusable
 *   profile data so a host can bind it onto any humanoid skeleton without
 *   hand-authored TypeScript clips.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanGait} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanGait {
  /**
   * Walking to a floor point in whole steps, ending with the feet side by side:
   * the law behind the chain's `walk`.
   *
   * The pace sets the speed by the hip height: `slow`, `normal` and `fast` are
   * about 0.82, 1.51 and 1.72 m/s at a 0.93 m hip, and a longer leg walks
   * faster by the square root of its length. Each stride is 60 % stance and 40
   * % swing, the pelvis sways about 2 cm toward the stance foot, and the arms
   * swing opposite the legs.
   */
  export const walk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWalkParams> =
    AutoMovieMotionHumanGaitLaws.walk;

  /**
   * Running to a floor point at a jog, a run or a sprint: the walk's footstep
   * plan with a flight phase between stances, the law behind the chain's
   * `run`.
   *
   * A foot is on the ground for 0.4 of the stride at a jog, 0.35 at a run and
   * 0.25 at a sprint. The speeds are about 2.3, 3.4 and 6.8 m/s at a 0.93 m
   * hip.
   */
  export const run: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRun.IParams> =
    AutoMovieMotionHumanGaitLaws.run;

  /**
   * Walking up to a person, a prop or a point and stopping at an interpersonal
   * distance, facing it: the law behind the chain's `approach`.
   *
   * The front of the chest stops the requested gap short of the target,
   * measured horizontally along the line from where the performer starts. The
   * walk places whole steps to that stop, so the body faces the target. The
   * target is read once, at the start.
   */
  export const approach: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanApproach.IParams> =
    AutoMovieMotionHumanGaitLaws.approach;

  /**
   * Walking to a floor point while carrying a load or pushing a wheeled one: a
   * bag in one hand, a box in both hands, a child on the hip, or a cart or
   * stroller pushed by its handle. It is the law behind the chain's `carry`.
   *
   * The legs and the free arm walk as `walk` does. The arms that hold the load
   * stop swinging, and the load, a share of the body's mass in [0, 0.25], slows
   * a held load's walk and leans the trunk.
   */
  export const carryLoad: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCarry.IParams> =
    AutoMovieMotionHumanGaitLaws.carryLoad;

  /**
   * A walk with a floor aid (a walker, a cane or a crutch), the aid's path and
   * the body fitted on one clock.
   *
   * A walker advances while both feet bear, a cane or crutch advances while the
   * opposite foot swings, and a parked aid stays fixed. Each station's
   * `seconds` is the author's, so the speed is its distance over them; choose
   * 0.6 m/s or slower for a frail walker.
   */
  export const aidWalk: IAutoMovieMotionHumanAidWalk.ILaw =
    AutoMovieMotionHumanGaitLaws.aidWalk;

  /**
   * Walking on two crutches.
   *
   * Each station first advances both crutch tips with the feet standing, then
   * the hands bear on the handgrips while the feet swing. In a three-point gait
   * only the sound foot steps and the injured leg is held off the floor; in a
   * swing-to gait both feet land level with the tips, and in a swing-through
   * gait past them. The crutch props move on the walk's clock.
   */
  export const crutchWalk: IAutoMovieMotionHumanCrutchWalk.ILaw =
    AutoMovieMotionHumanGaitLaws.crutchWalk;

  /**
   * Sweeping a long cane while walking, performed over a walk with `over`.
   *
   * The cane hand is held at the body's midline at waist height. At each
   * landing of a foot the tip touches the floor on the opposite side, just
   * outside the body's widest part. Between touches the tip crosses lifted (a
   * two-point touch) or sliding on the floor (constant contact).
   */
  export const caneSweep: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCaneSweep> =
    AutoMovieMotionHumanGaitLaws.caneSweep;

  /**
   * Sit down onto a chair with two crutches, or rise from it, in the prescribed
   * order (Cornell Health and HealthLinkBC, Using crutches).
   *
   * Sitting, the hands take the crutch grips (`taken`), both crutches go into
   * the injured side's hand (`gathered`) and the sound hand reaches back to the
   * chair (`reached`) before the body sits. Rising, the sound hand pushes on
   * the chair, takes its crutch back (`taken`) and both crutches are planted
   * (`planted`). The injured leg stays off the floor throughout.
   */
  export const crutchSit: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCrutchSit> =
    AutoMovieMotionHumanGaitRows.HumanCrutchSit;

  /**
   * Climbing stairs on two crutches, up with the sound leg and down with the
   * crutches first, the injured leg held off the steps.
   *
   * Going up, each step sets the sound foot on the next tread (`footUp<n>`) and
   * then lifts both crutches onto it (`crutchUp<n>`). Going down, the crutches
   * go first (`crutchDown<n>`) and the sound foot follows (`footDown<n>`).
   */
  export const crutchStairs: IAutoMovieMotionHumanCrutchStairs.ILaw =
    AutoMovieMotionHumanGaitRows.HumanCrutchStairs;

  /**
   * The five canonical humanoid gaits (`walk`, `run`, `sprint`, `sneak` and
   * `march`) as ready {@link IAutoMovieGait} data a host drops into an actor
   * context.
   *
   * The shapes are fixed and tuned to stay inside the humanoid range of motion;
   * the body is what varies. `sneak` crouches and keeps the feet down longer,
   * `march` lifts the knees high, and `sprint` reaches far with short
   * contacts.
   */
  export import HUMANOID_GAITS = AutoMovieMotionHumanGaitRows.HUMANOID_GAITS;

  /**
   * A stepping plan that keeps station on a moving point: a formation slot, a
   * steered trajectory or a person followed.
   *
   * While the point moves, the walker's acceleration is proportional to the
   * difference between the two speeds (Rio, Rhea and Warren 2014); once the
   * point stops, the walker finishes at its own pace. The walk's `station` and
   * the approach's `track` use it.
   */
  export import walkStation = AutoMovieMotionHumanGaitLaws.walkStation;

  /**
   * The stroll preset for `walk`: the `slow` pace (about 0.82 m/s at a 0.93 m
   * hip) on steps 0.9 times the pace's, about 94 steps a minute, with an arm
   * swing of 0.8; leisure, waiting about, a quiet street. Spread it into the
   * walk's parameters beside `to`.
   */
  export const STROLL: IAutoMovieMotionHumanGait.IStridePreset =
    AutoMovieMotionHumanGaitRows.STROLL;

  /**
   * The hurry preset for `walk`: the `fast` pace (about 1.72 m/s at a 0.93 m
   * hip) on steps 1.1 times the pace's, about 125 steps a minute, with an arm
   * swing of 1.3; late for something, an errand that is not a run. Spread it
   * into the walk's parameters beside `to`.
   */
  export const HURRY: IAutoMovieMotionHumanGait.IStridePreset =
    AutoMovieMotionHumanGaitRows.HURRY;

  /**
   * The trudge preset for `walk`: the `slow` pace (about 0.82 m/s at a 0.93 m
   * hip) on steps 0.8 times the pace's, about 106 steps a minute, with an arm
   * swing of 0.4; exhaustion, defeat, a long march home. Spread it into the
   * walk's parameters beside `to`.
   */
  export const TRUDGE: IAutoMovieMotionHumanGait.IStridePreset =
    AutoMovieMotionHumanGaitRows.TRUDGE;

  /**
   * The swagger preset for `walk`: the `normal` pace (about 1.5 m/s at a 0.93 m
   * hip) with an arm swing of 1.5 and the elbows held 20 degrees out;
   * confidence, a challenge, showing off. Spread it into the walk's parameters
   * beside `to`.
   */
  export const SWAGGER: IAutoMovieMotionHumanGait.ICarriagePreset =
    AutoMovieMotionHumanGaitRows.SWAGGER;

  /**
   * The follow preset for `approach`: come up behind the person (`from:
   * "behind"`) to the social distance (`at: "social"`), matching their speed on
   * the way (`track: "pace"`). Spread it into the approach's parameters beside
   * the person as `target`.
   */
  export const FOLLOW: IAutoMovieMotionHumanGait.ITrackingApproachPreset =
    AutoMovieMotionHumanGaitRows.FOLLOW;

  /**
   * The escort preset for `approach`: come to the person's left side (`from:
   * "left"`) at the personal distance (`at: "personal"`), matching their speed
   * on the way (`track: "pace"`). Spread it into the approach's parameters
   * beside the person as `target`.
   */
  export const ESCORT: IAutoMovieMotionHumanGait.ITrackingApproachPreset =
    AutoMovieMotionHumanGaitRows.ESCORT;

  /**
   * The confront preset for `approach`: step up in front of the person (`from:
   * "front"`) face to face (`at: "faceToFace"`). Spread it into the approach's
   * parameters beside the person as `target`.
   */
  export const CONFRONT: IAutoMovieMotionHumanGait.IFacingApproachPreset =
    AutoMovieMotionHumanGaitRows.CONFRONT;

  /**
   * The canonical humanoid profile: the same five gaits as `HUMANOID_GAITS`,
   * packaged as profile data a host binds onto any humanoid skeleton.
   *
   * It adds no drivers and no range-of-motion limits. Its rows are shared, so
   * do not mutate them.
   */
  export const HUMANOID_PROFILE: IAutoMovieProfile =
    AutoMovieMotionHumanGaitRows.HUMANOID_PROFILE;
}
