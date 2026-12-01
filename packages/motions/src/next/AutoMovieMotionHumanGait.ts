import { AutoMovieMotionHumanGaitLaws } from "./internal/AutoMovieMotionHumanGaitLaws";
import { AutoMovieMotionHumanGaitRows } from "./internal/AutoMovieMotionHumanGaitRows";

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
 * - `walkCadence`: Heel strikes entrained to a beat track: which beat each strike
 *   answers and when it lands, by the linear phase-correction model of
 *   sensorimotor synchronisation (Vorberg and Wing 1996, reviewed by Repp 2005,
 *   Psychon Bull Rev 12:969).
 * - `walkLegClearance`: How far two legs of one body pass into each other, read
 *   as the tangle audit reads them: each leg posed as the posture shows it (its
 *   hip, knee and ankle and its thigh's and shank's rotations, `HumanLegChain`,
 *   and its foot's rotation), and the deepest probe of either leg's thigh,
 *   shank, foot or toes in a segment of the other beyond the probe's own
 *   reference depth there (`AutoMovieMotionHumanAuditTangleModel.excess`).
 * - `walkStation`: A stepping plan walked to keep station on a moving point: a
 *   formation's slot, a steered trajectory, or a person followed.
 * - `walkSteps`: The footstep plan of a walk: footprints, their heel-strike and
 *   toe-off times, each foot's scheduled stance, and the pelvis path, all as
 *   closed functions of seconds.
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
 * - `Lexicon`: Named ways of going somewhere on foot; the composition gives the
 *   destination.
 * - `Pursuit`: Travel relative to another person, each a row of `approach`: the
 *   composition gives the person as the target.
 * - `TravelDoor`: Going through a doorway: travel that squares up before a named
 *   opening of one of the performance's obstacles, passes through its middle
 *   and comes out beyond it.
 * - `FrailWalk`: The walk of a frail older person, graded by `severity` from the
 *   ordinary walk (0) to a shuffle (1): each feature is the ordinary walk's own
 *   value carried linearly toward its frail end.
 * - `RaceGait`: The race walk: a walk driven to a run's speed without a flight.
 * - `crutchSit`: Sit down onto a chair with two crutches, or rise from it, in the
 *   prescribed order (Cornell Health and HealthLinkBC, Using crutches).
 * - `crutchStairs`: Climbing stairs on two crutches: "up with the good, down with
 *   the bad" (HealthLinkBC, Using crutches).
 * - `Proxemics`: Interpersonal distance: the gaps people keep, by relationship
 *   and purpose, as the chest-to-target gap an approach stops at.
 * - `HUMANOID_GAITS`: The five canonical humanoid gaits, the locomotion the
 *   `locomote` verb's `gait` enum names
 *   (`walk`/`run`/`sprint`/`sneak`/`march`), as ready {@link IAutoMovieGait}
 *   data a host drops into an actor context.
 * - `HUMANOID_PROFILE`: The canonical humanoid profile fixture: the same
 *   locomotion vocabulary as {@link HUMANOID_GAITS}, packaged as reusable
 *   profile data so a host can bind it onto any humanoid skeleton without
 *   hand-authored TypeScript clips.
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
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
  export import walk = AutoMovieMotionHumanGaitLaws.walk;

  /**
   * Running to a floor point at a jog, a run or a sprint: the walk's footstep
   * plan with a flight phase between stances, the law behind the chain's
   * `run`.
   *
   * A foot is on the ground for 0.4 of the stride at a jog, 0.35 at a run and
   * 0.25 at a sprint. The speeds are about 2.3, 3.4 and 6.8 m/s at a 0.93 m
   * hip.
   */
  export import run = AutoMovieMotionHumanGaitLaws.run;

  /**
   * Walking up to a person, a prop or a point and stopping at an interpersonal
   * distance, facing it: the law behind the chain's `approach`.
   *
   * The front of the chest stops the requested gap short of the target,
   * measured horizontally along the line from where the performer starts. The
   * walk places whole steps to that stop, so the body faces the target. The
   * target is read once, at the start.
   */
  export import approach = AutoMovieMotionHumanGaitLaws.approach;

  /**
   * Walking to a floor point while carrying a load or pushing a wheeled one: a
   * bag in one hand, a box in both hands, a child on the hip, or a cart or
   * stroller pushed by its handle. It is the law behind the chain's `carry`.
   *
   * The legs and the free arm walk as `walk` does. The arms that hold the load
   * stop swinging, and the load, a share of the body's mass in [0, 0.25], slows
   * a held load's walk and leans the trunk.
   */
  export import carryLoad = AutoMovieMotionHumanGaitLaws.carryLoad;

  /**
   * A walk with a floor aid (a walker, a cane or a crutch), the aid's path and
   * the body fitted on one clock.
   *
   * A walker advances while both feet bear, a cane or crutch advances while the
   * opposite foot swings, and a parked aid stays fixed. Each station's
   * `seconds` is the author's, so the speed is its distance over them; choose
   * 0.6 m/s or slower for a frail walker.
   */
  export import aidWalk = AutoMovieMotionHumanGaitLaws.aidWalk;

  /**
   * Walking on two crutches.
   *
   * Each station first advances both crutch tips with the feet standing, then
   * the hands bear on the handgrips while the feet swing. In a three-point gait
   * only the sound foot steps and the injured leg is held off the floor; in a
   * swing-to gait both feet land level with the tips, and in a swing-through
   * gait past them. The crutch props move on the walk's clock.
   */
  export import crutchWalk = AutoMovieMotionHumanGaitLaws.crutchWalk;

  /**
   * Sweeping a long cane while walking, performed over a walk with `over`.
   *
   * The cane hand is held at the body's midline at waist height. At each
   * landing of a foot the tip touches the floor on the opposite side, just
   * outside the body's widest part. Between touches the tip crosses lifted (a
   * two-point touch) or sliding on the floor (constant contact).
   */
  export import caneSweep = AutoMovieMotionHumanGaitLaws.caneSweep;

  /**
   * Named ways of going somewhere on foot, as laws to register in the
   * performance's `laws`; the composition gives the destination.
   *
   * `stroll`, `hurry`, `trudge` and `swagger` are walks with the presets of the
   * same names, and `jog` and `sprint` fix the run's pace. Styles whose speed
   * no pace has, such as `march` (120 steps a minute of 0.762 m), run the
   * walk's stepping plan in a gait of their own.
   */
  export import Lexicon = AutoMovieMotionHumanGaitRows.HumanGait;

  /**
   * Travel relative to another person, as laws to register in the performance's
   * `laws`; the composition gives the person as the target.
   *
   * `follow` and `escort` stop where the person comes to rest, `confront` steps
   * up to where they stand, `intercept` heads a moving person off and `chase`
   * runs to do it, and `flee` runs straight away. Compose the person pursued
   * before the pursuer (`leader.with(follower)`); the other order is refused.
   */
  export import Pursuit = AutoMovieMotionHumanGaitRows.HumanPursuit;

  /**
   * Going through a doorway: register its `passThrough` law to square up before
   * a named opening of one of the performance's obstacles, pass through its
   * middle and come out beyond it.
   *
   * An opening narrower than the walker's chest or lower than the walker's
   * height is refused with the measure it would need. A door's leaf is not
   * opened; the opening is treated as a hole.
   */
  export import TravelDoor = AutoMovieMotionHumanGaitRows.HumanTravelDoor;

  /**
   * The walk of a frail older person, graded by `severity` from the ordinary
   * walk (0) to a shuffle (1).
   *
   * Each feature moves linearly from the ordinary walk's value toward its frail
   * end. At a full shuffle the speed is 0.6 m/s at a 0.93 m hip, the step is
   * the shortest the walk admits, the foot barely clears the floor, the trunk
   * stoops and the arms barely swing.
   */
  export import FrailWalk = AutoMovieMotionHumanGaitRows.HumanFrailWalk;

  /**
   * The race walk: a walk driven to a run's speed with one foot always on the
   * ground and the advancing leg straight from contact until it passes under
   * the body (World Athletics rule TR54.2).
   *
   * The double support is very short, the pelvis barely rises and the arms pump
   * with the elbows near a right angle. The speed is about 2.9 m/s at a 0.93 m
   * hip.
   */
  export import RaceGait = AutoMovieMotionHumanGaitRows.HumanRaceGait;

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
  export import crutchSit = AutoMovieMotionHumanGaitRows.HumanCrutchSit;

  /**
   * Climbing stairs on two crutches, up with the sound leg and down with the
   * crutches first, the injured leg held off the steps.
   *
   * Going up, each step sets the sound foot on the next tread (`footUp<n>`) and
   * then lifts both crutches onto it (`crutchUp<n>`). Going down, the crutches
   * go first (`crutchDown<n>`) and the sound foot follows (`footDown<n>`).
   */
  export import crutchStairs = AutoMovieMotionHumanGaitRows.HumanCrutchStairs;

  /**
   * Interpersonal distances: the named chest-to-target gaps an approach stops
   * at, by relationship and purpose, after Hall's zones (The Hidden Dimension,
   * 1966). Among them `intimate` is 0.3 m, `faceToFace` 0.6 m, `personal` 1.0 m
   * and `fighting` 1.5 m.
   */
  export import Proxemics = AutoMovieMotionHumanGaitRows.HumanProxemics;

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
   * Heel strikes kept to a beat track: which beat each heel strike answers and
   * when it lands, by the linear phase-correction model of sensorimotor
   * synchronisation (Vorberg and Wing 1996).
   *
   * The walk's `cadence` parameter uses it. Each strike corrects a share of the
   * previous strike's offset from its beat, with the walker's own timing
   * variability.
   */
  export import walkCadence = AutoMovieMotionHumanGaitLaws.walkCadence;

  /**
   * How deep two legs of one body pass into each other, measured as the verdict
   * report's tangle check measures them.
   *
   * A planner that keeps it within the check's tolerance keeps crossing legs,
   * such as a sideways recovery's, clear of each other.
   */
  export import walkLegClearance = AutoMovieMotionHumanGaitLaws.walkLegClearance;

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
   * The footstep plan of a walk: footprints, their heel-strike and toe-off
   * times, each foot's stance and the pelvis path, all as closed functions of
   * seconds.
   *
   * Footprints follow the path through the `via` points to the destination, one
   * even step apart in full stride and closer while the pelvis speeds up and
   * slows down.
   */
  export import walkSteps = AutoMovieMotionHumanGaitLaws.walkSteps;

  /**
   * The stroll preset for `walk`: the `slow` pace (about 0.82 m/s at a 0.93 m
   * hip) on steps 0.9 times the pace's, about 94 steps a minute, with an arm
   * swing of 0.8; leisure, waiting about, a quiet street. Spread it into the
   * walk's parameters beside `to`.
   */
  export import STROLL = AutoMovieMotionHumanGaitRows.STROLL;

  /**
   * The hurry preset for `walk`: the `fast` pace (about 1.72 m/s at a 0.93 m
   * hip) on steps 1.1 times the pace's, about 125 steps a minute, with an arm
   * swing of 1.3; late for something, an errand that is not a run. Spread it
   * into the walk's parameters beside `to`.
   */
  export import HURRY = AutoMovieMotionHumanGaitRows.HURRY;

  /**
   * The trudge preset for `walk`: the `slow` pace (about 0.82 m/s at a 0.93 m
   * hip) on steps 0.8 times the pace's, about 106 steps a minute, with an arm
   * swing of 0.4; exhaustion, defeat, a long march home. Spread it into the
   * walk's parameters beside `to`.
   */
  export import TRUDGE = AutoMovieMotionHumanGaitRows.TRUDGE;

  /**
   * The swagger preset for `walk`: the `normal` pace (about 1.5 m/s at a 0.93 m
   * hip) with an arm swing of 1.5 and the elbows held 20 degrees out;
   * confidence, a challenge, showing off. Spread it into the walk's parameters
   * beside `to`.
   */
  export import SWAGGER = AutoMovieMotionHumanGaitRows.SWAGGER;

  /**
   * The follow preset for `approach`: come up behind the person (`from:
   * "behind"`) to the social distance (`at: "social"`), matching their speed on
   * the way (`track: "pace"`). Spread it into the approach's parameters beside
   * the person as `target`.
   */
  export import FOLLOW = AutoMovieMotionHumanGaitRows.FOLLOW;

  /**
   * The escort preset for `approach`: come to the person's left side (`from:
   * "left"`) at the personal distance (`at: "personal"`), matching their speed
   * on the way (`track: "pace"`). Spread it into the approach's parameters
   * beside the person as `target`.
   */
  export import ESCORT = AutoMovieMotionHumanGaitRows.ESCORT;

  /**
   * The confront preset for `approach`: step up in front of the person (`from:
   * "front"`) face to face (`at: "faceToFace"`). Spread it into the approach's
   * parameters beside the person as `target`.
   */
  export import CONFRONT = AutoMovieMotionHumanGaitRows.CONFRONT;

  /**
   * The canonical humanoid profile: the same five gaits as `HUMANOID_GAITS`,
   * packaged as profile data a host binds onto any humanoid skeleton.
   *
   * It adds no drivers and no range-of-motion limits. Its rows are shared, so
   * do not mutate them.
   */
  export import HUMANOID_PROFILE = AutoMovieMotionHumanGaitRows.HUMANOID_PROFILE;
}
