import {
  AutoMovieEngineEntity,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionGroundFit,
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
  IAutoMovieMotionCourse,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionGroundFit,
  IAutoMovieMotionLegged,
  IAutoMovieMotionPose,
  IAutoMovieMotionStride,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { leggedGround } from "./leggedGround";
import { leggedTable } from "./leggedTable";

/*
 * The entity's pose along a footfall plan: the feet planted and swung by the
 * stride kernel (`AutoMovieEngineMotionStride.place`) over the plan's stances,
 * the body fitted to the ground over its feet
 * (`AutoMovieEngineMotionGroundFit.fit`) and sunk by the gait's bob, the head
 * nodded about its neck, and each limb's chain brought to its foot by FABRIK
 * under the rig's joint limits (`AutoMovieEngineMotionChain.reach`), the sole
 * held at its planted heading and aligned to a supplied surface normal.
 *
 * The trunk sinks `going * bob * withers / 2 * (1 - cos(2 pi beats phase))`
 * below its course height, as many times a stride as the gait has beats (one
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
    course: IAutoMovieMotionCourse.IPlan;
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
  export const SOLVER: IAutoMovieMotionChain.IFabrik = {
    type: "fabrik",
    iterations: 8 * AutoMovieEngineMotionChain.AIM_ITERATIONS,
    tolerance: AutoMovieEngineMotionChain.REACH_TOLERANCE,
  };

  export function plan<
    Gait extends string,
    Effector extends string,
    Link extends string,
  >(
    props: IProps<Gait, Effector, Link>,
  ): IAutoMovieMotionEntityPlan<Link> | IAutoMovieMotionLegged.IFailure {
    const { reading, footfalls, course, entity, neck, ground } = props;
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
    const bones: Map<Link, IAutoMovieArticulatedRig.IBone<Link>> = new Map(
      entity.rig.bones.map(
        (
          bone: IAutoMovieArticulatedRig.IBone<Link>,
        ): [Link, IAutoMovieArticulatedRig.IBone<Link>] => [bone.bone, bone],
      ),
    );
    if (neck !== undefined && bones.get(neck)?.joint.type !== "spherical")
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
    const from: number = course.knots[0]!;
    // The plan runs until the last foot in the air lands after the course.
    let last: number = course.knots[course.knots.length - 1]!;
    const stancesByEffector: Map<
      Effector,
      IAutoMovieMotionLegged.IStance<Effector>[]
    > = new Map();
    for (const stance of footfalls.stances) {
      if (Number.isFinite(stance.start)) last = Math.max(last, stance.start);
      const stances: IAutoMovieMotionLegged.IStance<Effector>[] | undefined =
        stancesByEffector.get(stance.effector);
      if (stances === undefined)
        stancesByEffector.set(stance.effector, [stance]);
      else stances.push(stance);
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
        const bone: IAutoMovieArticulatedRig.IBone<Link> = bones.get(link)!;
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
      const parent: Link | null = bones.get(effector.chain[0]!)?.parent ?? null;
      if (parent === null)
        return refuse(
          "entity.rig",
          effector.chain[0],
          `the ${limb.effector} chain has no parent link to hang from`,
          "hang each limb's chain from a link of the body",
        );
      const sole: IAutoMovieVector3 = rest.effectors[effector.id]!.position;
      const own: IAutoMovieMotionLegged.IStance<Effector>[] =
        stancesByEffector.get(limb.effector) ?? [];
      const placed:
        | IAutoMovieMotionStride.ISuccess
        | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.place({
        carrier: (seconds: number): IAutoMovieTransform =>
          course.at(seconds).placement,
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
        from,
        to: last,
      });
      if (!placed.success)
        return refuse(
          "course",
          limb.effector,
          placed.reason,
          "plan a course the feet can be planted along",
        );
      let orientation: ILimb<Link>["orientation"];
      try {
        orientation = leggedGround.plan(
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
      limbs.push({
        length,
        effector,
        pair: limb.pair,
        chain,
        parent,
        point: effector.contact.position,
        orientation,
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
        ancestor = bones.get(ancestor)!.parent
      )
        if (candidates.has(ancestor)) return true;
      return false;
    }

    // The tail: one segment from its joint to its far end, twice its centre of
    // mass out for a uniform rod, swinging at that rod's pendulum frequency
    // `sqrt(3 g / 2 L)`.
    let tailed: ITail<Link> | null = null;
    if (props.tail !== undefined) {
      const bone: IAutoMovieArticulatedRig.IBone<Link> | undefined = bones.get(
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
    const gaits: Map<Gait, IGait> = new Map();
    for (const stride of footfalls.strides) {
      if (gaits.has(stride.gait)) continue;
      const gait: IAutoMovieGaitTable.IGait<Effector> = leggedTable.gait(
        reading,
        stride.gait,
      );
      const beats: number = leggedTable.leaded(reading, stride.gait) ? 1 : 2;
      gaits.set(stride.gait, {
        minimum: leggedTable.range(reading, stride.gait).minimum ?? 0,
        bob: gait.bob,
        bobRate: 2 * Math.PI * beats,
        nodHalf: gait.nod.range / 2,
        nodTiming: gait.nod.timing,
        rises: limbs.map((limb: ILimb<Link>): number => rise(limb, gait)),
      });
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

    // The body at a second without its limbs and tail posed: its root, its
    // neck's nod and the feet's goals, the height capped by the legs.
    function carried(seconds: number): ICarried<Link> {
      const state: IAutoMovieMotionCourse.IState = course.at(seconds);
      const stride: IAutoMovieMotionLegged.IStride<Gait, Effector> =
        during(seconds);
      const gait: IGait = gaits.get(stride.gait)!;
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
            // The swing's own stride gives its lift: the stance it left.
            const left: number = limb.stride.stances[foot.stance]?.index ?? 0;
            const swung: Gait =
              footfalls.strides[
                Math.min(limb.strides[left] ?? 0, footfalls.strides.length - 1)
              ]!.gait;
            const swing: IGait = gaits.get(swung)!;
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
      let body: IAutoMovieEntity.IPosed<Link, string> = prepared.pose({
        root,
        links: { ...links },
        travels: {},
      });
      // The legs cap the body's height: it sinks as far as the farthest tip
      // needs to lie within its leg's straight reach of the leg's first joint.
      let drop: number = 0;
      limbs.forEach((limb: ILimb<Link>, k: number): void => {
        const joint: IAutoMovieVector3 =
          body.links[limb.chain[0]!.link as Link].position;
        const tip: IAutoMovieVector3 = goals[k]!.tip;
        const across: number = Math.hypot(joint.x - tip.x, joint.z - tip.z);
        const above: number = joint.y - tip.y;
        const needed: number =
          across >= limb.length
            ? above
            : above - Math.sqrt(limb.length * limb.length - across * across);
        if (needed > drop) drop = needed;
      });
      if (drop > 0) {
        root.position = { ...root.position, y: root.position.y - drop };
        body = prepared.pose({ root, links: { ...links }, travels: {} });
      }
      return { root, links, body, goals };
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
          anchor: (seconds: number): IAutoMovieTransform => {
            const frame: IAutoMovieRigidTransform =
              carried(seconds).body.links[tail.parent];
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
      const { root, links, body, goals }: ICarried<Link> = carried(seconds);
      limbs.forEach((limb: ILimb<Link>, k: number): void => {
        const reached: IAutoMovieMotionChain.IReachResult =
          AutoMovieEngineMotionChain.reach({
            chain: limb.chain,
            base: base[k]!,
            parent: body.links[limb.parent],
            point: limb.point,
            target: goals[k]!.target,
            rotation: goals[k]!.rotation,
            solver: SOLVER,
          });
        limb.chain.forEach(
          (link: IAutoMovieMotionChain.ILink, j: number): void => {
            links[link.link as Link] = reached.rotations[j]!;
          },
        );
      });
      if (tail !== null && secondary !== null) {
        // The segment's swing is a world turn of its rigid carriage; as the
        // tail's own joint it is that turn seen in the tail's carried frame.
        const carriage: IAutoMovieQuaternion = body.links[tail.link].rotation;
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
        ...course.instants.map(
          (
            instant: IAutoMovieMotionCourse.IPlanInstant,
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

  /*
   * The head's pitch, degrees, positive nose-down, within half the gait's nod
   * range, by its timing.
   */
  function nod<Gait extends string, Effector extends string>(
    gait: IGait,
    stride: IAutoMovieMotionLegged.IStride<Gait, Effector>,
    phase: number,
    leading: number,
  ): number {
    if (gait.nodTiming === "support")
      return (
        -gait.nodHalf *
        Math.cos(4 * Math.PI * (phase - stride.footfalls[0]!.duty))
      );
    if (gait.nodTiming === "bob")
      return -gait.nodHalf * Math.cos(4 * Math.PI * phase);
    return (
      gait.nodHalf *
      Math.cos(2 * Math.PI * (phase - stride.footfalls[leading]!.touchdown))
    );
  }

  function refuse(
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieMotionLegged.IFailure {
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
  }

  /* The body at a second before its limbs and tail are posed. */
  interface ICarried<Link extends string> {
    root: IAutoMovieRigidTransform;
    links: Partial<Record<Link, IAutoMovieQuaternion>>;
    body: IAutoMovieEntity.IPosed<Link, string>;
    goals: IGoal[];
  }

  /* A foot's goal at one second. */
  interface IGoal {
    /* The sole's target, world metres. */
    target: IAutoMovieVector3;
    /* The tip link's world attitude for the sole's heading and ground. */
    rotation: IAutoMovieQuaternion;
    /* Where that puts the tip link's joint, world metres. */
    tip: IAutoMovieVector3;
  }

  /* One limb, prepared once. */
  interface ILimb<Link extends string> {
    /* The leg's straight reach from its first joint to the sole, metres. */
    length: number;
    effector: IAutoMovieEffector<Link>;
    pair: "fore" | "hind";
    chain: IAutoMovieMotionChain.ILink[];
    parent: Link;
    point: IAutoMovieVector3;
    /* The tip link's world rotation for the sampled foot. */
    orientation: (foot: IAutoMovieMotionStride.IFoot) => IAutoMovieQuaternion;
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
