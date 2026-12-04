import type { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionLeggedMoved,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  plan as planImplementation,
  move as moveImplementation,
  imprint as imprintImplementation,
  pose as poseImplementation,
} from "../internal/nonhuman-locomotion/legged";

/**
 * Legged locomotion along a trajectory: which gait and lead each stride takes, and
 * when every foot lands and lifts, for a horse, a dog, a camel or any entity
 * with a gait table.
 *
 * Use it to time an animal's footfalls on a planned trajectory of legs and to give
 * a rider or a walker beside it the cues to time to: a rising trot sits and
 * rises to the diagonals (`leftDiagonalOn<k>`), a canter's lead is known per
 * stride, and every touchdown is an instant (`leftForeOn<k>`). A wheeled entity
 * follows its vehicle kinematics (`AutoMovieEngineMotionVehicle`) instead, and
 * a person walks on the human step and base owners.
 */
export namespace AutoMovieMotionLegged {
  /**
   * One selected stance and its authored bearing patch.
   *
   * @evidence contracts/development/common.md#meaningful-documentation States how to locate the stance and the units and frame of its load and outline.
   * @evidence contracts/development/design.md#principled-representation One ordered stance index binds to the movement's actual film-clock support window at preparation.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Only the authored load and outline are supplied, since the prepared movement already fixes timing and placement.
   */
  export interface IImprintContact {
    /** Zero-based index into the movement's ordered `footfalls.stances`. */
    stance: number;

    /** Constant vertical load in newtons over the stance. */
    load: number;

    /** The grid-aligned XZ outline in world metres, around the sole's contact point. */
    outline: readonly IAutoMovieVector3[];
  }

  /**
   * A legged movement and the footprints to press into its ground.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the original movement, ordering and inherited ground and material contract.
   * @evidence contracts/development/design.md#principled-representation Accepts only a successful placed movement and binds each selected patch against its displayed touchdown.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Reuses the imprint engine's ground and material types instead of redeclaring soil mechanics.
   */
  export interface IImprint<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > extends Pick<AutoMovieEngineGroundImprint.IProps, "ground" | "material"> {
    /** A successful displayed movement from {@link move}. */
    movement: IAutoMovieMotionLeggedMoved<Gait, Effector, Link>;

    /** The bearing patches in strictly increasing stance index order. */
    contacts: readonly IImprintContact[];
  }

  /**
   * Plan the footfalls of a legged entity along a trajectory.
   *
   * Each stride takes the gait a cue commands, or the one the speed calls for
   * at the table's change points (`IAutoMovieGaitTable.IChange`), holding its
   * gait within the table's hysteresis either side; its duration is its gait's
   * stride length at the speed, the table's rows scaled to the body's height by
   * dynamic similarity (Alexander and Jayes, "A dynamic similarity hypothesis
   * for the gaits of quadrupedal mammals", J Zool 201:135-152, 1983). Each foot
   * lands at its Hildebrand phase of the stride and stands for its duty factor
   * (Hildebrand, "Symmetrical gaits of horses", Science 150:701-708, 1965). A
   * leaded gait takes the cue's lead or the inside lead of the turn it is in or
   * comes to, changing on the middle of a straight between turns of opposite
   * sides, and a lead changes in one suspension with all four feet. Where the
   * trajectory backs, the stride takes the table's backward gait
   * (`IAutoMovieGaitTable.backward`), a horse's rein-back. A change of gait
   * passes over the strides `props.transition` gives. A departure from a stand
   * starts square, the first foot moving at the trajectory's start, and a halt ends
   * square, every foot in the air landing at the gait's slowest cadence. The
   * plan is a pure function of its inputs: the same props give the same plan,
   * and its clock reads the same at any second in any order.
   *
   * Tables with other pair names or counts use their authored phases directly.
   * Each pair can override the stance duration at each speed row. The first
   * scheduled lift sets the departure from a stand.
   *
   * A cue's change of gait takes effect at the cue's start, the stride in
   * progress lengthened or shortened by up to half a stride to end there, so a
   * group of animals of different sizes given the same cues changes gait at the
   * same second, as a ridden formation's horses change gait on the command;
   * without cues each animal changes at its own speed. A cue less than half a
   * stride after the plan's start takes effect at its first stride's end. Give
   * `props.seed` a stable value for an individual animal to draw its tempo
   * within the table's stride spread. The same share applies at every speed
   * across trajectories. Set `props.body.tempo` to choose the share explicitly. If
   * both are absent, the table's central cadence applies.
   *
   * @param props The table, body, trajectory, cues and transition strides.
   * @returns The plan, or the first defect: a timed or jerk-capped trajectory (no
   *   constant-acceleration speed profile), a trajectory leg driven in reverse by a
   *   table without a backward gait, a cue commanding another gait where the
   *   trajectory backs, a body height, hip height or tempo out of range, a mass
   *   missing for a mass change rule, a cue naming a gait the table lacks or a
   *   cue window that does not increase or overlaps the one before, a
   *   transition length that is not positive, a speed outside the stride's
   *   gait's rows (`trajectory.speed`, or the cue's gait), or a change of gait too
   *   quick for a foot to lift before it lands again (`transition`), an empty
   *   limb table, or an invalid explicitly stated stance duration.
   */
  export function plan<Gait extends string, Effector extends string>(
    props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
  ):
    | IAutoMovieMotionLegged.ISuccess<Gait, Effector>
    | IAutoMovieMotionLeggedFailure {
    return planImplementation<Gait, Effector>(props);
  }

  /**
   * Move a legged entity along a trajectory: its footfalls planned as `plan` plans
   * them, and its rig posed over them at every film second.
   *
   * Each foot is planted at its stances and swung between them by the stride
   * kernel (`AutoMovieEngineMotionStride.preparePlace`), its plant under the foot's
   * rest position on the trajectory's carrier at the stance's middle, the neutral
   * point of Raibert's foot placement (Raibert, Legged Robots That Balance,
   * 1986). Where that plant takes the foot beyond the leg's reach during the
   * stance, it moves by the least that holds it in reach
   * (`IAutoMovieMotionStride.IRange`). A swinging foot rises by `sin(pi u)` over
   * its swing to its gait's lift (`IAutoMovieGaitTable.IGait.lift`, a share of
   * the withers height), or
   * to its elevation, a point on the cannon between the fetlock's and the
   * carpus's or hock's heights at rest. The body follows the trajectory, fitted to
   * the ground over its feet's rest positions
   * (`AutoMovieEngineMotionGroundFit.preparePlacement`) and sunk by the gait's bob as many
   * times a stride as the gait has beats, one for a leaded gait and two
   * otherwise, lowest at the reference foot's touchdown; the head nods about
   * `props.neck` within half its gait's nod range, timed to the footfalls as
   * the table declares. The bob, the nod and the lift take the share of the
   * speed against the gait's slowest, so the body stands still at a halt. The
   * legs cap the body's height: it sinks further, in closed form, as far as the
   * farthest foot's tip joint needs to lie within 0.97 of its leg's straight
   * reach of the leg's first joint, so no leg is laid flat and a planted foot
   * is never dragged. Each limb's chain is brought to its foot by FABRIK under
   * the rig's joint limits (`AutoMovieEngineMotionChain.prepareReach`; Aristidou and
   * Lasenby, "FABRIK: A fast, iterative solver for the Inverse Kinematics
   * problem", Graphical Models 73:243-260, 2011). On a chain of three or more
   * freely turning links, the two-link closed form then closes FABRIK's
   * remaining miss exactly, and the plan runs FABRIK only at the leg's key
   * times: each touchdown, lift-off and swing apex. Between them each link's
   * articulation follows a prepared cubic Hermite polynomial, and the two links
   * above the bent joint reach the foot in closed form, so a planted sole holds
   * its point and attitude to rounding. Other multi-link chains fit their
   * local joint tracks at contact and trajectory keys and refine against the
   * displayed sole's path. Their touchdown and lift-off keys take their rates
   * from the stance. A one-link chain turns in closed form. The sole holds its
   * heading at the plant and aligns to the terrain when `props.ground.normal`
   * supplies a normal. The sole turns between plant attitudes during the swing.
   * Where a plant has no terrain normal, it carries its rest attitude at the
   * stance's heading. A fitted track refuses if its foot cannot follow the
   * path within the film's rigid-contact tolerance. The pose is a pure function
   * of film seconds and holds its endpoints outside its plan. A tail named by
   * `props.tail` trails its parent through the engine's damped secondary motion.
   * It moves independently of planted limbs.
   *
   * An effector with `swingFold` folds its next-to-last joint to the gait's
   * `fold` at the swing's apex, reached and left on a minimum-jerk share of the
   * swing, so it adds nothing at lift-off or touchdown; the closed form still
   * lands the sole on its path.
   *
   * To draw the result, pose a model with `AutoMovieEngineEntity.draw`; to let
   * a person ride or lead the animal, give `plan` to the performance as an
   * entity and read its sites, its `stride` cycle and its footfall instants
   * through `AutoMovieEngineEntity.reader`.
   *
   * @example
   *   const horse = AutoMovieArchetypeHorse.create({}, 1);
   *   const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
   *     start: { x: 0, z: 0, heading: 0 },
   *     legs: [{ kind: "straight", length: 30 }],
   *     cruise: 3.6,
   *     acceleration: 1,
   *     deceleration: 1,
   *   });
   *   if (!trajectory.success) throw new Error(trajectory.reason);
   *   const moved = AutoMovieMotionLegged.move({
   *     table: AutoMovieArchetypeQuadruped.species(horse).table,
   *     body: {
   *       withers: horse.dimensions.withersHeight!,
   *       hip: 0.98,
   *       mass: 500,
   *     },
   *     seed: "rowan",
   *     trajectory: trajectory.plan,
   *     entity: AutoMovieArchetypeQuadrupedEntity.of(horse),
   *     neck: "neck",
   *     tail: "tail",
   *   });
   *   if (moved.success) moved.plan.pose(4); // the horse 4 s into the trajectory
   *
   * @param props The footfall plan's props, the entity, its neck and tail
   *   links, the ground and any turn lean.
   * @returns The movement with its footfalls, or the first defect: any `plan`
   *   refuses, an entity the engine does not admit (`entity`), a limb no
   *   effector carries or a foot path the fitted articulation cannot hold
   *   (`entity.effectors`), a chain link off a spherical joint
   *   or a chain with no parent (`entity.rig`), or a swing fold whose link is
   *   not the next-to-last, with a flexion axis, of a chain of four or five
   *   unlocked, freely turning spherical joints (`entity.effectors.swingFold`).
   *   Use a spherical neck joint outside the limb chains (`neck`), a separate
   *   free spherical tail branch with a body centre away from its joint
   *   (`tail`) and upward directions for every supplied terrain normal
   *   (`ground.normal`).
   */
  export function move<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IAutoMovieMotionLegged.IMove<Gait, Effector, Link, string>,
  ): IAutoMovieMotionLegged.IMoveResult<Gait, Effector, Link> {
    return moveImplementation<Gait, Effector, Link>(props);
  }

  /**
   * Prepare persistent marks from selected displayed foot plants.
   *
   * Pass the movement's original ground. Each loaded patch on yielding ground
   * must enclose the displayed sole's contact point at touchdown. That point
   * must lie on the ground within the film's rigid contact bound. The load acts
   * from touchdown until lift-off or the movement's end, whichever is earlier.
   * The impression remains after release. Bind `value.at(second)` once at an
   * earlier or shared film second and pass that ground to a subsequent
   * `move`. Its plants use the heights present at the bound second. A sole in
   * an impression keeps its rest attitude at the stance heading because the
   * imprint surface supplies no normal there.
   *
   * @param props The placed movement, original ground, material and patches.
   * @returns Prepared ground history in authored contact order, or the first refusal.
   * @see AutoMovieEngineGroundImprint.prepare
   * @evidence contracts/development/common.md#meaningful-documentation Describes the displayed contact, load window, fixed history cut for later moves and unknown normals at impressions.
   * @evidence contracts/development/implementation.md#principled-implementation Uses the placed effector and the movement's own stance interval, with the original Engine imprint kernel determining material response.
   * @evidence contracts/development/implementation.md#efficient-algorithms Binds selected stances by index, reads one pose per loaded touchdown second and delegates sampling to the prepared ground history.
   */
  export function imprint<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IImprint<Gait, Effector, Link>,
  ): ReturnType<typeof AutoMovieEngineGroundImprint.prepare> {
    return imprintImplementation<Gait, Effector, Link>(props);
  }

  /**
   * Pose a four-legged entity through keyed stands and sits.
   *
   * Standing and sitting keep all four paw targets unless `planted` changes
   * them. A sit lowers the declared pelvis contact while keeping the
   * forelegs' roots in place on level ground. The hind knees rise over the
   * paw contacts. The cannon immediately above the paw follows its fitted
   * world attitude to guide the hock through the descent and rise. Links can
   * take authored turns at keys and a roll that tapers at each end of a shake
   * window. The plan fits contacts at the keys and reads prepared curves and
   * the leg's closed form at film seconds. Reads outside the keys hold their
   * end poses.
   *
   * Modeled on Cheetah-Software `c71c5a1`,
   * `user/MIT_Controller/FSM_States/FSM_State_RecoveryStand.cpp`, for keyed
   * postures. Packard and Alvarez's Canid Ethogram supplies the seated support.
   *
   * @param props The entity, its feet and the postures.
   * @returns The plan or the first refusal: unordered keys, a missing or
   *   inadmissible support, an unreachable plant, unavailable terrain under
   *   the seated pelvis, or a posture other than `stand` or `sit`.
   */
  export function pose<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IAutoMovieMotionLegged.IPose<Gait, Effector, Link>,
  ): IAutoMovieMotionLegged.IPoseResult<Link> {
    return poseImplementation<Gait, Effector, Link>(props);
  }
}
