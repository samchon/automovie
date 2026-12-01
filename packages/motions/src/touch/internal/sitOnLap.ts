import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSit,
  IAutoMovieMotionHumanSitOnLap,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sit } from "../../everyday/internal/sit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { personContactSupport } from "../../law/internal/personContactSupport";
import { carryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { SitOnLapData } from "./SitOnLapData";
import { admitLapSupport } from "./admitLapSupport";
import { requireOtherPerformer } from "./requireOtherPerformer";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { IHumanMaterialContactPair } from "../../posture/internal/IHumanMaterialContactPair";
import { humanMaterialContactPreparePair } from "../../posture/internal/humanMaterialContactPreparePair";

/*
 * Sit on a seated partner's lap. The lap is the seated partner's thighs where
 * they are at the start: its height is the top of the two thighs' middles
 * (`thighFrontLeft` and `thighFrontRight`), its heading the partner's hips to
 * knees. The sit law (`sit`) sits the body onto it as onto a seat facing that
 * heading, the seat's front edge set so the sitter's seat socket comes to rest
 * over the thighs' middles; a lap above the sitter's band is got onto as a high
 * seat, the feet hanging. The sit's seat window bears instead on the partner:
 * half on each thigh. A partner whose thighs are not near level is refused as
 * not seated.
 */
export const sitOnLap: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSitOnLap> =
  {
    name: "sitOnLap",
    interrupts: sit.interrupts,
    plan: planSitOnLap,
  };

/*
 * Sit on a seated partner's lap. The lap is the seated partner's thighs where
 * they are at the start: its height is the top of the two thighs' middles
 * (`thighFrontLeft` and `thighFrontRight`), its heading the partner's hips to
 * knees. The sit law (`sit`) sits the body onto it as onto a seat facing that
 * heading, the seat's front edge set so the sitter's seat socket comes to rest
 * over the thighs' middles; a lap above the sitter's band is got onto as a high
 * seat, the feet hanging. The sit's seat window bears instead on the partner:
 * half on each thigh. A partner whose thighs are not near level is refused as
 * not seated.
 */
function planSitOnLap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSitOnLap>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanSitOnLap = context.params;
  requireOtherPerformer(
    context.subject,
    p.partner,
    "a performer sits on another performer's lap",
  );
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const lap: (bones: IAutoMovieResolvedBones) => ILap = prepareLap(
    partner,
    p.partner,
  );
  function at(t: number): ILap {
    return lap(partner.bones(context.start + t, SitOnLapData.LEGS));
  }
  const start: ILap = at(0);
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    start.frame.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const thigh: number = context.body.measure.thigh;
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: AutoMovieEngineVector3.add(
      start.frame.position,
      AutoMovieEngineVector3.scale(forward, thigh - SitOnLapData.CLEARANCE),
    ),
    yaw: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
    depth: thigh + SitOnLapData.CLEARANCE,
  };
  const params: IAutoMovieMotionHumanSit.IParams = {
    seat,
    ...(p.hold === undefined ? {} : { hold: p.hold }),
    ...(p.manner === undefined ? {} : { manner: p.manner }),
  };
  const plan: IAutoMovieMotionHumanActionPlan = sit.plan({
    ...context,
    params,
  });
  const entered: number =
    (plan.contacts.find(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === "seat",
    )?.from ?? 1) * plan.duration;
  const full: number =
    (plan.events.find((event): boolean => event.name === "seated")?.share ??
      1) * plan.duration;
  const own: AutoMovieHumanoidBone = context.body.surfaces.sockets.seat.bone;
  const pelvis: IHumanPoseBones = preparePoseBones(
    context.body,
    [own],
  );
  const thighs: readonly IThigh[] = SitOnLapData.THIGHS.map(
    (region: AutoMovieHumanoidRegion): IThigh => ({
      region,
      pair: humanMaterialContactPreparePair(
        context.body,
        own,
        partner.body,
        partner.body.surfaces.regions[region].bone,
      ),
    }),
  );
  let lift: number = 0;
  const placed: Placed = preparePlaced(start.frame, entered, full);

  // Prepare the pelvis on each thigh it bears on at a second, by the height
  // correction.
  function prepareCheck(
    t: number,
  ): (correction: number) => IHumanMaterialContactPair[] {
    const receiver: ILap = at(t);
    const source: IAutoMovieMotionHumanPosture = plan.posture(t);
    const receivers: readonly IReceiver[] = thighs.map(
      ({ region, pair }: IThigh): IReceiver => ({
        pair,
        normal: StrikingBody.region(partner.body, receiver.bones, region)
          .normal,
      }),
    );
    return (correction: number): IHumanMaterialContactPair[] => {
      const bones: IAutoMovieResolvedBones = pelvis(
        resolveHumanPosture(
          context.body,
          placed(source, t, receiver, correction),
        ).pose,
      );
      return receivers.flatMap(
        ({ pair, normal }: IReceiver): IHumanMaterialContactPair[] => {
          const found: IHumanMaterialContactPair | undefined = pair(
            bones,
            receiver.bones,
            { x: 0, y: -1, z: 0 },
            normal,
            Infinity,
          );
          return found === undefined ? [] : [found];
        },
      );
    };
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = plan.contacts.flatMap(
    (
      window: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanContactWindow[] =>
      window.part !== "seat"
        ? [window]
        : SitOnLapData.THIGHS.map(
            (
              region: AutoMovieHumanoidRegion,
            ): IAutoMovieMotionHumanContactWindow => ({
              ...window,
              ...(window.load === undefined ? {} : { load: window.load / 2 }),
              support: { kind: "person", subject: p.partner, region },
            }),
          ),
  );
  const result: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    contacts,
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture =>
      placed(plan.posture(...args), args[0], at(args[0]), lift),
    prepare: (): void => {
      plan.prepare?.();
      const check: (correction: number) => IHumanMaterialContactPair[] =
        prepareCheck(full);
      function gap(correction: number): number {
        return Math.min(
          ...check(correction).map(
            (pair: IHumanMaterialContactPair): number => pair.first.clearance,
          ),
        );
      }
      const range: number = context.body.measure.thighRadius;
      const low: number = gap(-range);
      const high: number = gap(range);
      if (low <= 0 && high > 0)
        lift = AutoMovieEngineMath.bracketedCrossing({
          f: gap,
          low: -range,
          high: range,
          known: { low, high },
          past: (value: number): boolean => value > 0,
          tolerance: 0.0001,
        }).high;
      const held: IHumanMaterialContactPair[] = check(lift);
      const last: IHumanMaterialContactPair[] = prepareCheck(plan.duration)(
        lift,
      );
      if (!bears(held) || !bears(last))
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "partner",
          value: p.partner,
          reason:
            "both displayed thighs cannot continue to bear the seated pelvis",
          fix: "keep the receiver seated with both thighs under the sitter",
        });
      result.contacts = contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => {
          if (window.part !== "seat" || window.support.kind !== "person")
            return window;
          const destination: ReturnType<typeof personContactSupport> =
            personContactSupport(window.support);
          if (destination.type !== "region") return window;
          const index: number =
            destination.region === SitOnLapData.THIGHS[0] ? 0 : 1;
          return { ...window, material: held[index]!.first };
        },
      );
    },
  };
  return result;
}

/*
 * A receiving thigh and its pairing with the sitter's pelvis.
 */
interface IThigh {
  region: AutoMovieHumanoidRegion;
  pair: ReturnType<typeof humanMaterialContactPreparePair>;
}

/*
 * A receiving thigh's pairing and its outward normal at a second.
 */
interface IReceiver {
  pair: IThigh["pair"];
  normal: IAutoMovieVector3;
}

/*
 * The sit's posture on the lap: the posture, its second, the lap there and the
 * height correction.
 */
type Placed = (
  source: IAutoMovieMotionHumanPosture,
  t: number,
  current: ILap,
  correction: number,
) => IAutoMovieMotionHumanPosture;

/*
 * Prepare the sit's posture carried with the lap from where it starts: the
 * lap's movement brought in by the second the sitter bears on it, and the
 * height correction by the second it is seated. A planted leg stays.
 */
function preparePlaced(
  start: IAutoMovieRigidTransform,
  entered: number,
  full: number,
): Placed {
  return (
    source: IAutoMovieMotionHumanPosture,
    t: number,
    current: ILap,
    correction: number,
  ): IAutoMovieMotionHumanPosture => {
    const weight: number =
      entered <= 0
        ? 1
        : AutoMovieEngineMotionSampling.minimumJerkShare(t / entered);
    const now: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.lerp(
        start.position,
        current.frame.position,
        weight,
      ),
      rotation: AutoMovieEngineQuaternion.slerp(
        start.rotation,
        current.frame.rotation,
        weight,
      ),
    };
    const shifted: IAutoMovieMotionHumanPosture = carryHumanPosture(
      source,
      start,
      now,
    );
    const { leftLeg, rightLeg } = source.limbs;
    return {
      ...shifted,
      root: {
        ...shifted.root,
        y:
          shifted.root.y +
          correction *
            (full <= 0
              ? 1
              : AutoMovieEngineMotionSampling.minimumJerkShare(t / full)),
      },
      limbs: {
        ...shifted.limbs,
        ...(leftLeg?.planted === true ? { leftLeg } : {}),
        ...(rightLeg?.planted === true ? { rightLeg } : {}),
      },
    };
  };
}

/*
 * Whether both thighs bear the pelvis.
 */
function bears(pairs: readonly IHumanMaterialContactPair[]): boolean {
  return (
    pairs.length === 2 &&
    pairs.every(
      (site: IHumanMaterialContactPair): boolean =>
        !(Math.abs(site.first.clearance) > SitOnLapData.BEARING),
    )
  );
}

/*
 * Prepare the displayed lap's axes and bounds, read from one partner
 * observation.
 */
function prepareLap(
  partner: IAutoMovieMotionHumanPerformerReader,
  subject: string,
): (bones: IAutoMovieResolvedBones) => ILap {
  const { body } = partner;
  const thigh: number = body.measure.thigh;
  return (bones: IAutoMovieResolvedBones): ILap => {
    const hips: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition,
      0.5,
    );
    const knees: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      bones[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition,
      0.5,
    );
    admitLapSupport(subject, hips.y - knees.y, thigh);
    const top: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      StrikingBody.region(body, bones, SitOnLapData.THIGHS[0]).point,
      StrikingBody.region(body, bones, SitOnLapData.THIGHS[1]).point,
      0.5,
    );
    const yaw: number =
      (Math.atan2(knees.x - hips.x, knees.z - hips.z) * 180) / Math.PI;
    return {
      bones,
      frame: {
        position: top,
        rotation: AutoMovieEngineQuaternion.fromAxisAngle(
          { x: 0, y: 1, z: 0 },
          yaw,
        ),
      },
    };
  };
}

/*
 * The same-second thigh placement and the posture reader's yaw carrier.
 */
interface ILap {
  /*
   * Receiver bones needed by the physical pairing.
   */
  bones: IAutoMovieResolvedBones;
  /*
   * The heading and mean height of the thighs' top surfaces.
   */
  frame: IAutoMovieRigidTransform;
}
