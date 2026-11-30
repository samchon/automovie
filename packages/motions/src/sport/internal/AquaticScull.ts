import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAquatic,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanArm } from "../../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanLeg } from "../../compose/internal/AutoMovieMotionHumanLeg";
import { courseArmGoal } from "../../compose/internal/courseArmGoal";
import { seated } from "../../everyday/internal/seated";
import { sitPlace } from "../../everyday/internal/sitPlace";
import { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { precisionStrokePeak } from "../../lexicon/internal/precisionStrokePeak";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AquaticCrew } from "./AquaticCrew";
import { AquaticPosture } from "./AquaticPosture";
import { AquaticProp } from "./AquaticProp";

/*
 * A rower at a named racing-shell station. The rower's cycle drives its actual
 * oar swivels, dips and seat carriage. Crew phase is an authored film offset.
 * The hull's rigid course stays with the placed scene prop.
 */
export namespace AquaticScull {
  /*
   * Lay three repeated cycles for one person on their own traveling seat, with
   * anatomically bound handles and footplates. The sequence landmarks use
   * Cuijpers et al. at 26 strokes a minute (doi:10.1111/sms.12800, corrected by
   * doi:10.1111/sms.13507). Oar angles are authored for the shot. These are
   * the stroke's goals, its arms not yet coursed (`plan` courses them), read
   * alone by a check of the stroke's pose at an instant.
   * Parameter context: The action's context.
   * Parameter station: The rower's station.
   * Returns: The goal plan and the pace its course is admitted against.
   */
  export function goals(
    context: AquaticPosture.Context,
    station: IAutoMovieMotionHumanAquatic.Station,
  ): IGoals {
    const { body, entry, params, start } = context;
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
    const carrier: AquaticProp.IContacts = AquaticProp.at(prop, start, {
      [slideName]: 0,
    });
    const seat: AquaticProp.IContact = carrier.require(seatName, "seat");
    const slide: AquaticProp.IContact = carrier.require(slideName, "slider");
    const travel: number = admitRail(context, station, carrier, seat, slide);
    const oars = SIDES.flatMap(([, title]) => {
      const sweep: string = `${station}${title}Sweep`;
      const dip: string = `${station}${title}Dip`;
      const lock: IAutoMovieAffordance = carrier.require(
        sweep,
        "wheel",
      ).affordance;
      const tip: IAutoMovieAffordance = carrier.require(
        `${station}${title}BladeTip`,
        "surface",
      ).affordance;
      carrier.require(dip, "hinge");
      carrier.require(`${station}${title}Handle`, "handle");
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
      // scull keeps `LEAD` of the stroke back where the handles cross, none
      // at the catch and the finish.
      const lead: number = title === "Left" ? LEAD : 0;
      // Over as well as ahead: where the handles cross, the left hand rides
      // just above the right, each scull's dip turned by `CROSS` so the left
      // handle rises and the right falls through the handles' overlap, none
      // at the catch and the finish.
      const cross: number = title === "Left" ? -CROSS : CROSS;
      return [
        [
          sweep,
          (drive: number): number =>
            35 - 62 * (drive - lead * Math.sin(Math.PI * drive)),
        ] as const,
        [
          dip,
          (drive: number, lift: number): number =>
            atWater + (cross - 2) * Math.sin(Math.PI * drive) + FEATHER * lift,
        ] as const,
      ];
    });
    const offset: number = (params.phase ?? 0) % 1;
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
        from: 0,
        to: 1,
        travel: (seconds: number): number => value(phaseAt(seconds)),
      }),
    );
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      AquaticCrew.bear(subject, "seat", "seat", 0, 1),
      ...SIDES.flatMap(([side]): IAutoMovieMotionHumanContactWindow[] => [
        AquaticCrew.bear(subject, `${side}Foot`, "plant", 0, 1),
        {
          part: `${side}Hand`,
          kind: "grip",
          from: 0,
          to: 1,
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
        const share: number = (cycle + mark - offset) / 3;
        if (share >= 0 && share < 1)
          events.push({ name: `${name}${cycle + 1}`, share });
      }
    events.push({ name: "relax", share: 1 });
    function contactsAt(
      seconds: number,
      phase: IStroke,
    ): AquaticProp.IContacts {
      return AquaticProp.at(
        prop,
        start + seconds,
        Object.fromEntries(parts.map(([id, value]) => [id, value(phase)])),
      );
    }
    function handleAt(live: AquaticProp.IContacts, title: "Left" | "Right") {
      return live.require(`${station}${title}Handle`, "handle").world;
    }
    const handGrips: Record<AutoMovieHumanSide, AquaticProp.IGrip> = {
      left: AquaticProp.prepareGrip(body, "left"),
      right: AquaticProp.prepareGrip(body, "right"),
    };
    function shaped(
      t: number,
      phase: IStroke,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture {
      const { legs, trunk, arms, lift }: IStroke = phase;
      const live: AquaticProp.IContacts = contactsAt(t, phase);
      const seat: AquaticProp.IContact = live.require(seatName, "seat");
      // The trunk swings from its catch lean forward through vertical to its
      // layback at the finish, where a sculler sits back past the drawn-in
      // hands (`LAYBACK`; Kleshnev, The Biomechanics of Rowing, 2016).
      const lean: number = 29 - (29 + LAYBACK) * trunk + 4 * lift;
      const shape: IAutoMovieMotionHumanPosture = AquaticPosture.key(
        entry.posture,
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
        ...humanPostureHeading.angles(seat.world.rotation),
      };
      posture.root = seated.root(body, seatPoint(seat), posture);
      for (const [side, title] of SIDES) {
        if (channels === undefined || channels.includes(`${side}Leg`)) {
          const foot = stretcher(
            context,
            side,
            live.require(`${station}${title}Foot`, "surface").world,
          );
          posture.limbs[`${side}Leg`] = {
            ...AutoMovieMotionHumanLeg.goal(body, posture, side, foot, false),
            contact: foot.contact,
          };
        }
        if (channels === undefined || channels.includes(`${side}Arm`)) {
          // A sculler draws the handles past the trunk with the forearms
          // level with the handles (Nolte, Rowing Faster, 2nd ed., 2011,
          // sculling technique): the elbow takes the place the body's own
          // elbow search finds for that hold on this posture's trunk
          // (`AutoMovieMotionHumanBend.forearmLevel`), at every instant, so
          // the course takes that swivel through the finish rather than
          // carrying the catch's.
          const grip: AquaticProp.IContact["world"] = handleAt(live, title);
          const held: IAutoMovieHumanLimbGoal = handGrips[side].hold(
            posture,
            grip,
          );
          posture.limbs[`${side}Arm`] = {
            ...held,
            // The fingers hook a round scull handle, which the hand rolls in
            // them to square and feather the blade (Nolte, Rowing Faster,
            // 2011), so the hand is held in every turn but its roll about the
            // handle's axis.
            freedom: {
              type: "cylinder",
              axis: AutoMovieEngineQuaternion.rotateVector(grip.rotation, {
                x: 1,
                y: 0,
                z: 0,
              }),
            },
            bend: AutoMovieMotionHumanBend.forearmLevel({
              body,
              posture,
              side,
              point: held.point,
              ...(held.rotation === undefined
                ? {}
                : { rotation: held.rotation }),
            }),
            elbow: "placed",
          };
        }
      }
      return posture;
    }

    // Each segment moves the handle by what it carries the shoulders along
    // the handle's own line, read on this shell and body: the legs by the
    // seat's slide, the trunk by its swing, the arms the rest.
    function still(drive: number, legs: number, trunk: number): IStroke {
      return { drive, legs, trunk, arms: 0, lift: 0 };
    }
    function grips(drive: number): IAutoMovieVector3 {
      const live: AquaticProp.IContacts = contactsAt(0, still(drive, 0, 0));
      return AutoMovieEngineVector3.lerp(
        handleAt(live, "Left").translation,
        handleAt(live, "Right").translation,
        0.5,
      );
    }
    const shoulderBones: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>(["leftUpperArm", "rightUpperArm"]);
    function shoulders(legs: number, trunk: number): IAutoMovieVector3 {
      const bones: ReturnType<typeof poseBones> = poseBones(
        body,
        resolveHumanPosture(
          body,
          shaped(0, still(0, legs, trunk), ["leftLeg", "rightLeg"]),
        ),
        undefined,
        shoulderBones,
      );
      return AutoMovieEngineVector3.lerp(
        bones.get("leftUpperArm")!.worldPosition,
        bones.get("rightUpperArm")!.worldPosition,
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
    const sweepOf: (share: number) => number = prepareSweep(
      Array.from({ length: ARC + 1 }, (_: unknown, i: number): number =>
        carried(origin, grips(i / ARC)),
      ),
    );
    function phaseAt(t: number): IStroke {
      const phase: IStroke = stroke(t / PERIOD + offset, shares);
      return { ...phase, drive: sweepOf(phase.drive) };
    }

    const written: IAutoMovieMotionHumanActionPlan = {
      duration,
      contacts,
      drives,
      events,
      posture(
        seconds: number,
        channels?: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanPosture {
        const t: number = Math.max(0, Math.min(duration, seconds));
        return shaped(t, phaseAt(t), channels);
      },
    };

    // The strokes' own pace, the handles' fastest speed
    // (precisionStrokePeak), which the arms' one admitted course over the
    // handles (`plan`) is held to.
    const fastest: number = precisionStrokePeak.paired(duration, (seconds) => {
      const live: AquaticProp.IContacts = contactsAt(seconds, phaseAt(seconds));
      return [
        handGrips.left.wrist(handleAt(live, "Left")).point,
        handGrips.right.wrist(handleAt(live, "Right")).point,
      ];
    });
    return { plan: written, pace: fastest };
  }

  /*
   * Lay the stroke's arms on its goals (`goals`) as one admitted course.
   * Parameter context: The action's context.
   * Parameter station: The rower's station.
   * Returns: The coursed plan.
   */
  export function plan(
    context: AquaticPosture.Context,
    station: IAutoMovieMotionHumanAquatic.Station,
  ): IAutoMovieMotionHumanActionPlan {
    // Both hands follow their handles from the first instant to the end as
    // one admitted course of the two arms (courseArmGoal), not a fit of each
    // arm afresh at every second, where the forearm went into the trunk at
    // the finish and the fit turned the forearm half a turn as the handles
    // swept: the hold fitted instant by instant on the branch and swivel the
    // instant before chose, clear of the body, at the strokes' own pace.
    const { plan: laid, pace: fastest }: IGoals = goals(context, station);
    function pace(): number {
      return fastest;
    }
    // The hands hold their handles from the first instant, so each arm's
    // course starts on its own hold there, as the seated stroke shows it, not
    // on the entered arm: a standing entry's hanging arm swept to the handle
    // at that instant passes through the seated thighs.
    const first: IAutoMoviePose = resolveHumanPosture(
      context.body,
      laid.posture(0),
    );
    return courseArmGoal({
      context,
      plan: laid,
      side: "left",
      rest: AutoMovieMotionHumanArm.angles(first, "left"),
      span: { start: 0, ready: 0, relax: laid.duration, end: laid.duration },
      pace,
      with: [
        {
          side: "right",
          rest: AutoMovieMotionHumanArm.angles(first, "right"),
        },
      ],
    });
  }

  /*
   * The stroke before its arms are coursed (`goals`).
   */
  export interface IGoals {
    /*
     * The plan whose posture writes each arm's goal on its handle.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The handles' fastest speed over the plan, metres a second: the pace the
     * arms' course is admitted against (`precisionStrokePeak`).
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
 * Find the first crossing of a positive share on the projected arc. Only a new
 * maximum can be that crossing, so search the increasing maxima and interpolate
 * from the previous sample on the original arc, even when it doubles back.
 */
function prepareSweep(along: readonly number[]): (share: number) => number {
  const segments: number = along.length - 1;
  const maxima: number[] = [];
  const indices: number[] = [];
  let highest: number = 0;
  for (let i: number = 1; i <= segments; ++i) {
    const value: number = along[i]!;
    if (value > highest) {
      highest = value;
      maxima.push(value);
      indices.push(i);
    }
  }
  return (share: number): number => {
    if (share <= 0) return 0;
    if (!(share <= highest)) return 1;
    let first: number = 0;
    let last: number = maxima.length - 1;
    while (first < last) {
      const middle: number = (first + last) >>> 1;
      if (maxima[middle]! >= share) last = middle;
      else first = middle + 1;
    }
    const i: number = indices[first]!;
    const low: number = along[i - 1]!;
    const span: number = along[i]! - low;
    return (i - 1 + (span > 0 ? (share - low) / span : 1)) / segments;
  };
}

/*
 * The share of the stroke the left handle keeps back where the handles cross,
 * so the leading left hand passes clear ahead of the right (provisional).
 */
const LEAD: number = 0.09;

/*
 * The turn of each scull's dip where the handles cross, degrees: the left
 * handle raised and the right lowered by it, so the hands pass one over the
 * other (provisional).
 */
const CROSS: number = 2;

/*
 * The dip the blade is lifted by over the recovery, degrees: the blade is
 * carried just clear of the water, so the handle falls only a few
 * centimetres on its inboard and the hands stay over the rising knees
 * (provisional).
 */
const FEATHER: number = 3.5;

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
function stroke(
  total: number,
  shares: Readonly<Record<Segment, number>>,
): IStroke {
  const at: number = total - Math.floor(total);
  if (at <= EXTRACTION) {
    const share: number = at / EXTRACTION;
    return blend(
      shares,
      progress(share, DRIVE.legs),
      progress(share, DRIVE.trunk),
      progress(share, DRIVE.arms),
      0,
    );
  }
  const recovery: number = (at - EXTRACTION) / (1 - EXTRACTION);
  // The blade is lifted clear as the hands go away and comes down to the
  // water with the slide, so the hands rise again over the rising knees.
  return blend(
    shares,
    1 - progress(recovery, RECOVERY.legs),
    1 - progress(recovery, RECOVERY.trunk),
    1 - progress(recovery, RECOVERY.arms),
    progress(recovery, RECOVERY.arms) * (1 - progress(recovery, RECOVERY.legs)),
  );
}

/*
 * A segment's minimum-jerk progress over its window of a phase.
 */
function progress(share: number, window: readonly [number, number]): number {
  const [from, to] = window;
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, (share - from) / (to - from))),
  );
}

/*
 * The stroke from its segments: the handle travels the segments' shares of it.
 */
function blend(
  shares: Readonly<Record<Segment, number>>,
  legs: number,
  trunk: number,
  arms: number,
  lift: number,
): IStroke {
  return {
    drive: shares.legs * legs + shares.trunk * trunk + shares.arms * arms,
    legs,
    trunk,
    arms,
    lift,
  };
}

/*
 * Each segment's window of the drive, shares of it: the legs first, the trunk
 * swinging through the middle, and the arms straight until the legs are
 * nearly down, drawing only through the drive's last two-fifths
 * (provisional).
 */
const DRIVE: Readonly<Record<Segment, readonly [number, number]>> = {
  legs: [0, 0.75],
  trunk: [0.2, 0.9],
  arms: [0.6, 1],
};

/*
 * Each segment's window of the recovery, shares of it (provisional).
 */
const RECOVERY: Readonly<Record<Segment, readonly [number, number]>> = {
  arms: [0, 0.4],
  trunk: [0.1, 0.6],
  legs: [0.3, 1],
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
function stretcher(
  { body }: AquaticPosture.Context,
  side: AutoMovieHumanSide,
  plate: AquaticProp.IContact["world"],
): IStretcherGoal {
  const rotation: IAutoMovieTransform["rotation"] =
    AutoMovieEngineQuaternion.multiply(
      plate.rotation,
      AutoMovieEngineQuaternion.fromAxisAngle(UP, 90),
    );
  const contact: IAutoMovieVector3 = HumanFoot.offset(body, side, "ball");
  return {
    rotation,
    contact,
    ankle: AutoMovieEngineVector3.subtract(
      plate.translation,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    ),
  };
}

/*
 * Intersect both legs' reach along the actual modeled rail; stop short of knee
 * lock.
 */
function admitRail(
  context: AquaticPosture.Context,
  station: IAutoMovieMotionHumanAquatic.Station,
  carrier: AquaticProp.IContacts,
  seat: AquaticProp.IContact,
  slide: AquaticProp.IContact,
): number {
  const { body } = context;
  const heading = humanPostureHeading.angles(seat.world.rotation);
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
  for (const [side, title] of SIDES) {
    const plate: AquaticProp.IContact["world"] = carrier.require(
      `${station}${title}Foot`,
      "surface",
    ).world;
    const foot = stretcher(context, side, plate);
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(
        seat.world.rotation,
        body.rest.get(`${side}UpperLeg`)!,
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
