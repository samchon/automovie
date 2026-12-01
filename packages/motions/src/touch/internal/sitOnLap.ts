import {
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
  IAutoMovieResolvedBone,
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
  function at(seconds: number): ILap {
    return lap(
      partner,
      p.partner,
      partner.bones(context.start + seconds, SitOnLapData.LEGS),
    );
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
    new Set([own]),
  );
  const fit = SitOnLapData.THIGHS.map(
    (
      region: AutoMovieHumanoidRegion,
    ): ReturnType<typeof humanMaterialContactPreparePair> =>
      humanMaterialContactPreparePair(
        context.body,
        own,
        partner.body,
        partner.body.surfaces.regions[region].bone,
      ),
  );
  let lift: number = 0;
  function placed(
    source: IAutoMovieMotionHumanPosture,
    time: number,
    current: ILap,
    correction: number,
  ): IAutoMovieMotionHumanPosture {
    const weight: number =
      entered <= 0
        ? 1
        : AutoMovieEngineMotionSampling.minimumJerkShare(time / entered);
    const now: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.lerp(
        start.frame.position,
        current.frame.position,
        weight,
      ),
      rotation: AutoMovieEngineQuaternion.slerp(
        start.frame.rotation,
        current.frame.rotation,
        weight,
      ),
    };
    const shifted: IAutoMovieMotionHumanPosture = carryHumanPosture(
      source,
      start.frame,
      now,
    );
    shifted.root.y +=
      correction *
      (full <= 0
        ? 1
        : AutoMovieEngineMotionSampling.minimumJerkShare(time / full));
    for (const leg of ["leftLeg", "rightLeg"] as const)
      if (source.limbs[leg]?.planted === true)
        shifted.limbs[leg] = source.limbs[leg];
    return shifted;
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
      function check(
        seconds: number,
        correction: number,
      ): IHumanMaterialContactPair[] {
        const receiver: ILap = at(seconds);
        const displayed: IAutoMovieMotionHumanPosture = placed(
          plan.posture(seconds),
          seconds,
          receiver,
          correction,
        );
        const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
          pelvis(resolveHumanPosture(context.body, displayed).pose);
        return fit.flatMap(
          (pair, index: number): IHumanMaterialContactPair[] => {
            const receiving: IAutoMovieVector3 = StrikingBody.region(
              partner.body,
              receiver.bones,
              SitOnLapData.THIGHS[index]!,
            ).normal;
            const found: IHumanMaterialContactPair | undefined = pair(
              bones,
              receiver.bones,
              { x: 0, y: -1, z: 0 },
              receiving,
              Infinity,
            );
            return found === undefined ? [] : [found];
          },
        );
      }
      function gap(correction: number): number {
        return Math.min(
          ...check(full, correction).map(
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
      const held: IHumanMaterialContactPair[] = check(full, lift);
      const last: IHumanMaterialContactPair[] = check(plan.duration, lift);
      if (
        [held, last].some(
          (pair: IHumanMaterialContactPair[]): boolean =>
            pair.length !== 2 ||
            pair.some(
              (site: IHumanMaterialContactPair): boolean =>
                Math.abs(site.first.clearance) > SitOnLapData.BEARING,
            ),
        )
      )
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
 * Read the displayed lap axes and bounds from one partner observation.
 */
function lap(
  partner: IAutoMovieMotionHumanPerformerReader,
  subject: string,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): ILap {
  function point(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return bones.get(bone)!.worldPosition;
  }
  const hips: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    point("leftUpperLeg"),
    point("rightUpperLeg"),
    0.5,
  );
  const knees: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    point("leftLowerLeg"),
    point("rightLowerLeg"),
    0.5,
  );
  admitLapSupport(subject, hips.y - knees.y, partner.body.measure.thigh);
  const top: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    StrikingBody.region(partner.body, bones, SitOnLapData.THIGHS[0]).point,
    StrikingBody.region(partner.body, bones, SitOnLapData.THIGHS[1]).point,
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
}

/*
 * The same-second thigh placement and the posture reader's yaw carrier.
 */
interface ILap {
  /*
   * Receiver bones needed by the physical pairing.
   */
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
  /*
   * The heading and mean height of the thighs' top surfaces.
   */
  frame: IAutoMovieRigidTransform;
}
