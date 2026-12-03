import {
  AutoMovieEngineEntity,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionGroundFit,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineMotionStride,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieGaitTable,
  IAutoMovieLinkBody,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionPose,
  IAutoMovieMotionStride,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { leggedArticulation } from "./leggedArticulation";
import { leggedRange } from "./leggedRange";
import { leggedSwingFold } from "./leggedSwingFold";
import { leggedTable } from "./leggedTable";
import { prepareLeggedFittedArticulation } from "./prepareLeggedFittedArticulation";
import { prepareLeggedGround } from "./prepareLeggedGround";

/*
 * The entity's pose along a footfall plan: the feet planted and swung by the
 * stride kernel (`AutoMovieEngineMotionStride.preparePlace`) over the plan's
 * stances, the body fitted to the ground over its feet
 * (`AutoMovieEngineMotionGroundFit.preparePlacement`) and sunk by the gait's bob,
 * the head nodded about its neck, each limb's chain brought to its foot, the sole
 * held at its planted heading and aligned to a supplied surface normal. A free
 * chain of three links or more is reached by FABRIK under the rig's joint
 * limits (`AutoMovieEngineMotionChain.prepareReach`) only at its key times, every
 * touchdown and lift-off and the eighths of each swing, and is closed onto its
 * foot in closed form between them (`leggedArticulation`). Other multi-link
 * chains fit their joint tracks at contact, trajectory and refinement keys.
 *
 * The trunk sinks `going * bob * withers / 2 * (1 - cos(2 pi beats phase))`
 * below its trajectory height, as many times a stride as the gait has beats (one
 * for a leaded gait, two otherwise), lowest at the reference foot's touchdown
 * and halfway through the stride. The head pitches within half the gait's nod
 * range: nose-up at the reference foot's lift-off (`support`), at its
 * touchdown (`bob`), or nose-down at the leading fore's touchdown (`lead`). A
 * swinging foot rises over its swing by `sin(pi u)` to the gait's lift, a
 * share of the withers height, or to its elevation, a point on the cannon
 * between the fetlock's and the carpus's or hock's heights at rest. `going`
 * scales the bob, the nod and the lift by the speed against the gait's
 * slowest, so a stand is still.
 */
export namespace leggedPose {
  export interface IProps<
    Gait extends string,
    Effector extends string,
    Link extends string,
  > {
    reading: leggedTable.IReading<Gait, Effector>;
    footfalls: IAutoMovieMotionLegged.IPlan<Gait, Effector>;
    trajectory: IAutoMovieMotionTrajectory.IPlan;
    entity: IAutoMovieEntity<Link>;
    neck: Link | undefined;
    ground: IAutoMovieMotionGround | undefined;
    withers: number;
    lean: boolean;
    tail: Link | undefined;
  }

  /*
   * The FABRIK budget of a limb's reach: a leg of four or five links holding
   * its sole's attitude converges more slowly than an aim, so it takes eight
   * times the aim's passes, to the reach's own tolerance.
   */
  export const SOLVER: IAutoMovieMotionChainFabrik = {
    type: "fabrik",
    iterations: 8 * AutoMovieEngineMotionChain.AIM_ITERATIONS,
    tolerance: AutoMovieEngineMotionChain.REACH_TOLERANCE,
  };

  /*
   * The share of a leg's straight reach a foot's joint may lie from the leg's
   * first joint. A leg laid flat has no bend for FABRIK to converge on, so its
   * reach misses and drops the sole's attitude; the body sinks instead. Ozz
   * Animation's two-bone sample softens its chains from the same 0.97
   * (ozz-animation 744eb9d, `IKTwoBoneJob::soften`,
   * samples/two_bone_ik/sample_two_bone_ik.cc).
   */
  export const SOFTEN: number = 0.97;

  /*
   * The sine below which the pair before a tip reads as straight along its
   * target, so its middle joint names no bend plane; a thousand times the
   * two-bone closed form's own refusal.
   */
  const STRAIGHT: number = 1e-6;

  export function plan<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IProps<Gait, Effector, Link>,
  ): IAutoMovieMotionEntityPlan<Link> | IAutoMovieMotionLeggedFailure {
    const { reading, footfalls, trajectory, entity, neck, ground } = props;
    let prepared: IAutoMovieEntity.IPrepared<Link, string>;
    try {
      prepared = AutoMovieEngineEntity.prepare(entity);
    } catch (error) {
      return refuse(
        "entity",
        entity.id,
        error instanceof Error ? error.message : String(error),
        "give an entity the engine admits",
      );
    }
    function boneOf(
      link: Link,
    ): IAutoMovieArticulatedRig.IBone<Link> | undefined {
      return entity.rig.bones.find(
        (bone: IAutoMovieArticulatedRig.IBone<Link>): boolean =>
          bone.bone === link,
      );
    }
    if (neck !== undefined && boneOf(neck)?.joint.type !== "spherical")
      return refuse(
        "neck",
        neck,
        "the rig has no such spherical joint",
        "name a spherical neck link of the rig",
      );
    const rest: IAutoMovieEntity.IPosed<Link, string> = prepared.pose({
      root: IDENTITY,
      links: {},
      travels: {},
    });
    const from: number = trajectory.knots[0]!;
    const ending: number = trajectory.knots[trajectory.knots.length - 1]!;
    const moving: boolean = trajectory.at(ending).speed > 0;
    // The plan runs until the last foot in the air lands after a trajectory that
    // stops; a trajectory that ends moving ends the plan with it, its feet in the
    // air swinging toward the landings past it (`leggedStances`).
    let last: number = ending;
    for (const stance of footfalls.stances) {
      if (!moving && Number.isFinite(stance.start))
        last = Math.max(last, stance.start);
    }

    // The feet's carrier: the trajectory, run on past the end of a trajectory that
    // ends moving at its end velocity along its end heading, where a foot in
    // the air at the end is planted (Cheetah-Software c71c5a1,
    // ConvexMPCLocomotion.cpp, MIT, places a foothold by the body's velocity
    // over the remaining swing).
    const closing: IAutoMovieMotionTrajectory.IState = trajectory.at(ending);
    function carrier(t: number): IAutoMovieTransform {
      if (!(moving && t > ending)) return trajectory.at(t).placement;
      const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        closing.placement.rotation,
        {
          x: 0,
          y: 0,
          z: (closing.reverse ? -1 : 1) * closing.speed * (t - ending),
        },
      );
      return {
        ...closing.placement,
        translation: AutoMovieEngineVector3.add(
          closing.placement.translation,
          ahead,
        ),
      };
    }

    const limbs: ILimb<Link>[] = [];
    for (const limb of reading.table.limbs) {
      const effector: IAutoMovieEffector<Link> | undefined =
        entity.effectors.find(
          (candidate: IAutoMovieEffector<Link>): boolean =>
            candidate.id === limb.effector,
        );
      if (effector === undefined)
        return refuse(
          "entity.effectors",
          limb.effector,
          "the entity has no effector for this limb of the table",
          "give the entity an effector of each limb's id",
        );
      const chain: IAutoMovieMotionChain.ILink[] = [];
      for (const link of effector.chain) {
        const bone: IAutoMovieArticulatedRig.IBone<Link> = boneOf(link)!;
        if (bone.joint.type !== "spherical")
          return refuse(
            "entity.rig",
            link,
            `the ${limb.effector} chain's ${link} turns on a ${bone.joint.type} joint`,
            "give each link of a limb's chain a spherical joint",
          );
        chain.push({
          link,
          rest: {
            position: bone.rest.translation,
            rotation: bone.rest.rotation,
          },
          axes: bone.joint.axes,
          limit: bone.joint.limit,
        });
      }
      const parent: Link | null = boneOf(effector.chain[0]!)?.parent ?? null;
      if (parent === null)
        return refuse(
          "entity.rig",
          effector.chain[0],
          `the ${limb.effector} chain has no parent link to hang from`,
          "hang each limb's chain from a link of the body",
        );
      const sole: IAutoMovieVector3 = rest.effectors[effector.id]!.position;
      const own: IAutoMovieMotionLegged.IStance<Effector>[] =
        footfalls.stances.filter(
          (stance: IAutoMovieMotionLegged.IStance<Effector>): boolean =>
            stance.effector === limb.effector,
        );
      const n: number = effector.chain.length;
      // The leg's straight reach from its first joint to its tip's joint:
      // the offsets of every link after the first.
      const length: number = chain
        .slice(1)
        .reduce(
          (sum: number, link: IAutoMovieMotionChain.ILink): number =>
            sum + AutoMovieEngineVector3.length(link.rest.position),
          0,
        );
      const range: IAutoMovieMotionStride.IRange | undefined = leggedRange(
        {
          joint: rest.links[effector.chain[0]!].position,
          tip: rest.links[effector.chain[n - 1]!].position,
          sole,
          reach: SOFTEN * length,
        },
      );
      const placed:
        | IAutoMovieMotionStride.ISuccess
        | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.preparePlace({
        carrier,
        mount: { x: sole.x, y: 0, z: sole.z },
        stances: own.map(
          (
            stance: IAutoMovieMotionLegged.IStance<Effector>,
          ): IAutoMovieMotionStride.IWindow => ({
            start: stance.start,
            end: stance.end,
          }),
        ),
        lift: 0,
        ...(ground === undefined ? {} : { ground }),
        ...(range === undefined ? {} : { range }),
        start: from,
        end: last,
      });
      if (!placed.success)
        return refuse(
          "trajectory",
          limb.effector,
          placed.reason,
          "plan a trajectory the feet can be planted along",
        );
      let orientation: ILimb<Link>["orientation"];
      try {
        orientation = prepareLeggedGround(
          ground,
          placed.value.stances,
          rest.links[effector.link].rotation,
          effector.contact.rotation,
        );
      } catch (error) {
        return refuse(
          "ground.normal",
          limb.effector,
          error instanceof Error ? error.message : String(error),
          "give finite upward normals at the hoof's plants",
        );
      }
      let fold: leggedSwingFold.IBound | null = null;
      if (effector.swingFold !== undefined) {
        fold = leggedSwingFold.bind(chain, effector.swingFold);
        if (
          fold === null ||
          effector.chain.some((link: Link): boolean => {
            const joint = boneOf(link)!.joint;
            return (
              joint.type === "spherical" && (joint.locked?.length ?? 0) > 0
            );
          })
        )
          return refuse(
            "entity.effectors.swingFold",
            effector.id,
            "the fold needs the next-to-last link, with a flexion axis, of a chain of four or five unlocked, freely turning spherical joints",
            "name a fold on such a chain, or leave it to the sole's path",
          );
      }
      const exact: boolean =
        chain.length >= 3 &&
        chain.every(
          (link: IAutoMovieMotionChain.ILink): boolean =>
            link.limit.type === "free",
        );
      limbs.push({
        length,
        reach: SOFTEN * length,
        exact,
        side: exact ? leggedArticulation.side(chain) : null,
        effector,
        pair: limb.pair,
        chain,
        advances: chain.map(
          (link: IAutoMovieMotionChain.ILink): ReturnType<typeof prepareAdvance> =>
            prepareAdvance(link.rest),
        ),
        parent,
        point: effector.contact.position,
        reacher: AutoMovieEngineMotionChain.prepareReach({
          chain,
          point: effector.contact.position,
          solver: SOLVER,
        }),
        orientation,
        fold,
        sole: { x: sole.x, y: sole.y, z: sole.z },
        stride: placed.value,
        strides: own.map(
          (stance: IAutoMovieMotionLegged.IStance<Effector>): number =>
            Math.max(0, stance.stride),
        ),
        // The fetlock's and the carpus's or hock's heights at rest: the
        // origins of the tip link and the one before it.
        fetlock: rest.links[effector.chain[n - 1]!].position.y,
        carpus:
          n >= 2
            ? rest.links[effector.chain[n - 2]!].position.y
            : rest.links[effector.chain[n - 1]!].position.y,
      });
    }
    // The links the limbs' chains drive; a link two chains share is listed
    // twice, which no membership read below tells from once.
    const limbLinks: readonly Link[] = limbs.flatMap(
      (limb: ILimb<Link>): readonly Link[] => limb.effector.chain,
    );
    if (neck !== undefined && limbLinks.includes(neck))
      return refuse(
        "neck",
        neck,
        "the neck joint is already driven by a planted limb",
        "name a spherical link outside the limb chains",
      );
    function sharesAncestor(
      link: Link,
      candidates: readonly Link[],
    ): boolean {
      for (
        let ancestor: Link | null = link;
        ancestor !== null;
        ancestor = boneOf(ancestor)!.parent
      )
        if (candidates.includes(ancestor)) return true;
      return false;
    }

    // The tail: one segment from its joint to its far end, twice its centre of
    // mass out for a uniform rod, swinging at that rod's pendulum frequency
    // `sqrt(3 g / 2 L)`.
    let tailed: ITail<Link> | null = null;
    if (props.tail !== undefined) {
      const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined = boneOf(
        props.tail,
      );
      if (
        bone?.joint.type !== "spherical" ||
        bone.parent === null ||
        bone.joint.limit.type !== "free" ||
        (bone.joint.locked?.length ?? 0) > 0
      )
        return refuse(
          "tail",
          props.tail,
          "the rig has no such freely turning spherical link hanging from another",
          "name an unlocked spherical link with a free limit that hangs from the body",
        );
      const selected: readonly Link[] = [props.tail];
      if (
        props.tail === neck ||
        sharesAncestor(props.tail, limbLinks) ||
        limbs.some((limb: ILimb<Link>): boolean =>
          sharesAncestor(limb.parent, selected),
        )
      )
        return refuse(
          "tail",
          props.tail,
          "the tail also moves a planted limb, hangs from one, or is the neck",
          "name a separate spherical tail branch",
        );
      const centre: IAutoMovieVector3 | null =
        entity.bodies.find(
          (body: IAutoMovieLinkBody<Link>): boolean => body.link === props.tail,
        )?.body.centerOfMass ?? null;
      const end: IAutoMovieVector3 | null =
        centre === null ? null : AutoMovieEngineVector3.scale(centre, 2);
      const length: number =
        end === null ? 0 : AutoMovieEngineVector3.length(end);
      if (end === null || !(length > 0))
        return refuse(
          "tail",
          props.tail,
          "the tail link has no body centre away from its joint to measure its length by",
          "give the tail link a body whose centre of mass lies along it",
        );
      tailed = {
        link: props.tail,
        parent: bone.parent,
        root: bone.rest.translation,
        tip: AutoMovieEngineVector3.add(
          bone.rest.translation,
          AutoMovieEngineQuaternion.rotateVector(bone.rest.rotation, end),
        ),
        frequency:
          Math.sqrt((3 * AutoMovieEngineGravity.STANDARD) / (2 * length)) /
          (2 * Math.PI),
      };
    }
    const tail: ITail<Link> | null = tailed;
    const contacts: IAutoMovieVector3[] = limbs.map(
      (limb: ILimb<Link>): IAutoMovieVector3 => limb.sole,
    );
    // The nod's axis, the model's lateral axis in the neck link's own frame.
    const nodAxis: IAutoMovieVector3 | null =
      neck === undefined
        ? null
        : AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(rest.links[neck].rotation),
            { x: 1, y: 0, z: 0 },
          );
    const nodded: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareAxisAngle
    > | null =
      nodAxis === null
        ? null
        : AutoMovieEngineQuaternion.prepareAxisAngle(nodAxis);
    // Into a turn the body rolls about its long axis on the ground toward the
    // inside, by the steady-turn balance of its speed and curvature.
    const leaned: {
      angle: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareLean>;
      roll: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle>;
    } | null = props.lean
      ? {
          angle: AutoMovieEngineMotionVehicle.prepareLean(undefined),
          roll: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 }),
        }
      : null;
    // The body fitted to the ground over its feet.
    const fitted: ReturnType<
      typeof AutoMovieEngineMotionGroundFit.preparePlacement
    > | null =
      ground === undefined
        ? null
        : AutoMovieEngineMotionGroundFit.preparePlacement({ contacts, ground });
    const { share: jerk }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const base: IAutoMovieQuaternion[][] = limbs.map(
      (limb: ILimb<Link>): IAutoMovieQuaternion[] =>
        limb.chain.map(
          (): IAutoMovieQuaternion => AutoMovieEngineQuaternion.identity(),
        ),
    );
    // Include explicitly cued gaits that lie outside the table's speed order.
    // Each stride's gait, the strides of one gait sharing it.
    const gaits: IGait[] = [];
    for (const [place, stride] of footfalls.strides.entries()) {
      const first: number = footfalls.strides.findIndex(
        (other: IAutoMovieMotionLegged.IStride<Gait, Effector>): boolean =>
          other.gait === stride.gait,
      );
      if (first < place) {
        gaits[place] = gaits[first]!;
        continue;
      }
      const gait: IAutoMovieGaitTable.IGait<Effector, string> = leggedTable.gait(
        reading,
        stride.gait,
      );
      const beats: number = leggedTable.leaded(reading, stride.gait) ? 1 : 2;
      gaits[place] = {
        minimum: leggedTable.range(reading, stride.gait).minimum ?? 0,
        bob: gait.bob,
        bobRate: 2 * Math.PI * beats,
        nodHalf: gait.nod.range / 2,
        nodTiming: gait.nod.timing,
        rises: limbs.map((limb: ILimb<Link>): number => rise(limb, gait)),
        fold: gait.fold,
      };
    }
    const fore: Record<IAutoMovieMotionLegged.Lead, number> | null =
      reading.quadruped
        ? {
            left: reading.table.limbs.findIndex(
              (limb: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
                limb.pair === "fore" && limb.side === "left",
            ),
            right: reading.table.limbs.findIndex(
              (limb: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
                limb.pair === "fore" && limb.side === "right",
            ),
          }
        : null;

    // Each stride's head pitch by the phase of its clock, read against that
    // stride's published footfalls.
    const nods: ((phase: number) => number)[] | null =
      nodded === null
        ? null
        : footfalls.strides.map(
            (
              stride: IAutoMovieMotionLegged.IStride<Gait, Effector>,
              place: number,
            ): ((phase: number) => number) => {
              const gait: IGait = gaits[place]!;
              let reference: number = 0;
              if (gait.nodTiming === "support")
                reference = stride.footfalls[0]!.duty;
              else if (gait.nodTiming !== "bob")
                reference =
                  stride.footfalls[fore?.[stride.lead] ?? 0]!.touchdown;
              return AutoMovieEngineMotionStride.prepareHeadPitch(
                gait.nodTiming,
                gait.nodHalf,
                reference,
              );
            },
          );

    // The index of the stride in progress at a time: the last that has
    // started, the first before any has.
    const strideBy: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        footfalls.strides.length,
        (index: number): number => footfalls.strides[index]!.start,
      );
    function during(t: number): number {
      return Math.max(0, strideBy(t) - 1);
    }
    // The share of a gait's motion the speed calls for: 1 at its slowest.
    function going(minimum: number, speed: number): number {
      return minimum > 0 ? Math.min(1, speed / minimum) : 1;
    }
    // A swing's apex above the line between its plants, metres.
    function rise(
      limb: ILimb<Link>,
      gait: IAutoMovieGaitTable.IGait<Effector, string>,
    ): number {
      const elevation: number | undefined = gait.elevation?.[limb.pair];
      return elevation === undefined
        ? gait.lift[limb.pair] * props.withers
        : limb.fetlock + elevation * (limb.carpus - limb.fetlock) - limb.sole.y;
    }

    // A swing keeps the gait of the stance the foot left.
    function swingOf(limb: ILimb<Link>, stance: number): IGait {
      const left: number = limb.stride.stances[stance]?.index ?? 0;
      const index: number = Math.min(
        limb.strides[left] ?? 0,
        footfalls.strides.length - 1,
      );
      return gaits[index]!;
    }

    // The links a carriage is read at: each limb's first joint (the height
    // cap) and the link it hangs from (its reach), and the tail's parent (its
    // anchor) and its own link (its carriage). Only these and their
    // ancestors are posed (`IAutoMovieEntity.IPrepared.links`), each to the
    // frame the whole pose gives it, as ozz's local-to-model job converts
    // only the joints asked for.
    const carriedLinks: readonly Link[] = [...new Set<Link>([
      ...limbs.flatMap((limb: ILimb<Link>): Link[] => [
        limb.chain[0]!.link as Link,
        limb.parent,
      ]),
      ...(tail === null ? [] : [tail.parent, tail.link]),
    ])];
    const carriedAt:
      | ((
          pose: IAutoMovieMotionPose<Link>,
        ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>)
      | undefined = prepared.links?.(carriedLinks);
    function carriedFrames(
      pose: IAutoMovieMotionPose<Link>,
    ): Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> {
      return carriedAt === undefined ? prepared.pose(pose).links : carriedAt(pose);
    }

    // The body at a second without its limbs and tail posed: its root, its
    // neck's nod and the feet's goals, the height capped by the legs.
    function carried(t: number): ICarried<Link> {
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
      const index: number = during(t);
      const gait: IGait = gaits[index]!;
      const share: number = going(gait.minimum, state.speed);
      const phase: number = leggedTable.wrap(footfalls.cycle.turns(t));
      const sink: number =
        ((share * gait.bob * props.withers) / 2) *
        (1 - Math.cos(gait.bobRate * phase));

      let placement: IAutoMovieTransform = state.placement;
      if (fitted !== null) {
        const fit: ReturnType<typeof fitted> = fitted(placement);
        if (fit.success) placement = fit.value.placement;
      }
      if (leaned !== null)
        placement = {
          ...placement,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              placement.rotation,
              leaned.roll(
                -leaned.angle({
                  speed: state.speed,
                  curvature: state.curvature,
                }),
              ),
            ),
          ),
        };
      const root: IAutoMovieRigidTransform = {
        position: {
          x: placement.translation.x,
          y: placement.translation.y - sink,
          z: placement.translation.z,
        },
        rotation: placement.rotation,
      };
      const links: Partial<Record<Link, IAutoMovieQuaternion>> = {};
      if (neck !== undefined && nodded !== null && nods !== null)
        links[neck] = nodded(share * nods[index]!(phase));
      // Each foot's target and its sole's attitude.
      const goals: IGoal[] = limbs.map(
        (limb: ILimb<Link>, k: number): IGoal => {
          const foot: IAutoMovieMotionStride.IFoot = limb.stride.sample(t);
          let target: IAutoMovieVector3 = foot.position;
          if (!foot.planted) {
            const swing: IGait = swingOf(limb, foot.stance);
            target = {
              x: target.x,
              y:
                target.y +
                going(swing.minimum, state.speed) *
                  swing.rises[k]! *
                  Math.sin(Math.PI * foot.swing),
              z: target.z,
            };
          }
          const rotation: IAutoMovieQuaternion = limb.orientation(foot);
          return {
            foot,
            target,
            rotation,
            // The tip's joint, where the sole held at its attitude puts it.
            tip: AutoMovieEngineVector3.subtract(
              target,
              AutoMovieEngineQuaternion.rotateVector(rotation, limb.point),
            ),
          };
        },
      );
      let body: ICarriedBody<Link> = {
        links: carriedFrames({ root, links: { ...links }, travels: {} }),
      };
      // The legs cap the body's height: it sinks as far as the farthest tip
      // needs to lie within its leg's soft reach of the leg's first joint, so
      // no leg is laid flat and every reach keeps its sole's attitude.
      let drop: number = 0;
      limbs.forEach((limb: ILimb<Link>, k: number): void => {
        const joint: IAutoMovieVector3 =
          body.links[limb.chain[0]!.link as Link]!.position;
        const tip: IAutoMovieVector3 = goals[k]!.tip;
        const across: number = Math.hypot(joint.x - tip.x, joint.z - tip.z);
        const above: number = joint.y - tip.y;
        const needed: number =
          across >= limb.reach
            ? above
            : above - Math.sqrt(limb.reach * limb.reach - across * across);
        if (needed > drop) drop = needed;
      });
      if (drop > 0) {
        root.position = { ...root.position, y: root.position.y - drop };
        body = {
          links: carriedFrames({ root, links: { ...links }, travels: {} }),
        };
      }
      return { root, links, body, goals, speed: state.speed };
    }

    function reach(
      context: ICarried<Link>,
      k: number,
    ): readonly IAutoMovieQuaternion[] {
      const limb: ILimb<Link> = limbs[k]!;
      const goal: IGoal = context.goals[k]!;
      const parent: IAutoMovieRigidTransform = context.body.links[limb.parent]!;
      const reached: IAutoMovieMotionChain.IReachResult = limb.reacher({
        base: base[k]!,
        parent,
        target: goal.target,
        rotation: goal.rotation,
      });
      return finish(limb, parent, reached, goal);
    }

    // Each contact key inherits the chord on its stance side.
    function stanceRates(
      stances: readonly IAutoMovieMotionStride.IStance[],
    ): ReadonlyMap<number, IArticulationKey["rate"]> {
      const rates: Map<number, IArticulationKey["rate"]> = new Map();
      for (const stance of stances) {
        rates.set(stance.end, "before");
        rates.set(stance.start, "after");
      }
      return rates;
    }

    // FABRIK stops within its tolerance of the foot. On a free chain of three
    // links or more, close that miss by the two-link closed form (Ozz
    // Animation's IKTwoBoneJob), bent toward the joint FABRIK placed between
    // the two links, then turn the tip back onto the sole's attitude. The pair
    // is the hip and stifle or the shoulder and elbow, carrying FABRIK's hock
    // or carpus rigidly, else the two links before the tip. A pair with no bend
    // plane, or a target beyond its span, leaves FABRIK's posture.
    function finish(
      limb: ILimb<Link>,
      parent: IAutoMovieRigidTransform,
      reached: IAutoMovieMotionChain.IReachResult,
      goal: IGoal,
    ): readonly IAutoMovieQuaternion[] {
      if (!limb.exact) return reached.rotations;
      const chain: readonly IAutoMovieMotionChain.ILink[] = limb.chain;
      const turned: readonly IAutoMovieQuaternion[] = reached.rotations;
      const n: number = chain.length;
      // Each link's world frame up to the one before the tip.
      const frames: IAutoMovieRigidTransform[] = [];
      let frame: IAutoMovieRigidTransform = parent;
      for (let j: number = 0; j < n - 1; ++j) {
        frame = limb.advances[j]!(frame, turned[j]!);
        frames.push(frame);
      }
      for (const i of n >= 4 ? [n - 4, n - 3] : [n - 3]) {
        const root: IAutoMovieVector3 = frames[i]!.position;
        const middle: IAutoMovieVector3 = frames[i + 1]!.position;
        const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          goal.tip,
          root,
        );
        const side: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          middle,
          root,
        );
        const squared: number = AutoMovieEngineVector3.dot(line, line);
        if (
          !(squared > 0) ||
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              side,
              AutoMovieEngineVector3.scale(
                line,
                AutoMovieEngineVector3.dot(side, line) / squared,
              ),
            ),
          ) <=
            STRAIGHT * AutoMovieEngineVector3.length(side)
        )
          continue;
        // The tip's joint in the second link's frame, carried by the links
        // after it as FABRIK turned them.
        let point: IAutoMovieVector3 = chain[n - 1]!.rest.position;
        for (let j: number = n - 2; j > i + 1; --j)
          point = AutoMovieEngineVector3.add(
            chain[j]!.rest.position,
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                chain[j]!.rest.rotation,
                turned[j]!,
              ),
              point,
            ),
          );
        const base: IAutoMovieRigidTransform =
          i === 0 ? parent : frames[i - 1]!;
        // The pair's point is the tip's joint as FABRIK turned the links after
        // it, a value of this read.
        const pair: IAutoMovieMotionChain.IReachResult =
          AutoMovieEngineMotionChain.prepareReach({
            chain: [chain[i]!, chain[i + 1]!],
            point,
            solver: { type: "twoBone" },
          })({
            base: [turned[i]!, turned[i + 1]!],
            parent: base,
            target: goal.tip,
            pole: middle,
          });
        // Out of the pair's span the closed form leaves the posture as it was.
        const distance: number = Math.sqrt(squared);
        if (
          pair.span === undefined ||
          !(distance <= pair.span.far && distance >= pair.span.near)
        )
          continue;
        const rotations: IAutoMovieQuaternion[] = [...turned];
        rotations[i] = pair.rotations[0]!;
        rotations[i + 1] = pair.rotations[1]!;
        let bent: IAutoMovieRigidTransform = base;
        for (let j: number = i; j < n - 1; ++j)
          bent = limb.advances[j]!(bent, rotations[j]!);
        rotations[n - 1] = AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineQuaternion.multiply(
                bent.rotation,
                chain[n - 1]!.rest.rotation,
              ),
            ),
            goal.rotation,
          ),
        );
        return rotations;
      }
      return turned;
    }

    // Each leg's articulation by key time, after towr's phase nodes: the reach
    // solves the leg only at its touchdowns, lift-offs and swing quarters, and a
    // sample reads the prepared polynomials between them and closes the foot
    // in closed form (`leggedArticulation`). Shared times carry the body once;
    // on supplied ground each key time fits the body there, as a sample at
    // that second does. Other multi-link chains are fitted separately below.
    function prepareArticulations(): (leggedArticulation.Guide | null)[] {
      const plans: (IArticulationPlan | null)[] = limbs.map(
        (limb: ILimb<Link>): IArticulationPlan | null => {
          if (limb.side === null) return null;
          const stances: readonly IAutoMovieMotionStride.IStance[] =
            limb.stride.stances;
          // Each swing's interior keys, at its eighths, with the share of the
          // gait's fold each carries: a minimum-jerk rise to the apex and back.
          const swings: ISwingKeys[] = [];
          for (const [index, stance] of stances.entries()) {
            const land: number = stances[index + 1]?.start ?? Infinity;
            if (
              !Number.isFinite(stance.end) ||
              !Number.isFinite(land) ||
              !(land > stance.end) ||
              !(stance.end < last && land > from)
            )
              continue;
            const duration: number = land - stance.end;
            const instants: number[] = SWING_KEYS.map(
              (ratio: number): number => stance.end + duration * ratio,
            ).filter((time: number): boolean => time > from && time < last);
            // Each truncated end is itself a swing key, at its true phase.
            if (from > stance.end) instants.unshift(from);
            if (last < land && last !== from) instants.push(last);
            swings.push({
              stance: index,
              peak: Math.max(from, Math.min(last, stance.end + duration / 2)),
              keys: instants.map((time: number): ISwingKey => {
                const u: number = (time - stance.end) / duration;
                return { time, ratio: jerk(2 * Math.min(u, 1 - u)) };
              }),
            });
          }
          const rates: ReadonlyMap<number, IArticulationKey["rate"]> =
            stanceRates(stances);
          const times: Set<number> = new Set([from, last]);
          for (const swing of swings)
            for (const key of swing.keys) times.add(key.time);
          for (const time of rates.keys())
            if (time >= from && time <= last) times.add(time);
          const keys: IArticulationKey[] = [...times]
            .sort((a: number, b: number): number => a - b)
            .map(
              (time: number): IArticulationKey => ({
                time,
                rate: rates.get(time) ?? "both",
              }),
            );
          return { keys, swings };
        },
      );
      return plans.map(
        (plan: IArticulationPlan | null, k: number): leggedArticulation.Guide | null => {
          if (plan === null) return null;
          const limb: ILimb<Link> = limbs[k]!;
          const side: IAutoMovieVector3 = limb.side!;
          const { keys, swings }: IArticulationPlan = plan;
          const solved: (readonly IAutoMovieQuaternion[])[] = keys.map(
            ({ time }: IArticulationKey): readonly IAutoMovieQuaternion[] =>
              reach(carriedKey(time), k),
          );
          // The fold shapes each swing key, so a stance's keys and rates never
          // see it.
          const fold: leggedSwingFold.IBound | null = limb.fold;
          if (fold !== null) {
            const folded: ReturnType<typeof leggedSwingFold.prepareFolded> =
              leggedSwingFold.prepareFolded(fold, limb.chain);
            const keyAt: (t: number) => number =
              AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
                keys.length,
                (index: number): number => keys[index]!.time,
              );
            swings.forEach(
              (swing: ISwingKeys): void => {
                const gait: IGait = swingOf(limb, swing.stance);
                const peak: number =
                  going(gait.minimum, carriedKey(swing.peak).speed) *
                  gait.fold[limb.pair];
                if (peak === 0) return;
                for (const key of swing.keys) {
                  const at: number = keyAt(key.time);
                  if (keys[at]!.rate !== "both") continue;
                  const context: ICarried<Link> = carriedKey(key.time);
                  const goal: IGoal = context.goals[k]!;
                  solved[at] = folded(
                    context.body.links[limb.parent]!,
                    solved[at]!,
                    goal.tip,
                    goal.rotation,
                    peak * key.ratio,
                    side,
                  );
                }
              },
            );
          }
          return leggedArticulation.prepare(
            keys.map(
              (key: IArticulationKey, at: number): leggedArticulation.IKey => ({
                time: key.time,
                rotations: solved[at]!,
                rate: key.rate,
              }),
            ),
          );
        },
      );
    }
    // A key or a preparation witness shared by different limbs carries the
    // body once. The pose reader does not keep this table.
    const rows: Map<number, ICarried<Link>> = new Map();
    function carriedKey(t: number): ICarried<Link> {
      let row: ICarried<Link> | undefined = rows.get(t);
      if (row === undefined) {
        row = carried(t);
        rows.set(t, row);
      }
      return row;
    }
    const articulations: (leggedArticulation.Guide | null)[] =
      prepareArticulations();

    if (limbs.some((limb) => limb.side === null && limb.chain.length > 1)) {
      const times: number[] = [...new Set([
        from,
        last,
        ...trajectory.knots,
        ...footfalls.strides.map((stride) => stride.start),
        ...limbs.flatMap((limb) =>
          limb.stride.stances.flatMap(({ start, end }, index, stances) => {
            const land: number = stances[index + 1]?.start ?? Infinity;
            return end < land && Number.isFinite(land)
              ? [start, end, Math.max(from, Math.min(last, end + (land - end) / 2))]
              : [start, end];
          }),
        ),
      ])].filter((time) => time >= from && time <= last).sort((a, b) => a - b);
      for (const [k, limb] of limbs.entries()) {
        if (limb.side !== null || limb.chain.length === 1) continue;
        const tipLink: Link = limb.effector.link;
        const display = prepared.links?.([tipLink]) ??
          ((pose: IAutoMovieMotionPose<Link>) => prepared.pose(pose).links);
        const fitted = prepareLeggedFittedArticulation({
          times,
          rates: stanceRates(limb.stride.stances),
          fit: (t): readonly IAutoMovieQuaternion[] => reach(carriedKey(t), k),
          goal: (t): IGoal => carriedKey(t).goals[k]!,
          sample: (t, rotations): IAutoMovieRigidTransform => {
            const { root, links }: ICarried<Link> = carriedKey(t);
            const driven: Partial<Record<Link, IAutoMovieQuaternion>> = {
              ...links,
            };
            for (const [j, link] of limb.effector.chain.entries())
              driven[link] = rotations[j]!;
            const tip: IAutoMovieRigidTransform = display({
              root,
              links: driven,
              travels: {},
            })[tipLink]!;
            return {
              position: AutoMovieEngineVector3.add(
                tip.position,
                AutoMovieEngineQuaternion.rotateVector(tip.rotation, limb.point),
              ),
              rotation: tip.rotation,
            };
          },
        });
        if (!fitted.success)
          return refuse(
            "entity.effectors",
            limb.effector.id,
            fitted.reason,
            "Give a reachable foot path and compatible joint limits.",
          );
        articulations[k] = fitted.value;
      }
    }

    // Prepare the tail's whole response before a caller samples the plan.
    // The same carriage supplies its knot frames and the frame at a sample.
    function prepareTail(): IAutoMovieSecondaryChain.IPrepared | null {
      if (tail === null) return null;
      const chained:
        | IAutoMovieSecondaryChain.ISuccess
        | IAutoMovieSecondaryChain.IFailure =
        AutoMovieEngineMotionSecondary.prepare({
          root: tail.root,
          joints: [
            {
              tip: tail.tip,
              frequency: tail.frequency,
              damping: TAIL_DAMPING,
              gravity: 0,
              radius: 0,
            },
          ],
          anchor: (t: number): IAutoMovieTransform => {
            const frame: IAutoMovieRigidTransform =
              carried(t).body.links[tail.parent]!;
            return {
              translation: frame.position,
              rotation: frame.rotation,
              scale: { x: 1, y: 1, z: 1 },
            };
          },
          start: from,
          end: last,
        });
      return chained.success ? chained.value : null;
    }
    const secondary: IAutoMovieSecondaryChain.IPrepared | null = prepareTail();

    // A free, bent chain closes its guided articulation onto the live goal.
    const closers: (ReturnType<
      typeof leggedArticulation.prepareClose
    > | null)[] = limbs.map(
      (
        limb: ILimb<Link>,
        k: number,
      ): ReturnType<typeof leggedArticulation.prepareClose> | null =>
        articulations[k] === null || limb.side === null
          ? null
          : leggedArticulation.prepareClose(limb.chain, limb.side),
    );

    function pose(requested: number): IAutoMovieMotionPose<Link> {
      const t: number = Math.min(last, Math.max(from, requested));
      const context: ICarried<Link> = carried(t);
      const { root, links, body, goals }: ICarried<Link> = context;
      limbs.forEach((limb: ILimb<Link>, k: number): void => {
        const articulated: leggedArticulation.Guide | null =
          articulations[k]!;
        const closed: ReturnType<
          typeof leggedArticulation.prepareClose
        > | null = closers[k]!;
        const goal: IGoal = goals[k]!;
        const rotations: readonly IAutoMovieQuaternion[] =
          articulated === null
            ? reach(context, k)
            : closed === null
              ? articulated(t)
              : closed(
                  body.links[limb.parent]!,
                  articulated(t),
                  goal.tip,
                  goal.rotation,
                );
        limb.chain.forEach(
          (link: IAutoMovieMotionChain.ILink, j: number): void => {
            links[link.link as Link] = rotations[j]!;
          },
        );
      });
      if (tail !== null && secondary !== null) {
        // The segment's swing is a world turn of its rigid carriage; as the
        // tail's own joint it is that turn seen in the tail's carried frame.
        const carriage: IAutoMovieQuaternion = body.links[tail.link]!.rotation;
        links[tail.link] = AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(carriage),
            AutoMovieEngineQuaternion.multiply(
              secondary.sample(t).segments[0]!.swing,
              carriage,
            ),
          ),
        );
      }
      return { root, links, travels: {} };
    }

    return {
      entity,
      start: from,
      end: last,
      pose,
      rate: (): null => null,
      cycles: [footfalls.cycle],
      instants: [
        ...trajectory.instants.map(
          (
            instant: IAutoMovieMotionTrajectory.IPlanInstant,
          ): IAutoMovieMotionEntityPlan.IInstant => ({
            name: instant.label,
            time: instant.time,
          }),
        ),
        ...footfalls.instants,
      ].sort(
        (
          a: IAutoMovieMotionEntityPlan.IInstant,
          b: IAutoMovieMotionEntityPlan.IInstant,
        ): number => a.time - b.time,
      ),
    };
  }

  /* Prepare a link's world frame from its parent's, by its rest placement and its turn. */
  function prepareAdvance(
    rest: IAutoMovieRigidTransform,
  ): (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieRigidTransform {
    return (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(parent.rotation, rest.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(parent.rotation, rest.rotation),
          rotation,
        ),
      ),
    });
  }

  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieMotionLeggedFailure {
    return { success: false, axis, value, feasible: null, reason, fix };
  }

  /*
   * A tail's damping ratio from a hanging hair collective's measured
   * logarithmic decrement 1.47, `zeta = Lambda / sqrt(4 pi^2 + Lambda^2)`
   * (Bechthold et al., "Laboratory-scale hair dynamics", 2018).
   */
  const TAIL_DAMPING: number =
    1.47 / Math.sqrt(4 * Math.PI * Math.PI + 1.47 * 1.47);

  /* The tail, prepared once. */
  interface ITail<Link extends string> {
    link: Link;
    parent: Link;
    /* The tail's joint at rest in its parent's frame. */
    root: IAutoMovieVector3;
    /* Its far end at rest in its parent's frame. */
    tip: IAutoMovieVector3;
    /* Its pendulum frequency, hertz. */
    frequency: number;
  }

  /* Body and swing constants shared by all strides of one gait. */
  interface IGait {
    minimum: number;
    bob: number;
    bobRate: number;
    nodHalf: number;
    nodTiming: IAutoMovieGaitTable.INod["timing"];
    rises: readonly number[];
    fold: IAutoMovieGaitTable.IPair<string>;
  }

  /* A swing's interior key: its time and its ratio of the fold. */
  interface ISwingKey {
    time: number;
    ratio: number;
  }

  interface ISwingKeys {
    stance: number;
    peak: number;
    keys: ISwingKey[];
  }

  interface IArticulationPlan {
    keys: IArticulationKey[];
    swings: ISwingKeys[];
  }

  /*
   * Each swing's interior keys as ratios of its span: towr's polynomials
   * per swing phase (`ee_polynomials_per_swing_phase_`, towr/src/parameters.cc),
   * eight here. With four, the fold's fast rise and return left the guided bent
   * link's attitude out of the closing pair's span in a quarter of the swing
   * samples of a trotting horse; with eight, in about one in fifty.
   */
  const SWING_KEYS: readonly number[] = [
    0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875,
  ];

  /* The body at a second before its limbs and tail are posed. */
  interface ICarried<Link extends string> {
    root: IAutoMovieRigidTransform;
    links: Partial<Record<Link, IAutoMovieQuaternion>>;
    body: ICarriedBody<Link>;
    goals: IGoal[];
    speed: number;
  }

  /* The world frames of the links a carriage reads (`carriedLinks`). */
  interface ICarriedBody<Link extends string> {
    links: Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>;
  }

  /* A foot's goal at one second. */
  interface IGoal {
    foot: IAutoMovieMotionStride.IFoot;
    /* The sole's target, world metres. */
    target: IAutoMovieVector3;
    /* The tip link's world attitude for the sole's heading and ground. */
    rotation: IAutoMovieQuaternion;
    /* Where that puts the tip link's joint, world metres. */
    tip: IAutoMovieVector3;
  }

  /* One limb, prepared once. */
  interface ILimb<Link extends string> {
    /* The leg's straight reach from its first joint to its tip's joint, metres. */
    length: number;
    /* The share `SOFTEN` of that reach the body's height cap allows, metres. */
    reach: number;
    /*
     * Whether the chain is free and has three links or more, so its foot is
     * closed exactly: after FABRIK at a key, and by its articulation between.
     */
    exact: boolean;
    /*
     * The rest side the pair above the bent link bends to, in the frame that
     * carries it; none when the leg is fitted into a joint track.
     */
    side: IAutoMovieVector3 | null;
    effector: IAutoMovieEffector<Link>;
    pair: string;
    chain: IAutoMovieMotionChain.ILink[];
    /* Each link's world frame from its parent's, by its rest placement. */
    advances: ReturnType<typeof prepareAdvance>[];
    parent: Link;
    point: IAutoMovieVector3;
    /* The chain's FABRIK reach of the sole's point, by goal. */
    reacher: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach>;
    /* The tip link's world rotation for the sampled foot. */
    orientation: (foot: IAutoMovieMotionStride.IFoot) => IAutoMovieQuaternion;
    fold: leggedSwingFold.IBound | null;
    /* The sole's position at rest, in the model's frame. */
    sole: IAutoMovieVector3;
    stride: IAutoMovieMotionStride.IPlan;
    /* The stride of each of the limb's stances, in order. */
    strides: number[];
    fetlock: number;
    carpus: number;
  }

  const IDENTITY: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

/*
 * An articulation key's time and which chord its rate takes.
 */
interface IArticulationKey {
  time: number;
  rate: leggedArticulation.IKey["rate"];
}
