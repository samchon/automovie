import {
  AutoMovieEngineEntity,
  AutoMovieEngineGravity,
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
  IAutoMovieEntry,
  IAutoMovieGaitTable,
  IAutoMovieLinkBody,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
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
import { prepareLeggedGround } from "./prepareLeggedGround";
import { leggedRange } from "./leggedRange";
import { leggedSwingFold } from "./leggedSwingFold";
import { leggedTable } from "./leggedTable";

/*
 * The entity's pose along a footfall plan: the feet planted and swung by the
 * stride kernel (`AutoMovieEngineMotionStride.place`) over the plan's stances,
 * the body fitted to the ground over its feet
 * (`AutoMovieEngineMotionGroundFit.fit`) and sunk by the gait's bob, the head
 * nodded about its neck, and each limb's chain brought to its foot, the sole
 * held at its planted heading and aligned to a supplied surface normal. A free
 * chain of three links or more is reached by FABRIK under the rig's joint
 * limits (`AutoMovieEngineMotionChain.reach`) only at its key times, every
 * touchdown and lift-off and the eighths of each swing, and is closed onto its
 * foot in closed form between them (`leggedArticulation`); any other chain is
 * reached at every sample.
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
    const bones: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>[] = entity.rig.bones.map((bone: IAutoMovieArticulatedRig.IBone<Link>): IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>> => ({ key: bone.bone, value: bone }));
    if (neck !== undefined && bones.findLast((entry: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>): boolean => entry.key === neck)?.value?.joint.type !== "spherical")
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
    const stancesByEffector: IAutoMovieEntry<Effector, IAutoMovieMotionLegged.IStance<Effector>[]>[] = [];
    for (const stance of footfalls.stances) {
      if (!moving && Number.isFinite(stance.start))
        last = Math.max(last, stance.start);
      const stances: IAutoMovieMotionLegged.IStance<Effector>[] | undefined =
        stancesByEffector.find((entry: IAutoMovieEntry<Effector, IAutoMovieMotionLegged.IStance<Effector>[]>): boolean => entry.key === stance.effector)?.value;
      if (stances === undefined)
        {
const at: number = stancesByEffector.findIndex((entry: IAutoMovieEntry<Effector, IAutoMovieMotionLegged.IStance<Effector>[]>): boolean => entry.key === stance.effector);
const next: IAutoMovieEntry<Effector, IAutoMovieMotionLegged.IStance<Effector>[]> = { key: stance.effector, value: [stance] };
if (at < 0) stancesByEffector.push(next);
else stancesByEffector[at] = next;
}
      else stances.push(stance);
    }

    // The feet's carrier: the trajectory, run on past the end of a trajectory that
    // ends moving at its end velocity along its end heading, where a foot in
    // the air at the end is planted (Cheetah-Software c71c5a1,
    // ConvexMPCLocomotion.cpp, MIT, places a foothold by the body's velocity
    // over the remaining swing).
    const closing: IAutoMovieMotionTrajectory.IState = trajectory.at(ending);
    function carrier(seconds: number): IAutoMovieTransform {
      if (!(moving && seconds > ending)) return trajectory.at(seconds).placement;
      const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        closing.placement.rotation,
        {
          x: 0,
          y: 0,
          z: (closing.reverse ? -1 : 1) * closing.speed * (seconds - ending),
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
        const bone: IAutoMovieArticulatedRig.IBone<Link> = bones.findLast((entry: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>): boolean => entry.key === link)!.value;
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
      const parent: Link | null = bones.findLast((entry: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>): boolean => entry.key === effector.chain[0]!)?.value?.parent ?? null;
      if (parent === null)
        return refuse(
          "entity.rig",
          effector.chain[0],
          `the ${limb.effector} chain has no parent link to hang from`,
          "hang each limb's chain from a link of the body",
        );
      const sole: IAutoMovieVector3 = rest.effectors[effector.id]!.position;
      const own: IAutoMovieMotionLegged.IStance<Effector>[] =
        stancesByEffector.find((entry: IAutoMovieEntry<Effector, IAutoMovieMotionLegged.IStance<Effector>[]>): boolean => entry.key === limb.effector)?.value ?? [];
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
        | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.place({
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
        from,
        to: last,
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
            const joint = bones.findLast((entry: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>): boolean => entry.key === link)!.value.joint;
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
        parent,
        point: effector.contact.position,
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
    const limbLinks: ReadonlySet<Link> = new Set(
      limbs.flatMap(
        (limb: ILimb<Link>): readonly Link[] => limb.effector.chain,
      ),
    );
    if (neck !== undefined && limbLinks.has(neck))
      return refuse(
        "neck",
        neck,
        "the neck joint is already driven by a planted limb",
        "name a spherical link outside the limb chains",
      );
    function sharesAncestor(
      link: Link,
      candidates: ReadonlySet<Link>,
    ): boolean {
      for (
        let ancestor: Link | null = link;
        ancestor !== null;
        ancestor = bones.findLast((entry: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>): boolean => entry.key === ancestor)!.value.parent
      )
        if (candidates.has(ancestor)) return true;
      return false;
    }

    // The tail: one segment from its joint to its far end, twice its centre of
    // mass out for a uniform rod, swinging at that rod's pendulum frequency
    // `sqrt(3 g / 2 L)`.
    let tailed: ITail<Link> | null = null;
    if (props.tail !== undefined) {
      const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined = bones.findLast((entry: IAutoMovieEntry<Link, IAutoMovieArticulatedRig.IBone<Link>>): boolean => entry.key === props.tail)?.value;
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
      const selected: ReadonlySet<Link> = new Set([props.tail]);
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
    const base: IAutoMovieQuaternion[][] = limbs.map(
      (limb: ILimb<Link>): IAutoMovieQuaternion[] =>
        limb.chain.map(
          (): IAutoMovieQuaternion => AutoMovieEngineQuaternion.identity(),
        ),
    );
    // Include explicitly cued gaits that lie outside the table's speed order.
    const gaits: IAutoMovieEntry<Gait, IGait>[] = [];
    for (const stride of footfalls.strides) {
      if (gaits.some((entry: IAutoMovieEntry<Gait, IGait>): boolean => entry.key === stride.gait)) continue;
      const gait: IAutoMovieGaitTable.IGait<Effector> = leggedTable.gait(
        reading,
        stride.gait,
      );
      const beats: number = leggedTable.leaded(reading, stride.gait) ? 1 : 2;
      {
const at: number = gaits.findIndex((entry: IAutoMovieEntry<Gait, IGait>): boolean => entry.key === stride.gait);
const next: IAutoMovieEntry<Gait, IGait> = { key: stride.gait, value: {
        minimum: leggedTable.range(reading, stride.gait).minimum ?? 0,
        bob: gait.bob,
        bobRate: 2 * Math.PI * beats,
        nodHalf: gait.nod.range / 2,
        nodTiming: gait.nod.timing,
        rises: limbs.map((limb: ILimb<Link>): number => rise(limb, gait)),
        fold: gait.fold,
      } };
if (at < 0) gaits.push(next);
else gaits[at] = next;
}
    }
    const fore: Record<IAutoMovieMotionLegged.Lead, number> = {
      left: reading.table.limbs.findIndex(
        (limb: IAutoMovieGaitTable.ILimb<Effector>): boolean =>
          limb.pair === "fore" && limb.side === "left",
      ),
      right: reading.table.limbs.findIndex(
        (limb: IAutoMovieGaitTable.ILimb<Effector>): boolean =>
          limb.pair === "fore" && limb.side === "right",
      ),
    };

    function during(
      seconds: number,
    ): IAutoMovieMotionLegged.IStride<Gait, Effector> {
      const strides: readonly IAutoMovieMotionLegged.IStride<Gait, Effector>[] =
        footfalls.strides;
      let low: number = 0;
      let high: number = strides.length - 1;
      while (low < high) {
        const middle: number = (low + high + 1) >> 1;
        if (strides[middle]!.start <= seconds) low = middle;
        else high = middle - 1;
      }
      return strides[low]!;
    }
    // The share of a gait's motion the speed calls for: 1 at its slowest.
    function going(minimum: number, speed: number): number {
      return minimum > 0 ? Math.min(1, speed / minimum) : 1;
    }
    // A swing's apex above the line between its plants, metres.
    function rise(
      limb: ILimb<Link>,
      gait: IAutoMovieGaitTable.IGait<Effector>,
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
      return gaits.find((entry: IAutoMovieEntry<Gait, IGait>): boolean => entry.key === footfalls.strides[index]!.gait)!.value;
    }

    // The links a carriage is read at: each limb's first joint (the height
    // cap) and the link it hangs from (its reach), and the tail's parent (its
    // anchor) and its own link (its carriage). Only these and their
    // ancestors are posed (`IAutoMovieEntity.IPrepared.links`), each to the
    // frame the whole pose gives it, as ozz's local-to-model job converts
    // only the joints asked for.
    const carriedLinks: ReadonlySet<Link> = new Set<Link>([
      ...limbs.flatMap((limb: ILimb<Link>): Link[] => [
        limb.chain[0]!.link as Link,
        limb.parent,
      ]),
      ...(tail === null ? [] : [tail.parent, tail.link]),
    ]);
    function carriedFrames(
      pose: IAutoMovieMotionPose<Link>,
    ): Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> {
      return prepared.links === undefined
        ? prepared.pose(pose).links
        : prepared.links(pose, carriedLinks);
    }

    // The body at a second without its limbs and tail posed: its root, its
    // neck's nod and the feet's goals, the height capped by the legs.
    function carried(seconds: number): ICarried<Link> {
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(seconds);
      const stride: IAutoMovieMotionLegged.IStride<Gait, Effector> =
        during(seconds);
      const gait: IGait = gaits.find((entry: IAutoMovieEntry<Gait, IGait>): boolean => entry.key === stride.gait)!.value;
      const share: number = going(gait.minimum, state.speed);
      const phase: number = leggedTable.wrap(footfalls.cycle.turns(seconds));
      const sink: number =
        ((share * gait.bob * props.withers) / 2) *
        (1 - Math.cos(gait.bobRate * phase));

      let placement: IAutoMovieTransform = state.placement;
      if (ground !== undefined) {
        const fitted:
          | IAutoMovieMotionGroundFit.ISuccess<IAutoMovieMotionGroundFit.IFit>
          | IAutoMovieMotionGroundFit.IFailure =
          AutoMovieEngineMotionGroundFit.fit({ contacts, placement, ground });
        if (fitted.success) placement = fitted.value.placement;
      }
      // Into a turn the body rolls about its long axis on the ground toward
      // the inside, by the steady-turn balance of its speed and curvature.
      if (props.lean)
        placement = {
          ...placement,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              placement.rotation,
              AutoMovieEngineQuaternion.fromAxisAngle(
                { x: 0, y: 0, z: 1 },
                -AutoMovieEngineMotionVehicle.lean({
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
      if (neck !== undefined && nodAxis !== null)
        links[neck] = AutoMovieEngineQuaternion.fromAxisAngle(
          nodAxis,
          share * nod(gait, stride, phase, fore[stride.lead]),
        );
      // Each foot's target and its sole's attitude.
      const goals: IGoal[] = limbs.map(
        (limb: ILimb<Link>, k: number): IGoal => {
          const foot: IAutoMovieMotionStride.IFoot =
            limb.stride.sample(seconds);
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
      const reached: IAutoMovieMotionChain.IReachResult =
        AutoMovieEngineMotionChain.reach({
          chain: limb.chain,
          base: base[k]!,
          parent,
          point: limb.point,
          target: goal.target,
          rotation: goal.rotation,
          solver: SOLVER,
        });
      return finish(limb, parent, reached, goal);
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
        frame = advance(frame, chain[j]!.rest, turned[j]!);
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
        const pair: IAutoMovieMotionChain.IReachResult =
          AutoMovieEngineMotionChain.reach({
            chain: [chain[i]!, chain[i + 1]!],
            base: [turned[i]!, turned[i + 1]!],
            parent: base,
            point,
            target: goal.tip,
            pole: middle,
            solver: { type: "twoBone" },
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
          bent = advance(bent, chain[j]!.rest, rotations[j]!);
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
    // that second does. A chain that is not free, or shorter than three links,
    // keeps the reach at every sample.
    function prepareArticulations(): (leggedArticulation.Guide | null)[] {
      const anchors: Map<number, ICarried<Link>> = new Map();
      function clamp(seconds: number): number {
        return Math.min(last, Math.max(from, seconds));
      }
      function anchor(seconds: number): ICarried<Link> {
        const known: ICarried<Link> | undefined = anchors.get(seconds);
        if (known !== undefined) return known;
        const context: ICarried<Link> = carried(seconds);
        anchors.set(seconds, context);
        return context;
      }
      return limbs.map(
        (limb: ILimb<Link>, k: number): leggedArticulation.Guide | null => {
          const side: IAutoMovieVector3 | null = limb.side;
          if (side === null) return null;
          const stances: readonly IAutoMovieMotionStride.IStance[] =
            limb.stride.stances;
          // Each swing's interior keys, at its eighths, with the share of the
          // gait's fold each carries: a minimum-jerk rise to the apex and back.
          const swings: ISwingKey[][] = stances.map(
            (stance: IAutoMovieMotionStride.IStance, index: number) => {
              const land: number = stances[index + 1]?.start ?? Infinity;
              if (
                !Number.isFinite(stance.end) ||
                !Number.isFinite(land) ||
                !(land > stance.end)
              )
                return [];
              return SWING_KEYS.map(
                (progress: number): ISwingKey => ({
                  seconds: clamp(stance.end + (land - stance.end) * progress),
                  share: AutoMovieEngineMotionSampling.minimumJerkShare(
                    2 * Math.min(progress, 1 - progress),
                  ),
                }),
              );
            },
          );
          // Each key's rate side: a touchdown starts a stance, a lift-off ends
          // one, and the plan's ends and the swing keys take both chords.
          const sides: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>[] = [{ key: from, value: "both" }, { key: last, value: "both" }];
          for (const swing of swings)
            for (const key of swing) {
const at: number = sides.findIndex((entry: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>): boolean => entry.key === key.seconds);
const next: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]> = { key: key.seconds, value: "both" };
if (at < 0) sides.push(next);
else sides[at] = next;
}
          stances.forEach((stance: IAutoMovieMotionStride.IStance): void => {
            if (Number.isFinite(stance.end))
              {
const next: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]> = { key: clamp(stance.end), value: "before" };
const at: number = sides.findIndex((entry: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>): boolean => entry.key === next.key);
if (at < 0) sides.push(next);
else sides[at] = next;
}
            if (Number.isFinite(stance.start))
              {
const next: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]> = { key: clamp(stance.start), value: "after" };
const at: number = sides.findIndex((entry: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>): boolean => entry.key === next.key);
if (at < 0) sides.push(next);
else sides[at] = next;
}
          });
          const keys: number[] = [...sides.map((entry: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>): number => entry.key)].sort(
            (a: number, b: number): number => a - b,
          );
          const solved: Map<number, readonly IAutoMovieQuaternion[]> = new Map(
            keys.map(
              (seconds: number): [number, readonly IAutoMovieQuaternion[]] => [
                seconds,
                reach(anchor(seconds), k),
              ],
            ),
          );
          // The fold shapes each swing key, so a stance's keys and rates never
          // see it.
          const fold: leggedSwingFold.IBound | null = limb.fold;
          if (fold !== null)
            swings.forEach(
              (swing: readonly ISwingKey[], index: number): void => {
                if (swing.length === 0) return;
                const gait: IGait = swingOf(limb, index);
                const peak: number =
                  going(gait.minimum, anchor(swing[3]!.seconds).speed) *
                  gait.fold[limb.pair];
                if (peak === 0) return;
                for (const key of swing) {
                  if (sides.findLast((entry: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>): boolean => entry.key === key.seconds)?.value !== "both") continue;
                  const context: ICarried<Link> = anchor(key.seconds);
                  const goal: IGoal = context.goals[k]!;
                  solved.set(
                    key.seconds,
                    leggedSwingFold.folded(
                      fold,
                      limb.chain,
                      context.body.links[limb.parent]!,
                      solved.get(key.seconds)!,
                      goal.tip,
                      goal.rotation,
                      peak * key.share,
                      side,
                    ),
                  );
                }
              },
            );
          return leggedArticulation.prepare(
            keys.map(
              (seconds: number): leggedArticulation.IKey => ({
                seconds,
                rotations: solved.get(seconds)!,
                rate: sides.findLast((entry: IAutoMovieEntry<number, leggedArticulation.IKey["rate"]>): boolean => entry.key === seconds)!.value,
              }),
            ),
          );
        },
      );
    }
    const articulations: (leggedArticulation.Guide | null)[] =
      prepareArticulations();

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
          anchor: (seconds: number): IAutoMovieTransform => {
            const frame: IAutoMovieRigidTransform =
              carried(seconds).body.links[tail.parent]!;
            return {
              translation: frame.position,
              rotation: frame.rotation,
              scale: { x: 1, y: 1, z: 1 },
            };
          },
          from,
          to: last,
        });
      return chained.success ? chained.value : null;
    }
    const secondary: IAutoMovieSecondaryChain.IPrepared | null = prepareTail();

    function pose(requested: number): IAutoMovieMotionPose<Link> {
      const seconds: number = Math.min(last, Math.max(from, requested));
      const context: ICarried<Link> = carried(seconds);
      const { root, links, body, goals }: ICarried<Link> = context;
      limbs.forEach((limb: ILimb<Link>, k: number): void => {
        const articulated: leggedArticulation.Guide | null =
          articulations[k]!;
        const goal: IGoal = goals[k]!;
        const rotations: readonly IAutoMovieQuaternion[] =
          articulated === null
            ? reach(context, k)
            : leggedArticulation.close(
                limb.chain,
                body.links[limb.parent]!,
                articulated(seconds),
                goal.tip,
                goal.rotation,
                limb.side!,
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
              secondary.sample(seconds).segments[0]!.swing,
              carriage,
            ),
          ),
        );
      }
      return { root, links, travels: {} };
    }

    return {
      entity,
      from,
      to: last,
      pose,
      rate: (): null => null,
      cycles: [footfalls.cycle],
      instants: [
        ...trajectory.instants.map(
          (
            instant: IAutoMovieMotionTrajectory.IPlanInstant,
          ): IAutoMovieMotionEntityPlan.IInstant => ({
            name: instant.label,
            seconds: instant.seconds,
          }),
        ),
        ...footfalls.instants,
      ].sort(
        (
          a: IAutoMovieMotionEntityPlan.IInstant,
          b: IAutoMovieMotionEntityPlan.IInstant,
        ): number => a.seconds - b.seconds,
      ),
    };
  }

  /* Read pitch against this stride's published footfalls. */
  function nod<Gait extends string, Effector extends string>(
    gait: IGait,
    stride: IAutoMovieMotionLegged.IStride<Gait, Effector>,
    phase: number,
    leading: number,
  ): number {
    let reference: number = 0;
    if (gait.nodTiming === "support") reference = stride.footfalls[0]!.duty;
    else if (gait.nodTiming !== "bob")
      reference = stride.footfalls[leading]!.touchdown;
    return AutoMovieEngineMotionStride.headPitch(
      gait.nodTiming,
      gait.nodHalf,
      phase,
      reference,
    );
  }

  /* A link's world frame from its parent's, its rest placement and its turn. */
  function advance(
    parent: IAutoMovieRigidTransform,
    rest: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieRigidTransform {
    return {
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
    };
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
    fold: IAutoMovieGaitTable.IPair;
  }

  /* A swing's interior key: its second and its share of the fold. */
  interface ISwingKey {
    seconds: number;
    share: number;
  }

  /*
   * Each swing's interior keys as shares of its progress: towr's polynomials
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
     * carries it; none where the articulation keeps FABRIK at every sample.
     */
    side: IAutoMovieVector3 | null;
    effector: IAutoMovieEffector<Link>;
    pair: "fore" | "hind";
    chain: IAutoMovieMotionChain.ILink[];
    parent: Link;
    point: IAutoMovieVector3;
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
