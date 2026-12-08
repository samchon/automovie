import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionWeaponContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import { prepareHumanReachTrajectoryLeg } from "../reach-placement/prepareHumanReachTrajectoryLeg";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanWeaponStrikeTracking } from "../reference-frames/prepareHumanWeaponStrikeTracking";
import { humanWeaponGirthArmRadii } from "../weapon-contact/humanWeaponGirthArmRadii";
import { humanWeaponGirthLegRadii } from "../weapon-contact/humanWeaponGirthLegRadii";
import { ENDS } from "./ENDS";
import { STRAIGHT } from "./STRAIGHT";
import { carries } from "./carries";
import { headed } from "./headed";
import { landing } from "./landing";
import { trackingRefusal } from "./trackingRefusal";
import { weaponOffer } from "./weaponOffer";

/**
 * A strike: the limb's effector driven onto the target at speed and back,
 * its contact decided by the outcome.
 */
export function weaponStrike<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWeapon.IStrike<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const time: number = props.phases.time(props.time);
  const end: number = props.phases.time(props.end);
  if (time <= start || end <= time)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "start",
      value: `${props.start} ${props.time} ${props.end}`,
      reason: `a strike needs its launch, contact and return in that order (${start}, ${time}, ${end} s)`,
      fix: "name instants with start before time and time before end",
    });
  if (props.effector?.type === "head")
    return headed(context, props, props.effector, start, time, end);
  if (props.limb === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "limb",
      value: null,
      feasible: {
        kind: "alternatives",
        values: ["leftArm", "rightArm", "leftLeg", "rightLeg"],
      },
      reason: "a strike with a limb's surface names the limb",
      fix: "name the striking limb, or strike with the head",
    });
  const limb: AutoMovieHumanLimb = props.limb;
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const leg: boolean = limb === "leftLeg" || limb === "rightLeg";
  const effector: IAutoMovieMotionHumanEffector =
    props.effector ?? (leg ? { type: "foot", side } : { type: "hand", side });
  if (!carries(leg, side, effector))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector",
      value: effector.type,
      feasible: {
        kind: "alternatives",
        values: leg
          ? ["foot", "knee", "shin"]
          : ["hand", "elbow", "forearm", "held"],
      },
      reason: `the ${limb} strikes with its own surfaces, not a ${effector.type}${"side" in effector ? ` on the ${effector.side}` : ""}`,
      fix: `name a surface of the ${limb}`,
    });
  if (props.outcome.type === "stop" && effector.type === "held")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector",
      value: effector.type,
      feasible: { kind: "alternatives", values: ["hand", "elbow", "forearm"] },
      reason: "a stopped strike offers its limb's capsules as the weapon, and a held weapon has none yet",
      fix: "use land, whose contact is authored, for a held weapon's blow",
    });
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome = props.outcome;
  if (outcome.type === "feint" && (outcome.share <= 0 || outcome.share >= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome.share",
      value: outcome.share,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: "a feint shows part of a delivery, neither none nor all of it",
      fix: "show part of the delivery, such as 0.4",
    });
  if (outcome.type === "miss" && outcome.clearance <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome.clearance",
      value: outcome.clearance,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m",
        open: "minimum",
      },
      reason: "a miss passes clear of its target by a positive gap",
      fix: "state the gap in metres, such as 0.15 across a face",
    });
  const landed: IAutoMovieMotionHumanDefault.IValued | undefined =
    props.impact === undefined
      ? AutoMovieMotionHumanDefaults.value(context, {
          key: leg ? "strike.impactSpeed.leg" : "strike.impactSpeed.arm",
        })
      : undefined;
  const impact: number = props.impact ?? (landed!.value as number);
  if (impact <= 0 || impact > 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "impact",
      value: impact,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "minimum" },
      reason: "the contact speed is a share of the peak above 0 and at most 1",
      fix: "state the share of the peak speed the strike lands at, such as 0.78 for a straight punch or 0.55 for a roundhouse kick",
    });

  const tracking: ReturnType<typeof prepareHumanWeaponStrikeTracking> =
    prepareHumanWeaponStrikeTracking(
      context,
      props.target,
      props.tracking,
      start,
      time,
    );
  if (outcome.type === "feint" && tracking?.corrections.length)
    throw trackingRefusal("feint");
  const target: IAutoMovieMotionFrameTarget = tracking?.target ?? props.target;
  // The drive's direction in the target's frame: the authored one, or the
  // level line from the limb's root to the target at the contact, on the
  // body the parts beneath carry, so a strike runs from the striker onto the
  // target, not along a tilted surface's normal. It is level so the wind-up
  // drawn back along it stays at the target's height, off the root. A
  // surface the level line meets nearer its plane than its normal (one facing
  // up, as a downed body's) is struck straight into it.
  // The body the parts beneath carry, the target and the limb's root, all
  // at the contact.
  const beneath: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(time);
  const aimFrame: IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    target,
  )().at(time);
  const rooted: IAutoMovieVector3 = prepareCheckHumanReach(context.body, limb)(
    beneath,
    aimFrame.position,
  ).root;
  const through: IAutoMovieVector3 =
    props.through ??
    ((): IAutoMovieVector3 => {
      const frame: IAutoMovieRigidTransform = aimFrame;
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frame.position,
        rooted,
      );
      const line: IAutoMovieVector3 = { x: toward.x, y: 0, z: toward.z };
      if (AutoMovieEngineVector3.length(line) === 0) return STRAIGHT;
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(frame.rotation),
        AutoMovieEngineVector3.normalize(line),
      );
      return local.y <= -Math.SQRT1_2 ? local : STRAIGHT;
    })();
  if (AutoMovieEngineVector3.length(through) === 0 || through.y >= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "through",
      value: `${through.x} ${through.y} ${through.z}`,
      reason: "a strike drives into its target's surface, along the frame's -Y",
      fix: "point the direction into the surface; -Y is straight on",
    });

  // The run toward the contact, on the nominal target: one minimum-jerk
  // unit whose speed has fallen to the impact share at the contact share
  // `u_c` of its time, so its time `T` and length `1.875 D / T = peak` fix
  // the follow-through as the unit's rest past the contact. The
  // follow-through stays within the limb's reach past the contact (its
  // slack there), so a target near full reach lands with a shorter one.
  const measured: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb,
      side,
      target,
      effector,
    })(time);
  const travel: number = measured.travel;
  // The follow-through is judged on the peak read at the skill with no
  // draw, so the refusal never depends on the seed.
  const nominal: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: {
      key: props.peak.key,
      novice: props.peak.novice,
      elite: props.peak.elite,
      unit: props.peak.unit,
      source: props.peak.source,
      ...(props.peak.axis === undefined ? {} : { axis: props.peak.axis }),
    },
  }).value;
  // The follow-through at a peak speed, metres, and the unit's time from it.
  // A target the posture at the contact reaches (the entry's, or the body
  // the parts beneath carry, such as a step in) bounds it by the limb's
  // slack there, no shorter than the contact's own tolerance (the defaults'
  // `contact.point`); a target still beyond it is brought in by a part laid
  // above this one (a lean), whose posture is not known here, so its
  // follow-through is the unit's own.
  // An extension meets nothing: toward a point the limb cannot reach at the
  // contact it stops where its reach ends, short of it by the contact's
  // tolerance, and follows through within that tolerance.
  const extended: boolean = outcome.type === "extend" && measured.slack < 0;
  const tolerance: IAutoMovieMotionHumanDefault.INumbered | undefined =
    measured.slack > 0 || extended
      ? AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" })
      : undefined;
  const defaults: readonly IAutoMovieMotionHumanDefault.IUse[] = [
    ...(landed === undefined ? [] : [landed.use]),
    ...(tolerance === undefined ? [] : [tolerance.use]),
  ];
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // An extension lands near the end of its own unit: the unit runs from the
  // wind-up to where the reach ends and on by the tolerance, so its contact
  // falls at the share of the unit that leaves the tolerance, and its speed
  // there is the minimum-jerk profile's at that share (`16 u^2 (1 - u)^2` of
  // the peak). The wind-up is the drive line's point at which the limb stands
  // folded at a right angle, `sqrt(a^2 + b^2)` from its root for its two long
  // segments `a` and `b`, behind the reach's end: a chamber the limb reaches.
  const driven: number = extended
    ? ((): number => {
        const m = context.body.measure;
        const folded: number = leg
          ? Math.hypot(m.thigh, m.shank)
          : Math.hypot(m.upperArm, m.forearm);
        // The reach's end on the line from the root to the target, and the
        // drive's world direction.
        const reach: number = measured.reach - tolerance!.value;
        const end: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          rooted,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(aimFrame.position, rooted),
            ),
            reach,
          ),
        );
        const drive: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          aimFrame.rotation,
          AutoMovieEngineVector3.normalize(through),
        );
        // The point `end - s drive` at `folded` from the root.
        const along: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(end, rooted),
          drive,
        );
        const way: number = Math.max(
          along -
            Math.sqrt(Math.max(0, along * along - (reach * reach - folded * folded))),
          tolerance!.value,
        );
        const goal: number = way / (way + tolerance!.value);
        let low: number = 0.5;
        let high: number = 1;
        for (let i: number = 0; i < 60; ++i) {
          const middle: number = (low + high) / 2;
          if (share(middle) < goal) low = middle;
          else high = middle;
        }
        const u: number = (low + high) / 2;
        return 16 * u * u * (1 - u) * (1 - u);
      })()
    : impact;
  const contact: number = (1 + Math.sqrt(1 - Math.sqrt(driven))) / 2;
  const covered: number = share(contact);
  const room: number =
    tolerance === undefined
      ? Infinity
      : extended
        ? tolerance.value
        : Math.max(measured.slack, tolerance.value);
  const longest: number = (time - start) / (2 * contact);
  const run: number = 1.875 * travel;
  const rest: number = 1 - covered;
  function follow(peak: number): number {
    return Math.min(
      (Math.min(longest, run / (peak * covered)) * peak * rest) / 1.875,
      room,
    );
  }
  const followed: number =
    time +
    (1 - contact) * ((1.875 * follow(nominal)) / (nominal * rest));
  if (followed >= end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: followed,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the follow-through runs until ${followed.toFixed(3)} s, past the return at ${end.toFixed(3)} s`,
      fix: "move the return later",
    });
  const peak: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: props.peak });

  // The landing: the aim and one draw of the endpoint scatter over the
  // travel on the tangent plane, with a miss's outward draw on the normal.
  const accurate: IAutoMovieMotionHumanVariation.IAccurate =
    AutoMovieMotionHumanVariation.accuracy(context, {
      distance: travel,
      target: 0,
    });
  const drawn: IAutoMovieMotionHumanVariation.IOffsetted =
    AutoMovieMotionHumanVariation.offset(context, {
      key: "weapon.aim",
      deviation: accurate.scatter,
      bound: Infinity,
      dimensions: outcome.type === "miss" ? 3 : 2,
    });
  const variations: readonly IAutoMovieMotionHumanVariation.IUse[] = [
    peak.use,
    ...accurate.uses,
    drawn.use,
    ...(tracking?.variations ?? []),
  ];
  const aim: IAutoMovieMotionHumanWeapon.IAim = props.aim ?? { x: 0, z: 0 };
  // A graze passes one effector width beside the aim: the end segment's
  // girth across, twice its capsule's radius.
  const radii: readonly (readonly [number, number])[] = leg
    ? humanWeaponGirthLegRadii(context.body)
    : humanWeaponGirthArmRadii(context.body);
  const place: IAutoMovieVector3 = landing(
    outcome,
    through,
    travel,
    2 * Math.max(...radii[2]),
    {
      x: aim.x + (outcome.type === "feint" ? 0 : drawn.offset[0]!),
      y: 0,
      z: aim.z + (outcome.type === "feint" ? 0 : drawn.offset[1]!),
    },
    drawn.offset[2] ?? 0,
  );
  // An extension past the limb's reach stops one contact tolerance short of
  // it: the limb's end goal the scattered aim asks, its end segment turned as
  // the goal turns it, read on the body beneath at the contact and drawn
  // back along the line from the limb's root until it lies the tolerance
  // within the limb's length.
  const short: IAutoMovieVector3 = extended
    ? ((): IAutoMovieVector3 => {
        const scattered: IAutoMovieMotionFrameTarget = {
          type: "offset",
          of: target,
          transform: { position: place, rotation: IDENTITY },
        };
        const posture: IAutoMovieMotionHumanPosture = beneath;
        const end: IAutoMovieVector3 = (
          leg ? prepareHumanReachTrajectoryLeg : prepareHumanReachTrajectoryArm
        )(context, {
          side,
          goal: { effector, target: scattered, track: "live" },
          shape: "relaxed",
          opening: time,
          contact: time,
          back: 0,
          uses: [],
          variations: [],
        })(posture, time).point;
        const checked: IAutoMovieMotionHumanReach.ICheck = prepareCheckHumanReach(
          context.body,
          limb,
        )(posture, end);
        const frame: IAutoMovieRigidTransform = prepareHumanFrame(
          context,
          scattered,
        )().at(time);
        return AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(frame.rotation),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(checked.root, end),
            ),
            Math.max(0, checked.distance - checked.length + tolerance!.value),
          ),
        );
      })()
    : { x: 0, y: 0, z: 0 };
  const aimed: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: target,
    transform: {
      position: AutoMovieEngineVector3.add(place, short),
      rotation: IDENTITY,
    },
  };
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector,
    target: aimed,
    track: "live",
  };

  // A feint is a reach to the shown point and back, never a strike. Its limb
  // is offered up to the shown point, so a guard in its line holds the fist
  // where it meets it rather than letting it pass through.
  if (outcome.type === "feint") {
    const reached: IAutoMovieMotionHumanPreparedPart = leg
      ? AutoMovieMotionHumanReach.leg(context, {
          phases: props.phases,
          side,
          stages: [{ type: "goal", goal, start: props.time }],
          start: props.start,
          back: props.end,
          ...(props.bend === undefined ? {} : { knee: props.bend }),
        })
      : AutoMovieMotionHumanReach.arm(context, {
          phases: props.phases,
          side,
          stages: [{ type: "goal", goal, start: props.time }],
          start: props.start,
          back: props.end,
          ...(props.bend === undefined ? {} : { elbow: props.bend }),
        });
    return joinHumanParts([
      reached,
      prepareHumanPart({
        events: [{ name: "shown", time }],
        defaults,
        variations,
      }),
      weaponOffer(context, {
        phases: props.phases,
        weapon: { type: "limb", limb },
        start: props.start,
        end: props.time,
      }),
    ]);
  }
  const path: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.strike(context, {
      phases: props.phases,
      limb,
      side,
      goal,
      drive: { type: "speed", speed: peak.value * driven },
      impact: driven,
      through,
      follow: follow(peak.value),
      ...(tracking?.corrections.length ? { corrections: tracking.corrections } : {}),
      start: props.start,
      time: props.time,
      end: props.end,
      ...(props.bend === undefined ? {} : { bend: props.bend }),
      ...(props.windup === undefined ? {} : { windup: props.windup }),
    });
  // A miss passes its target and an extension meets none: the event at
  // `time` names what happens there instead of a contact.
  const passing: string | undefined =
    outcome.type === "miss"
      ? "passed"
      : outcome.type === "extend"
        ? "extended"
        : undefined;
  const shown: IAutoMovieMotionHumanPreparedPart =
    passing !== undefined
      ? {
          ...path,
          events: path.events.map(
            (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent =>
              event.name === "contact" ? { ...event, name: passing } : event,
          ),
        }
      : path;
  const own: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    defaults,
    variations,
  });
  if (outcome.type !== "stop") return joinHumanParts([shown, own]);
  // A stop offers the limb's capsules over the run to the contact and
  // records the strike: the point it planned at the contact and how far the
  // aim lay from the target there. The contact the performance commits
  // reaches this act as `context.stops`.
  const aimedAt: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: aimed });
  const targetAt: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target });
  const record = (): IAutoMovieMotionHumanStrikingRecord.IRecord => {
    const aimedPoint: IAutoMovieVector3 = aimedAt(time).position;
    const planned: IAutoMovieVector3 = tracking === undefined
      ? aimedPoint
      : AutoMovieEngineVector3.add(aimedPoint, tracking.displacement());
    return {
      limb: ENDS[limb],
      offset: AutoMovieEngineVector3.subtract(
        planned,
        targetAt(time).position,
      ),
      planned,
      // `Reach.strike` refuses a goal beyond the limb, so the planned
      // contact is reached.
      reached: planned,
      status: "reached",
      stop: (t: number): number | undefined =>
        met !== undefined && met <= t ? met : undefined,
    };
  };
  const offered: IAutoMovieMotionHumanPreparedPart = weaponOffer(context, {
    phases: props.phases,
    weapon: { type: "limb", limb },
    start: props.start,
    end: props.time,
    record,
  });
  // The first committed contact on any capsule covered by this offer.
  const met: number | undefined = context.stops?.find(
    (stop: IAutoMovieMotionWeaponContact): boolean =>
      offered.weapons.some(
        (weapon: IAutoMovieMotionHumanPreparedWeapon): boolean =>
          weapon.id === stop.weapon,
      ),
  )?.time;
  return joinHumanParts([shown, own, offered]);
}
