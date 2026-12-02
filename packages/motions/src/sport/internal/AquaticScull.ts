import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone, AutoMovieMotionHumanChannel, IAutoMovieAffordance, IAutoMovieHumanLimbGoal, IAutoMovieMotionEvent, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanAquatic, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanEvaluation, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPropReader, IAutoMovieMotionPropDrive, IAutoMoviePose, IAutoMovieQuaternion, IAutoMovieResolvedBones, IAutoMovieTransform, IAutoMovieVector3, IAutoMovieMotionHumanBend } from "@automovie/interface";

import { prepareHumanBendTrunk } from "../../compose/internal/prepareHumanBendTrunk";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";

import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { seated } from "../../everyday/internal/seated";
import { sitPlace } from "../../everyday/internal/sitPlace";
import { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { precisionStrokePeak } from "../../lexicon/internal/precisionStrokePeak";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AquaticCrew } from "./AquaticCrew";
import { AquaticPosture } from "./AquaticPosture";
import { AquaticProp } from "./AquaticProp";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { HUMAN_CHANNEL_ORDER } from "../../compose/internal/HUMAN_CHANNEL_ORDER";

/*
 * A rower at a named racing-shell station. The rower's cycle drives its actual
 * oar swivels, dips and seat carriage. Crew phase is an authored film offset.
 * The hull's rigid trajectory stays with the placed scene prop.
 */
export namespace AquaticScull {
  /*
   * Lay three repeated cycles for one person on their own traveling seat, with
   * anatomically bound handles and footplates. The sequence landmarks use
   * Cuijpers et al. at 26 strokes a minute (doi:10.1111/sms.12800, corrected by
   * doi:10.1111/sms.13507). Oar angles are authored for the shot. These are
   * the stroke's goals, its arms not yet traced (`plan` traces them), read
   * alone by a check of the stroke's pose at an instant.
   * Parameter context: The action's context.
   * Parameter station: The rower's station.
   * Returns: The goal plan and the pace its trajectory is admitted against.
   */
  export function goals(
    context: AquaticPosture.Context,
    station: IAutoMovieMotionHumanAquatic.Station,
  ): IGoals {
    const { body, entry, params, offset: start } = context;
    if (params.support === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "support",
        value: null,
        feasible: null,
        reason: "a racing crew station needs its moving shell",
        fix: "name the shell subject in support",
      });
    const prop: IAutoMovieMotionHumanPropReader = context.prop(params.support);
    if (prop.prop.articulate === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "support",
        value: prop.prop.subject,
        reason: "a racing crew station needs a posed seat and sculls",
        fix: "register an articulated shell with the station contacts",
      });
    const subject: string = prop.prop.subject;
    const seatName: string = `${station}Seat`;
    const slideName: string = `${station}Slide`;
    const entered: Readonly<Record<string, number>> = { [slideName]: 0 };
    // The station's contacts at a moment: the seat, both foot plates and both
    // handles, read from one placement of the shell.
    const stationAt: ReturnType<typeof AquaticProp.prepareContacts> =
      AquaticProp.prepareContacts(prop, [
        { id: seatName, kind: "seat" },
        { id: `${station}LeftFoot`, kind: "surface" },
        { id: `${station}RightFoot`, kind: "surface" },
        { id: `${station}LeftHandle`, kind: "handle" },
        { id: `${station}RightHandle`, kind: "handle" },
      ]);
    // One named contact of the entered shell, for the checks made once.
    function enteredAt(
      id: string,
      kind: IAutoMovieAffordance["kind"],
    ): AquaticProp.IContact {
      return AquaticProp.prepareContacts(prop, [{ id, kind }])(
        start,
        entered,
      )[0]!;
    }
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(entry.posture);
    const stretchers: Readonly<
      Record<AutoMovieHumanSide, ReturnType<typeof prepareStretcher>>
    > = {
      left: prepareStretcher(context, "left"),
      right: prepareStretcher(context, "right"),
    };
    const seat: AquaticProp.IContact = enteredAt(seatName, "seat");
    const slide: AquaticProp.IContact = enteredAt(slideName, "slider");
    const travel: number = admitRail(
      context,
      station,
      seat,
      slide,
      (side: AutoMovieHumanSide): IStretcherGoal =>
        stretchers[side](
          enteredAt(
            side === "left" ? `${station}LeftFoot` : `${station}RightFoot`,
            "surface",
          ).world,
        ),
    );
    const oars = SIDES.flatMap(([, title]) => {
      const sweep: string = `${station}${title}Sweep`;
      const dip: string = `${station}${title}Dip`;
      const lock: IAutoMovieAffordance = enteredAt(sweep, "wheel").affordance;
      const tip: IAutoMovieAffordance = enteredAt(
        `${station}${title}BladeTip`,
        "surface",
      ).affordance;
      enteredAt(dip, "hinge");
      enteredAt(`${station}${title}Handle`, "handle");
      // Start at the hull's reference waterline. Derive each angle from its
      // own lock elevation so the two visible blades can work at equal depth.
      const arm: number = AutoMovieEngineVector3.distance(
        lock.frame.translation,
        tip.frame.translation,
      );
      const immersion: number = (lock.frame.translation.y + 0.01) / arm;
      if (immersion <= 0 || immersion >= 1)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "station",
          value: station,
          reason: "the scull cannot reach the hull's reference waterline",
          fix: "supply an oarlock and blade tip with reachable immersed travel",
        });
      const atWater: number = (-Math.asin(immersion) * 180) / Math.PI;
      // The handles cross at the middle of the stroke, the left over the
      // right on its higher lock and slightly ahead, away from the body, on
      // the drive and the recovery alike (left over right, left hand leading:
      // Nolte, Rowing Faster, 2nd ed., 2011, sculling technique): the left
      // scull keeps `LEAD` of the stroke back and the right scull advances
      // by the same share. Both meet the same catch and finish.
      const lead: number = title === "Left" ? LEAD : -LEAD;
      // The left hand rides above the right. On the drive its blade dips
      // farther, and on recovery the right blade lifts farther. The left
      // blade can rise throughout recovery even while its handle leads.
      const cross: number = title === "Left" ? -CROSS : 0;
      const feather: number = title === "Left" ? 3.5 : 4.5;
      return [
        [
          sweep,
          (drive: number): number =>
            35 - 56 * (drive - lead * Math.sin(Math.PI * drive)),
        ] as const,
        [
          dip,
          (drive: number, lift: number): number => {
            const crossed: number = cross * Math.sin(Math.PI * drive);
            return (
              atWater +
              (lift === 0
                ? crossed
                : Math.max(RECOVERY_DIP * lift, crossed + feather * lift))
            );
          },
        ] as const,
      ];
    });
    const offset: number = (params.ratio ?? 0) % 1;
    const duration: number = 3 * PERIOD;
    // The seat rides with the legs; the oars with the handle.
    const parts = [
      [slideName, (phase: IStroke): number => phase.legs * travel],
      ...oars.map(
        ([articulation, value]) =>
          [
            articulation,
            (phase: IStroke): number => value(phase.drive, phase.lift),
          ] as const,
      ),
    ] as const;
    const drives: IAutoMovieMotionPropDrive[] = parts.map(
      ([articulation, value]): IAutoMovieMotionPropDrive => ({
        prop: subject,
        articulation,
        start: 0,
        end: 1,
        travel: (t: number): number => value(phaseAt(t)),
      }),
    );
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      AquaticCrew.bear(subject, "seat", "seat", 0, 1),
      ...SIDES.flatMap(([side]): IAutoMovieMotionHumanContactWindow[] => [
        // The ball bears on the stretcher (`stretcher`), which the slip and
        // lift audits read, while the heel turns about it.
        {
          ...AquaticCrew.bear(subject, `${side}Foot`, "plant", 0, 1),
          socket: "ball",
        },
        {
          part: `${side}Hand`,
          kind: "grip",
          start: 0,
          end: 1,
          support: { kind: "prop", subject, carries: false },
        },
      ]),
    ];
    const events: IAutoMovieMotionEvent[] = [];
    for (let cycle: number = 0; cycle <= 3; ++cycle)
      for (const [name, mark] of [
        ["catch", 0],
        ["extract", EXTRACTION],
        ["clear", EXTRACTION + 0.11],
      ] as const) {
        const ratio: number = (cycle + mark - offset) / 3;
        if (ratio >= 0 && ratio < 1)
          events.push({ name: `${name}${cycle + 1}`, ratio: ratio });
      }
    events.push({ name: "relax", ratio: 1 });
    // The articulations the stroke's phase drives, by their ids.
    function driven(phase: IStroke): Record<string, number> {
      const articulation: Record<string, number> = {};
      for (const [id, value] of parts) articulation[id] = value(phase);
      return articulation;
    }
    const handGrips: Record<AutoMovieHumanSide, AquaticProp.IGrip> = {
      left: AquaticProp.prepareGrip(body, "left"),
      right: AquaticProp.prepareGrip(body, "right"),
    };
    // The hands wrap the inboard line with the thumbs toward the blade.
    // Reverse the handle frame around its approach and take each hand's
    // natural roll around the shaft. Both turns leave the round contact on
    // the same line. The grip reader expresses its freedom in hand-rest axes.
    const reverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: -1, z: 0 }, 180);
    const roll = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 1,
      y: 0,
      z: 0,
    });
    const handTurns: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
      left: AutoMovieEngineQuaternion.multiply(reverse, roll(-120)),
      right: AutoMovieEngineQuaternion.multiply(reverse, roll(120)),
    };
    function shaped(
      t: number,
      phase: IStroke,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture {
      const { legs, trunk, arms, lift }: IStroke = phase;
      const live: AquaticProp.IContact[] = stationAt(start + t, driven(phase));
      const seat: AquaticProp.IContact = live[0]!;
      const plateLeft: AquaticProp.IContact = live[1]!;
      const plateRight: AquaticProp.IContact = live[2]!;
      const handleLeft: AquaticProp.IContact = live[3]!;
      const handleRight: AquaticProp.IContact = live[4]!;
      // The trunk swings from its catch lean forward through vertical to its
      // layback at the finish, where a sculler sits back past the drawn-in
      // hands (`LAYBACK`; Kleshnev, The Biomechanics of Rowing, 2016).
      const lean: number = 29 - (29 + LAYBACK) * trunk + 4 * lift;
      const shape: IAutoMovieMotionHumanPosture = keyed(
        ExerciseKey.from(
          body,
          {
            spine: [lean * 0.6, 0, 0],
            chest: [lean * 0.4, 0, 0],
            neck: -lean * 0.4,
          },
          {
            hip: 79 - 22 * legs,
            knee: 113 - 94 * legs,
            shoulder: 72 - 63 * arms,
            raise: 29,
            elbow: 14 + 84 * arms,
          },
        ),
      );
      const posture: IAutoMovieMotionHumanPosture = {
        ...shape,
        ...humanPostureHeadingAngles(seat.world.rotation),
      };
      posture.root = seated.root(body, seatPoint(seat), posture);
      // The elbow searches are prepared on this trunk only when an arm goal
      // is read. Once its arms are traced, the plan's display asks for every
      // channel but the arms, so a displayed frame searches no elbow.
      const trunkOnly: IAutoMovieMotionHumanPosture = {
        ...posture,
        limbs: { ...posture.limbs },
      };
      const shoulders: IAutoMovieMotionHumanBend.ITrunk | undefined =
        channels === undefined ||
        channels.includes("leftArm") ||
        channels.includes("rightArm")
          ? prepareHumanBendTrunk(body, trunkOnly)
          : undefined;
      function leg(
        side: AutoMovieHumanSide,
        plate: AquaticProp.IContact,
      ): IAutoMovieHumanLimbGoal {
        const foot = stretchers[side](plate.world);
        return {
          ...AutoMovieMotionHumanLeg.goal(body, posture, side, foot, false),
          contact: foot.contact,
        };
      }
      function arm(
        side: AutoMovieHumanSide,
        handle: AquaticProp.IContact,
      ): IAutoMovieHumanLimbGoal {
        const grip: AquaticProp.IContact["world"] = handle.world;
        const held = handGrips[side].wrist({
          translation: grip.translation,
          rotation: AutoMovieEngineQuaternion.multiply(
            grip.rotation,
            handTurns[side],
          ),
        });
        return {
          ...held,
          bend: AutoMovieMotionHumanBend.solve({
            body,
            posture: trunkOnly,
            trunk: shoulders,
            side,
            point: held.point,
            rotation: held.rotation,
          }),
          elbow: "placed",
        };
      }
      if (channels === undefined || channels.includes("leftLeg"))
        posture.limbs.leftLeg = leg("left", plateLeft);
      if (channels === undefined || channels.includes("leftArm"))
        posture.limbs.leftArm = arm("left", handleLeft);
      if (channels === undefined || channels.includes("rightLeg"))
        posture.limbs.rightLeg = leg("right", plateRight);
      if (channels === undefined || channels.includes("rightArm"))
        posture.limbs.rightArm = arm("right", handleRight);
      return posture;
    }

    // Each segment moves the handle by what it carries the shoulders along
    // the handle's own line, read on this shell and body: the legs by the
    // seat's slide, the trunk by its swing, the arms the rest.
    function still(drive: number, legs: number, trunk: number): IStroke {
      return { drive, legs, trunk, arms: 0, lift: 0 };
    }
    function grips(drive: number): IAutoMovieVector3 {
      const live: AquaticProp.IContact[] = stationAt(
        start,
        driven(still(drive, 0, 0)),
      );
      return AutoMovieEngineVector3.lerp(
        live[3]!.world.translation,
        live[4]!.world.translation,
        0.5,
      );
    }
    const shoulderBones: readonly AutoMovieHumanoidBone[] = [
      "leftUpperArm",
      "rightUpperArm",
    ];
    function shoulders(legs: number, trunk: number): IAutoMovieVector3 {
      const bones: IAutoMovieResolvedBones = poseBones(
        body,
        resolveHumanPosture(
          body,
          shaped(0, still(0, legs, trunk), ["leftLeg", "rightLeg"]),
        ).pose,
        shoulderBones,
      );
      return AutoMovieEngineVector3.lerp(
        bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
        0.5,
      );
    }
    const handle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      grips(1),
      grips(0),
    );
    const reach: number = AutoMovieEngineVector3.length(handle);
    function carried(from: IAutoMovieVector3, to: IAutoMovieVector3): number {
      return Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(to, from),
          handle,
        ) /
          (reach * reach),
      );
    }
    const opened: IAutoMovieVector3 = shoulders(0, 0);
    const pushed: IAutoMovieVector3 = shoulders(1, 0);
    const legShare: number = carried(opened, pushed);
    const trunkShare: number = carried(pushed, shoulders(1, 1));
    const whole: number = Math.max(1, legShare + trunkShare);
    const shares: Readonly<Record<Segment, number>> = {
      legs: legShare / whole,
      trunk: trunkShare / whole,
      arms: 1 - (legShare + trunkShare) / whole,
    };
    // The oar sweeps an arc, so the handle's way along its line is no
    // linear share of the sweep: the stroke's share of that way is turned
    // back into the sweep on the shell's own handle, read on a table of it.
    const origin: IAutoMovieVector3 = grips(0);
    const sweepOf: (ratio: number) => number = prepareSweep(
      Array.from({ length: ARC + 1 }, (_: unknown, i: number): number =>
        carried(origin, grips(i / ARC)),
      ),
    );
    const strokeAt: ReturnType<typeof prepareStroke> = prepareStroke(shares);
    function phaseAt(t: number): IStroke {
      const phase: IStroke = strokeAt(t / PERIOD + offset);
      return { ...phase, drive: sweepOf(phase.drive) };
    }

    const written: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      contacts,
      drives,
      events,
      posture(
        t: number,
        channels?: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanPosture {
        t = Math.max(0, Math.min(duration, t));
        return shaped(t, phaseAt(t), channels);
      },
    };

    // The strokes' own pace, the handles' fastest speed
    // (precisionStrokePeak), which the arms' one admitted trajectory over the
    // handles (`plan`) is held to.
    const fastest: number = precisionStrokePeak.paired(duration, (t) => {
      const live: AquaticProp.IContact[] = stationAt(
        start + t,
        driven(phaseAt(t)),
      );
      return [
        handGrips.left.wrist(live[3]!.world).point,
        handGrips.right.wrist(live[4]!.world).point,
      ];
    });
    return { plan: written, pace: fastest };
  }

  /*
   * Lay the stroke's arms on its goals (`goals`) as one admitted trajectory over
   * one stroke period, which every stroke replays at its phase.
   * Parameter context: The action's context.
   * Parameter station: The rower's station.
   * Returns: The traced plan.
   */
  export function plan(
    context: AquaticPosture.Context,
    station: IAutoMovieMotionHumanAquatic.Station,
  ): IAutoMovieMotionHumanActionPlan {
    // Both hands follow their handles from the first instant through the
    // period as one admitted trajectory of the two arms (trajectoryArmGoal), not a
    // fit of each arm afresh at every second, where the forearm went into the
    // trunk at the finish and the fit turned the forearm half a turn as the
    // handles swept: the hold fitted instant by instant on the branch and
    // swivel the instant before chose, clear of the body, at the strokes' own
    // pace.
    const { plan: laid, pace: fastest }: IGoals = goals(context, station);
    // The strokes repeat. The stroke's phase wraps every `PERIOD` (`stroke`),
    // and the seat, handles and stretchers all ride the shell, so the arms'
    // joints repeat with it wherever the shell goes. One period is traced,
    // and every second plays it at the period's own phase, as a linearly
    // looped clip is prepared once and sampled at its wrapped time (Godot
    // 7c97c29, scene/animation/animation_blend_tree.cpp,
    // AnimationNodeAnimation::_process, LOOP_LINEAR: `Math::fposmod(time,
    // length)`).
    const once: IAutoMovieMotionHumanActionPlan = {
      ...laid,
      end: PERIOD,
      events: laid.events.flatMap(
        (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent[] => {
          const time: number = event.ratio * laid.end;
          return time <= PERIOD
            ? [{ ...event, ratio: time / PERIOD }]
            : [];
        },
      ),
    };
    function pace(): number {
      return fastest;
    }
    // The hands hold their handles from the first instant, so each arm's
    // trajectory starts on its own hold there, as the seated stroke shows it, not
    // on the entered arm: a standing entry's hanging arm swept to the handle
    // at that instant passes through the seated thighs.
    const first: IAutoMoviePose = resolveHumanPosture(
      context.body,
      once.posture(0),
    ).pose;
    const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
      context,
      plan: once,
      side: "left",
      rest: humanArmAnglesAngles(first, "left"),
      span: { start: 0, ready: 0, relax: PERIOD, end: PERIOD },
      pace,
      with: [
        {
          side: "right",
          rest: humanArmAnglesAngles(first, "right"),
        },
      ],
    });
    // The body is the law's own at the second; the arms, which the law then
    // leaves unread, are the traced period's at the wrapped second.
    const body: readonly AutoMovieMotionHumanChannel[] =
      HUMAN_CHANNEL_ORDER.filter(
        (channel: AutoMovieMotionHumanChannel): boolean =>
          channel !== "leftArm" && channel !== "rightArm",
      );
    // The joints a traced arm writes, by bone.
    const armBones: readonly AutoMovieHumanoidBone[] = (
      Object.keys(AutoMovieEngineBoneIndex) as AutoMovieHumanoidBone[]
    ).filter((bone: AutoMovieHumanoidBone): boolean => ARM_BONE.test(bone));
    return {
      ...laid,
      ...(traced.follows === undefined ? {} : { follows: traced.follows }),
      goals: laid,
      prepare(): void {
        traced.prepare?.();
      },
      posture(
        t: number,
        channels?: readonly AutoMovieMotionHumanChannel[],
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanPosture {
        t = Math.max(0, Math.min(laid.end, t));
        const shown: IAutoMovieMotionHumanPosture = laid.posture(
          t,
          channels === undefined
            ? body
            : channels.filter((channel) => body.includes(channel)),
        );
        if (
          channels !== undefined &&
          !channels.includes("leftArm") &&
          !channels.includes("rightArm")
        )
          return shown;
        const played: IAutoMovieMotionHumanPosture = traced.posture(
          t - PERIOD * Math.floor(t / PERIOD),
          undefined,
          projection,
          evaluation,
        );
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...shown.joints,
        };
        for (const bone of armBones) {
          const angles: readonly [number, number, number] | undefined =
            played.joints[bone];
          if (angles !== undefined) joints[bone] = angles;
        }
        const {
          leftArm: _leftArm,
          rightArm: _rightArm,
          ...limbs
        }: IAutoMovieMotionHumanPosture["limbs"] = shown.limbs;
        return { ...shown, joints, limbs };
      },
    };
  }

  /*
   * The stroke before its arms are traced (`goals`).
   */
  export interface IGoals {
    /*
     * The plan whose posture writes each arm's goal on its handle.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The handles' fastest speed over the plan, metres a second: the pace the
     * arms' trajectory is admitted against (`precisionStrokePeak`).
     */
    pace: number;
  }
}

const PERIOD: number = 60 / 26;

/*
 * The samples of the handle's way over its sweep.
 */
const ARC: number = 64;

/*
 * The joints a traced arm writes: its chain and its hand's digits
 * (`AutoMovieMotionHumanArmPlayed.written`).
 */
const ARM_BONE: RegExp =
  /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;

/*
 * Find the first crossing of a positive share on the projected arc. Only a new
 * maximum can be that crossing, so search the increasing maxima and interpolate
 * from the previous sample on the original arc, even when it doubles back.
 */
function prepareSweep(along: readonly number[]): (ratio: number) => number {
  const segments: number = along.length - 1;
  const indices: number[] = [];
  let highest: number = 0;
  for (let i: number = 1; i <= segments; ++i) {
    const value: number = along[i]!;
    if (value > highest) {
      highest = value;
      indices.push(i);
    }
  }
  return (ratio: number): number => {
    if (ratio <= 0) return 0;
    if (!(ratio <= highest)) return 1;
    let first: number = 0;
    let last: number = indices.length - 1;
    while (first < last) {
      const middle: number = (first + last) >>> 1;
      if (along[indices[middle]!]! >= ratio) last = middle;
      else first = middle + 1;
    }
    const i: number = indices[first]!;
    const low: number = along[i - 1]!;
    const span: number = along[i]! - low;
    return (i - 1 + (span > 0 ? (ratio - low) / span : 1)) / segments;
  };
}

/*
 * The opposite shares of the stroke that separate the handles where they
 * cross, with the left handle ahead (provisional).
 */
const LEAD: number = 0.09;

/*
 * The extra dip of the left blade on the drive where the handles cross,
 * degrees: its handle rises above the right (provisional).
 */
const CROSS: number = 6;

/*
 * The minimum lift from the catch angle at full recovery, degrees. The
 * recovering blade rises out of the water even where the hands cross.
 */
const RECOVERY_DIP: number = 0.4;

/*
 * The trunk's lean back past vertical at the finish, degrees (provisional): a
 * deeper layback carries the shoulders back past the drawn-in arms, the upper
 * arm into the trunk.
 */
const LAYBACK: number = 13;
const EXTRACTION: number = 0.44;
const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * One complete periodic drive with lift and an unloaded return, its segments
 * in sequence: the drive opens the legs, then swings the trunk, then draws the
 * arms; the recovery reverses it, the hands away first, then the body over,
 * then the slide, so the hands are past the knees before the knees rise. The
 * order and the overlap of the segments are the rowing technique's (Soper &
 * Hume 2004, doi:10.2165/00007256-200434120-00003; Kleshnev, The Biomechanics
 * of Rowing, 2016, on the legs-trunk overlap of the rowing styles); the windows
 * are provisional. The handle travels each segment's share of its way, the
 * share the segment carries the shoulders along it on the actual shell.
 */
function prepareStroke(
  shares: Readonly<Record<Segment, number>>,
): (total: number) => IStroke {
  const blend: ReturnType<typeof prepareBlend> = prepareBlend(shares);
  const driving: Readonly<Record<Segment, (ratio: number) => number>> = {
    legs: prepareProgress(DRIVE.legs),
    trunk: prepareProgress(DRIVE.trunk),
    arms: prepareProgress(DRIVE.arms),
  };
  const recovering: Readonly<Record<Segment, (ratio: number) => number>> = {
    legs: prepareProgress(RECOVERY.legs),
    trunk: prepareProgress(RECOVERY.trunk),
    arms: prepareProgress(RECOVERY.arms),
  };
  return (total: number): IStroke => {
    const cycle: number = total - Math.floor(total);
    if (cycle <= EXTRACTION) {
      const drive: number = cycle / EXTRACTION;
      return blend(
        driving.legs(drive),
        driving.trunk(drive),
        driving.arms(drive),
        0,
      );
    }
    const recovery: number = (cycle - EXTRACTION) / (1 - EXTRACTION);
    // The blade is lifted clear as the hands go away and comes down to the
    // water with the slide, so the hands rise again over the rising knees.
    return blend(
      1 - recovering.legs(recovery),
      1 - recovering.trunk(recovery),
      1 - recovering.arms(recovery),
      recovering.arms(recovery) * (1 - recovering.legs(recovery)),
    );
  };
}

/*
 * A segment's minimum-jerk progress over its window of a phase.
 */
function prepareProgress({
  start,
  end,
}: IWindow): (ratio: number) => number {
  return (ratio: number): number =>
    AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (ratio - start) / (end - start))),
    );
}

/*
 * A segment's window of a phase, ratios of it, `start` in and `end` out.
 */
interface IWindow {
  start: number;
  end: number;
}

/*
 * The stroke from its segments: the handle travels the segments' shares of it.
 */
function prepareBlend(
  shares: Readonly<Record<Segment, number>>,
): (legs: number, trunk: number, arms: number, lift: number) => IStroke {
  return (legs: number, trunk: number, arms: number, lift: number): IStroke => ({
    drive: shares.legs * legs + shares.trunk * trunk + shares.arms * arms,
    legs,
    trunk,
    arms,
    lift,
  });
}

/*
 * Each segment's window of the drive, shares of it: the legs first, the trunk
 * swinging through the middle, and the arms straight until the legs are
 * nearly down, drawing only through the drive's last two-fifths
 * (provisional).
 */
const DRIVE: Readonly<Record<Segment, IWindow>> = {
  legs: { start: 0, end: 0.75 },
  trunk: { start: 0.2, end: 0.9 },
  arms: { start: 0.6, end: 1 },
};

/*
 * Each segment's window of the recovery, shares of it (provisional).
 */
const RECOVERY: Readonly<Record<Segment, IWindow>> = {
  arms: { start: 0, end: 0.4 },
  trunk: { start: 0.1, end: 0.6 },
  legs: { start: 0.43, end: 1 },
};

/*
 * The segments of a stroke.
 */
type Segment = "legs" | "trunk" | "arms";

/*
 * The anatomical seat socket bears in the middle of the moving seat surface.
 */
function seatPoint(seat: AquaticProp.IContact): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    seat.world.translation,
    AutoMovieEngineQuaternion.rotateVector(seat.world.rotation, {
      x: 0,
      y: 0,
      z: -(seat.affordance.depth ?? 0) / 2,
    }),
  );
}

/*
 * Turn the foot along the stretcher's toe-facing X axis and put its sole ball
 * on the plate.
 */
function prepareStretcher(
  { body }: AquaticPosture.Context,
  side: AutoMovieHumanSide,
): (plate: AquaticProp.IContact["world"]) => IStretcherGoal {
  const quarter: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    UP,
    90,
  );
  const ball: IAutoMovieVector3 = humanFootOffset(body, side, "ball");
  return (plate: AquaticProp.IContact["world"]): IStretcherGoal => {
    const rotation: IAutoMovieTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(plate.rotation, quarter);
    const contact: IAutoMovieVector3 = ball;
    return {
      rotation,
      contact,
      ankle: AutoMovieEngineVector3.subtract(
        plate.translation,
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
    };
  };
}

/*
 * Intersect both legs' reach along the actual modeled rail; stop short of knee
 * lock.
 */
function admitRail(
  context: AquaticPosture.Context,
  station: IAutoMovieMotionHumanAquatic.Station,
  seat: AquaticProp.IContact,
  slide: AquaticProp.IContact,
  stretcher: (side: AutoMovieHumanSide) => IStretcherGoal,
): number {
  const { body } = context;
  const heading = humanPostureHeadingAngles(seat.world.rotation);
  const root: IAutoMovieVector3 = seated.root(body, seatPoint(seat), heading);
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    slide.world.rotation,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  let travel: number = slide.affordance.travel ?? 0;
  for (const [side] of SIDES) {
    const foot = stretcher(side);
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(
        seat.world.rotation,
        body.rest[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftUpperLeg
            : AutoMovieEngineBoneIndex.rightUpperLeg
        ]!,
      ),
    );
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hip,
      foot.ankle,
    );
    const squared: number = AutoMovieEngineVector3.dot(from, from);
    const [near, far] = sitPlace.band(body, side);
    if (squared < near ** 2 || squared >= far ** 2)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "station",
        value: station,
        reason: `the ${side} leg cannot fit its foot stretcher at the catch`,
        fix: "choose a shell station with foot stretchers in the performer's seated reach",
      });
    const projected: number = AutoMovieEngineVector3.dot(from, along);
    travel = Math.min(
      travel,
      Math.sqrt(far ** 2 - squared + projected ** 2) - projected,
    );
  }
  return travel;
}

/*
 * The stroke cycle at one instant.
 */
interface IStroke {
  /*
   * The handle's progress: 0 at the catch, 1 at extraction, back to 0 over
   * recovery; its share of the handle's way from `stroke`, the oar's sweep
   * once the plan reads it on its shell.
   */
  drive: number;

  /*
   * The legs' and the seat's progress, the same way.
   */
  legs: number;

  /*
   * The trunk's swing, the same way.
   */
  trunk: number;

  /*
   * The arms' draw, the same way.
   */
  arms: number;

  /*
   * Blade lift out of the water over recovery, in [0, 1].
   */
  lift: number;
}

/*
 * A foot goal set on a stretcher plate.
 */
interface IStretcherGoal {
  /*
   * World ankle target, metres.
   */
  ankle: IAutoMovieVector3;

  /*
   * World foot rotation.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The sole ball offset in the foot frame, metres.
   */
  contact: IAutoMovieVector3;
}
