import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMoviePose,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { prepareBlendHumanJointBetween } from "../joint-interpolation/prepareBlendHumanJointBetween";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { SAIL_HANDOVER_EASE_SECONDS } from "./SAIL_HANDOVER_EASE_SECONDS";
import { SAIL_HELM_ENTRY_SHARE } from "./SAIL_HELM_ENTRY_SHARE";
import { SAIL_CROUCH_HEIGHT_SHARE } from "./SAIL_CROUCH_HEIGHT_SHARE";
import type { IAquaticSailControl } from "./IAquaticSailControl";
import { prepareAquaticSailPosture } from "./prepareAquaticSailPosture";
import type { Context as AquaticPostureContext } from "../aquatic-support/aquatic-posture/Context";
import type { IHull as IAquaticCrewHull } from "../aquatic-support/aquatic-crew/IHull";
import { bind as aquaticCrewBind } from "../aquatic-support/aquatic-crew/bind";
import { markers as aquaticPostureMarkers } from "../aquatic-support/aquatic-posture/markers";
import { prepareSpan as aquaticCrewPrepareSpan } from "../aquatic-support/aquatic-crew/prepareSpan";
import { bear as aquaticCrewBear } from "../aquatic-support/aquatic-crew/bear";
import { grips as aquaticCrewGrips } from "../aquatic-support/aquatic-crew/grips";
import { prepareDirection } from "../aquatic-support/aquatic-crew/prepareDirection";
import type { IHeld as IAquaticHeldHeld } from "../aquatic-support/aquatic-held/IHeld";
import { prepare as aquaticHeldPrepare } from "../aquatic-support/aquatic-held/prepare";
import { seeded as aquaticHeldSeeded } from "../aquatic-support/aquatic-held/seeded";
import { prepareRest as aquaticPosturePrepareRest } from "../aquatic-support/aquatic-posture/prepareRest";
import type { IReading as IAquaticHeldReading } from "../aquatic-support/aquatic-held/IReading";

/**
 * Dinghy tack and near-side recovery when a tack is aborted. The visible foot
 * transfers follow World Sailing Racing Rules 13 and 42 and Schutt (2017). The
 * sailors cross the boat crouched, facing the way they entered. On a craft that
 * declares its handles, each sailor's hand reaches its control by the helm-in
 * instant and holds it on the posed rig while the helm's own drives swing the
 * rudder and boom; on a craft with a standing area for the role the forefoot
 * bears on it and the sailor stays crouched below the boom. The crew's foot
 * transfers lead the helm's.
 */
export function planAquaticSail(
  context: AquaticPostureContext,
  aborted: boolean,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: AquaticPostureContext = context;
  const hull: IAquaticCrewHull = aquaticCrewBind(context, true);
  const carrier: IAutoMovieMotionHumanPropReader = context.prop(hull.id);
  const affordances: readonly IAutoMovieAffordance[] =
    carrier.prop.affordances ?? [];

  // Controls the craft declares as handles are held through its posed rig;
  // the other named grips are placed points the crew law already tracks.
  const controls: readonly IAquaticSailControl[] = (
    ["left", "right"] as const
  ).flatMap((side: AutoMovieHumanSide): IAquaticSailControl[] => {
    const handle: string | undefined =
      side === "left" ? params.leftGrip : params.rightGrip;
    return handle !== undefined &&
      affordances.some(
        (contact: IAutoMovieAffordance): boolean =>
          contact.id === handle && contact.kind === "handle",
      )
      ? [{ side, handle }]
      : [];
  });
  const hipsAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["hips"]);
  const legsAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["leftUpperLeg", "rightUpperLeg"]);
  const shouldersAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["leftUpperArm", "rightUpperArm"]);
  const duration: number = 3.65;
  const helm: boolean = params.role !== "crew";

  // A craft with a standing area for this role supports the forefoot on it.
  const deck: boolean = affordances.some(
    (site: IAutoMovieAffordance): boolean =>
      site.id === (helm ? "helmDeck" : "crewDeck") && site.kind === "surface",
  );
  const enteredHips: IAutoMovieVector3 = preparePoseBones(body, ["hips"])(
    entry.pose,
  )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const hips: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hull.inverse,
    AutoMovieEngineVector3.subtract(enteredHips, hull.origin.position),
  );
  const initialSide: number =
    params.side === undefined
      ? Math.sign(hips.x) || 1
      : params.side === "left"
        ? 1
        : -1;
  // A tack carries the entered pelvis to its mirror across the centreline,
  // at least a provisional 0.15 of stature out to clear the centreboard
  // case; an aborted tack turns back halfway. The way is measured from where
  // the pelvis was entered: taken as twice the mirror's offset, it carried a
  // sailor entered on the centreline 0.53 m out, the far foot past the
  // cockpit floor into the hull's wall.
  const cross: number =
    (-initialSide * Math.max(Math.abs(hips.x), body.measure.stature * 0.15) -
      hips.x) *
    (aborted ? 0.5 : 1);
  // The sailor side-steps across: the foot on the side the pelvis travels
  // toward leads, and the other follows it, so neither foot passes the
  // other. A crossover step, the far foot first, plants the legs crossed
  // with both shanks in one line until the second foot follows.
  const lead: AutoMovieHumanSide =
    (hull.feet.left.x - hull.feet.right.x) * cross > 0 ? "left" : "right";
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const leadStart: number = helm ? 0.29 : 0.21;
  const leadEnd: number = leadStart + 0.21;
  const trailStart: number = aborted ? 0.58 : leadEnd + 0.02;
  const trailEnd: number = trailStart + 0.19;
  // How high a stepping foot's toes clear the deck at mid-swing, metres:
  // level walking's minimum toe clearance, 1.29 cm (SD 0.45, Winter 1992,
  // Phys Ther 72:45, "Foot trajectory in human gait"). On the deck the
  // swinging foot's toes stay flat at its toe joint, which stays where the
  // flat lifted foot puts it (`AquaticSailPosture`), so the toes clear the
  // deck by exactly this lift. The earlier lift of 0.075 of stature (13 cm)
  // carried the crouched leg past its hip range while the pelvis had moved
  // half as far as the foot, where the knee's fit left its hinted plane and
  // flipped 0.15 m in 16 ms.
  const clearance: number = 0.0129;
  const gathering: ReturnType<typeof aquaticCrewPrepareSpan> =
    aquaticCrewPrepareSpan(0, SAIL_HELM_ENTRY_SHARE);
  const leading: ReturnType<typeof aquaticCrewPrepareSpan> =
    aquaticCrewPrepareSpan(leadStart, leadEnd);
  const trailing: ReturnType<typeof aquaticCrewPrepareSpan> =
    aquaticCrewPrepareSpan(trailStart, trailEnd);

  const plants: IAutoMovieMotionHumanContactWindow[] = [
    aquaticCrewBear(hull.id, `${lead}Foot`, "plant", 0, leadStart),
    aquaticCrewBear(
      hull.id,
      `${lead}Foot`,
      "plant",
      leadEnd,
      aborted ? trailStart : 1,
    ),
    aquaticCrewBear(
      hull.id,
      `${trail}Foot`,
      "plant",
      0,
      aborted ? 1 : trailStart,
    ),
    aquaticCrewBear(
      hull.id,
      aborted ? `${lead}Foot` : `${trail}Foot`,
      "plant",
      trailEnd,
      1,
    ),
  ];
  // On a deck a foot rolls on its forefoot for `EASE` before it lifts and
  // after it lands, the heel off and the toes flat (below): it bears there
  // as a pivot, not a flat plant.
  function rocker(
    window: IAutoMovieMotionHumanContactWindow,
  ): IAutoMovieMotionHumanContactWindow[] {
    // A short plant (an aborted step's) rolls over at most a third of it
    // at each end, so its flat bearing keeps a third.
    const roll: number = Math.min(
      SAIL_HANDOVER_EASE_SECONDS / duration,
      (window.end - window.start) / 3,
    );
    const start: number =
      window.start > 0 ? window.start + roll : window.start;
    const end: number = window.end < 1 ? window.end - roll : window.end;
    return [
      ...(start > window.start
        ? [{ ...window, kind: "pivot" as const, end: start }]
        : []),
      { ...window, start, end },
      ...(end < window.end
        ? [{ ...window, kind: "pivot" as const, start: end }]
        : []),
    ];
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    // A deck foot bears on its held ball (`socket`), which the slip and
    // lift audits read, while its heel rises about it.
    ...(deck
      ? plants.flatMap(rocker).map(
          (
            window: IAutoMovieMotionHumanContactWindow,
          ): IAutoMovieMotionHumanContactWindow => ({
            ...window,
            socket: "ball",
          }),
        )
      : plants),
    // A hand takes its handle control at the helm-in instant, after it
    // has reached there from the entered pose; placed grips hold from entry.
    ...aquaticCrewGrips(hull, params).map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow =>
        controls.some(
          (control: IAquaticSailControl): boolean =>
            window.part === `${control.side}Hand`,
        )
          ? { ...window, start: SAIL_HELM_ENTRY_SHARE }
          : window,
    ),
  ];

  const upright: IAutoMovieMotionHumanPosture = entry.posture;
  const drives: IAutoMovieMotionPropDrive[] = [];
  if (helm && params.boom !== undefined) {
    // A boom at its rest on the centreline is first sheeted out to the
    // close-hauled angle on the leeward side, away from the helm. A boom
    // entered off the centreline keeps its own trim. The tack then swings
    // it to the mirrored trim; an abort luffs it part way and bears away.
    const entered: number = hull.travel(params.boom);
    const trim: number =
      entered !== 0 ? entered : initialSide * CLOSE_HAULED;
    const luffing: ReturnType<typeof aquaticCrewPrepareSpan> =
      aquaticCrewPrepareSpan(SAIL_HELM_ENTRY_SHARE, leadEnd);
    const hauling: ReturnType<typeof aquaticCrewPrepareSpan> =
      aquaticCrewPrepareSpan(leadStart, trailEnd);
    drives.push({
      prop: hull.id,
      articulation: params.boom,
      start: 0,
      end: 1,
      travel: (t: number): number => {
        const u: number = t / duration;
        const sheeted: number = entered + (trim - entered) * gathering(u);
        return aborted
          ? sheeted * (1 - 0.65 * (luffing(u) - trailing(u)))
          : sheeted * (1 - 2 * hauling(u));
      },
    });
  }
  if (helm && params.rudder !== undefined) {
    const start: number = hull.travel(params.rudder);
    const pushing: ReturnType<typeof aquaticCrewPrepareSpan> =
      aquaticCrewPrepareSpan(SAIL_HELM_ENTRY_SHARE, leadStart);
    const easing: ReturnType<typeof aquaticCrewPrepareSpan> =
      aquaticCrewPrepareSpan(leadEnd, trailEnd);
    drives.push({
      prop: hull.id,
      articulation: params.rudder,
      start: 0,
      end: 1,
      travel: (t: number): number => {
        const u: number = t / duration;
        // Pushing the tiller away from the helm's side turns the bow
        // toward that side, through the wind.
        return start - initialSide * 18 * (pushing(u) - easing(u));
      },
    });
  }
  const site = AutoMovieMotionHumanObject.articulateSite(carrier.prop);
  const direct: ReturnType<typeof prepareDirection> =
    prepareDirection(context, hull);
  // A handle carried on a universal joint (a hinged tiller extension, a
  // sheet's tail from its block): the hand carries it. The joint is the
  // handle's `rides` chain, a lift hinge on a swing wheel; their drives aim
  // the handle from the joint at a hand point beside the pelvis on the
  // holding side (`AquaticSailBounds.HAND_FORE`). A hand point nearer the
  // joint than the handle's own radius raises the line upright over it, so
  // it never points into the sailor.
  for (const control of controls) {
    function find(id: string | undefined): IAutoMovieAffordance | undefined {
      return affordances.find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      );
    }
    const handle: IAutoMovieAffordance | undefined = find(control.handle);
    const lift: IAutoMovieAffordance | undefined = find(handle?.rides);
    const wheel: IAutoMovieAffordance | undefined = find(lift?.rides);
    if (
      lift?.kind !== "hinge" ||
      wheel?.kind !== "wheel" ||
      carrier.prop.articulate === undefined
    )
      continue;
    // Bound after narrowing: the hoisted `from` and `aim` below read it.
    const swing: IAutoMovieAffordance = wheel;
    const parent: IAutoMovieMotionPropDrive | undefined = drives.find(
      (drive: IAutoMovieMotionPropDrive): boolean =>
        drive.articulation === swing.rides,
    );
    const size: number = body.measure.stature;
    const offset: IAutoMovieVector3 = direct({
      x:
        (control.side === "left" ? 1 : -1) *
        HAND_SIDE *
        size,
      y: HAND_UP * size,
      z: HAND_FORE * size,
    });
    // An affordance's frame in the model, posed by an articulation state.
    function preparePosed(
      id: string,
    ): (state: Readonly<Record<string, number>>) => IAutoMovieTransform {
      const slot: number = affordances.findIndex((a) => a.id === id);
      return (
        state: Readonly<Record<string, number>>,
      ): IAutoMovieTransform => {
        const projected: IAutoMovieAffordance | undefined = site?.call(
          carrier.prop,
          id,
          state,
        );
        if (projected?.id === id) return projected.frame;
        return carrier.prop.articulate!(state).affordances[slot]!.frame;
      };
    }
    const handlePosed: ReturnType<typeof preparePosed> = preparePosed(
      control.handle,
    );
    const swingPosed: ReturnType<typeof preparePosed> = preparePosed(
      swing.id,
    );
    function heading(d: IAutoMovieVector3): number {
      return (Math.atan2(d.x, d.z) * 180) / Math.PI;
    }
    function elevation(d: IAutoMovieVector3): number {
      return (Math.atan2(d.y, Math.hypot(d.x, d.z)) * 180) / Math.PI;
    }
    function from(
      state: Readonly<Record<string, number>>,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        handlePosed(state).translation,
        swingPosed(state).translation,
      );
    }

    // The rest line, the handle's radius and the articulations' senses
    // are read from the model's own posing.
    const rest: IAutoMovieVector3 = from({});
    const radius: number = AutoMovieEngineVector3.length(rest);
    const restHeading: number = heading(rest);
    const restElevation: number = elevation(rest);
    const swingSign: number =
      Math.sign(heading(from({ [swing.id]: 10 })) - restHeading) || 1;
    const liftSign: number =
      Math.sign(elevation(from({ [lift.id]: 10 })) - restElevation) || 1;
    const restSwing: IAutoMovieTransform = swingPosed({});
    function aim(t: number): IAutoMovieVector3 {
      const u: number = t / duration;
      const stride: number = aborted
        ? leading(u) - trailing(u)
        : (leading(u) + trailing(u)) / 2;
      const hand: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        {
          x: hips.x + cross * (aborted ? 0.48 : 1) * stride,
          y: hips.y - size * SAIL_CROUCH_HEIGHT_SHARE * gathering(u),
          z: hips.z,
        },
        offset,
      );
      // Read in the hull's own model frame from the model's posing alone,
      // so the drive never reads the prop it is driving.
      const joint: IAutoMovieTransform =
        parent === undefined
          ? restSwing
          : swingPosed({ [parent.articulation]: parent.travel(t) });
      const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          restSwing.rotation,
          AutoMovieEngineQuaternion.inverse(joint.rotation),
        ),
        AutoMovieEngineVector3.subtract(hand, joint.translation),
      );
      const level: number = radius ** 2 - d.x ** 2 - d.z ** 2;
      return level > d.y ** 2 ? { ...d, y: Math.sqrt(level) } : d;
    }
    drives.push(
      {
        prop: hull.id,
        articulation: swing.id,
        start: 0,
        end: 1,
        travel: (t: number): number =>
          swingSign *
          AutoMovieEngineMath.wrapDegrees(heading(aim(t)) - restHeading),
      },
      {
        prop: hull.id,
        articulation: lift.id,
        start: 0,
        end: 1,
        travel: (t: number): number =>
          liftSign * (elevation(aim(t)) - restElevation),
      },
    );
  }
  const preparedSailPlan: IAutoMovieMotionHumanActionPlan = prepareAquaticSailPosture({
    duration,
    contacts,
    drives,
    leadStart,
    leadEnd,
    aborted,
    trailStart,
    trailEnd,
    deck,
    upright,
    body,
    initialSide,
    helm,
    hull,
    lead,
    trail,
    leadPulse: prepareSwing(leadStart, leadEnd),
    trailPulse: prepareSwing(trailStart, trailEnd),
    cross,
    clearance,
    hips,
    hipsAt,
    context,
    plants,
    legsAt,
    controls,
    carrier,
    shouldersAt,
  });

  // Each controlled arm reaches its handle by the helm-in instant and holds
  // it from there on the law's own seeded goal (`held`).
  return held(
    body,
    preparedSailPlan,
    controls.map(
      (control: IAquaticSailControl): AutoMovieHumanSide =>
        control.side,
    ),
    [
      ...preparedSailPlan.events
        .filter(
          (event: IAutoMovieMotionEvent): boolean =>
            event.time >= SAIL_HELM_ENTRY_SHARE * duration,
        )
        .map((event: IAutoMovieMotionEvent): number => event.time)
        .sort((a: number, b: number): number => a - b)
        .filter(
          (value: number, at: number, list: readonly number[]): boolean =>
            at === 0 || list[at - 1] !== value,
        ),
    ],
  );
}

/**
 * The plan whose controlled arms reach their handles by the first instant
 * and hold them from there, the whole arm the law's own in closed form.
 *
 * The hold: from the first instant on, the law's own key-instant hold
 * (`AquaticHeld`), fitted at the tack's instants (helm-in, each foot's lift
 * and plant, the settle, the end).
 *
 * The reach: before the first instant the hand is on no handle, so nothing
 * asks its path to be straight. Each arm joint moves from the arm the law's
 * key holds to the arm the first seed places, on the law's helm-in easing
 * (`AquaticCrew.prepareSpan`), blended the way the joint moves
 * (`blendHumanJointBetween`: the shoulder inside its swing-twist range, the
 * elbow and the wrist angle by angle), so the reach ends on the hold's arm
 * exactly and no goal is fitted on the way. The reach's start and middle are
 * read against the body with the hold's instants (`AquaticHeld.clear`).
 */
function held(
  body: AquaticPostureContext["body"],
  preparedSailPlan: IAutoMovieMotionHumanActionPlan,
  sides: readonly AutoMovieHumanSide[],
  instants: readonly number[],
): IAutoMovieMotionHumanActionPlan {
  if (sides.length === 0 || instants.length === 0) return preparedSailPlan;
  const hold: IAquaticHeldHeld = aquaticHeldPrepare({
    body,
    posture: (t: number): IAutoMovieMotionHumanPosture => preparedSailPlan.posture(t),
    sides,
    instants,
  });

  // Each reaching joint's blend from the key's arm to the arm the first
  // seed places.
  const ready: number = instants[0]!;
  const opening: IAutoMovieMotionHumanPosture = preparedSailPlan.posture(0);
  const resolve = prepareResolveHumanPosture(body);
  const arrived: IAutoMoviePose = resolve(
    aquaticHeldSeeded(preparedSailPlan.posture(ready), hold.seeds(ready)),
  ).pose;
  const restOf: ReturnType<typeof aquaticPosturePrepareRest> =
    aquaticPosturePrepareRest(body, opening);
  const left: IReach | undefined = sides.includes("left")
    ? prepareReach(
        body,
        "left",
        restOf("left"),
        prepareHumanArmAnglesAngles("left")(arrived),
      )
    : undefined;
  const right: IReach | undefined = sides.includes("right")
    ? prepareReach(
        body,
        "right",
        restOf("right"),
        prepareHumanArmAnglesAngles("right")(arrived),
      )
    : undefined;
  const reaching: ReturnType<typeof aquaticCrewPrepareSpan> =
    aquaticCrewPrepareSpan(0, ready);
  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const read: IAutoMovieMotionHumanActionPlan.Read =
      channels === undefined
        ? preparedSailPlan.posture
        : (preparedSailPlan.preparePosture?.(channels) ?? preparedSailPlan.posture);
    const reachLeft: boolean =
      left !== undefined &&
      (channels === undefined || channels.includes("leftArm"));
    const reachRight: boolean =
      right !== undefined &&
      (channels === undefined || channels.includes("rightArm"));
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      t = Math.max(0, Math.min(preparedSailPlan.end, t));
      if (t >= ready) return aquaticHeldSeeded(posture, hold.seeds(t));
      const ratio: number = reaching(t);
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      if (reachLeft) left!.write(joints, ratio);
      if (reachRight) right!.write(joints, ratio);
      // The reaching arms' goals leave the others in their order.
      const goals: IAutoMovieMotionHumanPosture["limbs"] = (() => {
        if (reachLeft && reachRight) {
          const { leftArm: _l, rightArm: _r, ...kept } = posture.limbs;
          return kept;
        }
        if (reachLeft) {
          const { leftArm: _l, ...kept } = posture.limbs;
          return kept;
        }
        if (reachRight) {
          const { rightArm: _r, ...kept } = posture.limbs;
          return kept;
        }
        return { ...posture.limbs };
      })();
      return { ...posture, joints, limbs: goals };
    };
  }
  const out: IAutoMovieMotionHumanActionPlan = {
    ...preparedSailPlan,
    posture: preparePosture(),
    preparePosture,
  };
  hold.clear(
    [
      ...[0, ready / 2].map(
        (t: number): IAquaticHeldReading => ({
          time: t,
          pose: resolve(out.posture(t)).pose,
        }),
      ),
      ...hold.readings,
    ],
    "place the control's handle, or the sailor, so the holding arm clears the body",
  );
  return out;
}

/**
 * One arm's reaching joints, each blended from the key's arm to the arm the
 * first seed places.
 */
interface IReach {
  /**
   * Write the arm's joints at a ratio of the reach.
   */
  write(joints: IAutoMovieMotionHumanPosture["joints"], ratio: number): void;
}

/**
 * Prepare one arm's reach from the arm the key holds to the arm the first
 * seed places.
 */
function prepareReach(
  body: AquaticPostureContext["body"],
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmAngles.IAngles,
  to: IAutoMovieMotionHumanArmAngles.IAngles,
): IReach {
  const left: boolean = side === "left";
  const upper = prepareBlendHumanJointBetween(
    body,
    left ? "leftUpperArm" : "rightUpperArm",
  )(from.upper, to.upper);
  const lower = prepareBlendHumanJointBetween(
    body,
    left ? "leftLowerArm" : "rightLowerArm",
  )(from.lower, to.lower);
  const hand = prepareBlendHumanJointBetween(
    body,
    left ? "leftHand" : "rightHand",
  )(from.hand, to.hand);
  return {
    write: (joints, ratio): void => {
      if (left) {
        joints.leftUpperArm = [...upper(ratio)];
        joints.leftLowerArm = [...lower(ratio)];
        joints.leftHand = [...hand(ratio)];
      } else {
        joints.rightUpperArm = [...upper(ratio)];
        joints.rightLowerArm = [...lower(ratio)];
        joints.rightHand = [...hand(ratio)];
      }
    },
  };
}

/**
 * An ankle's clearance pulse between release and replant.
 */
function prepareSwing(start: number, end: number): (u: number) => number {
  const span: ReturnType<typeof aquaticCrewPrepareSpan> =
    aquaticCrewPrepareSpan(start, end);
  return (u: number): number => Math.sin(Math.PI * span(u)) ** 2;
}

/**
 * Close-hauled mainsail trim of a small dinghy, degrees of boom travel off
 * the centreline. A provisional staging value: upwind the boom is sheeted to
 * within a few degrees of the quarter, ahead of the transom corner.
 */
const CLOSE_HAULED: number = 12;

/**
 * The tiller hand's point ahead of the pelvis, over stature: provisional.
 * The hand holds the extension beside the pelvis. An extension hinged
 * behind a forward-facing helm reaches no farther forward than the hips
 * (the stock dinghy's grip span ends 0.70 m from a joint 0.74 m behind the
 * helm's pelvis), so a point ahead of the chest pulls its grip in behind the
 * hips, where the fist round it meets the body.
 */
const HAND_FORE: number = 0;

/**
 * The tiller hand's point above the pelvis, over stature: provisional, at
 * the hip, where the arm hangs beside the crouched trunk.
 */
const HAND_UP: number = 0.03;

/**
 * The tiller hand's point to its own side of the pelvis, over stature:
 * provisional, outside the hip, so the extension passes beside the body.
 */
const HAND_SIDE: number = 0.14;
