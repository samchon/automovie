import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPianoScore,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareRefitHumanPosture } from "../body-kinematics/prepareRefitHumanPosture";
import { pianoScoreEvents } from "./pianoScoreEvents";
import { prepareFitPianoScoreContact } from "./prepareFitPianoScoreContact";
import { preparePianoScoreHand } from "./preparePianoScoreHand";
import { resolvePianoScoreVoicing } from "./resolvePianoScoreVoicing";
import { READY as PIANO_SCORE_DATA_READY } from "./piano-score-data/READY";
import type { Voicing as ResolvePianoScoreVoicingVoicing } from "./resolve-piano-score-voicing/Voicing";
import type { Key as ResolvePianoScoreVoicingKey } from "./resolve-piano-score-voicing/Key";
import type { ISample as IPianoScoreHandSample } from "./piano-score-hand/ISample";
import { HOVER as HUMAN_TYPING_PASSAGE_HOVER } from "../device-touch/human-typing-passage/HOVER";

/**
 * Play named keys on a fixed upright piano from a seated base. The authored
 * score fixes each digit, hand, depression and release. The moving key and its
 * fingertip share the same travel fraction, so a note can be held while the
 * other hand plays. Co-timed keys on a hand form one voicing on a shared wrist,
 * with each fingertip fitted to its own key. The law refuses a voicing that
 * misses any fitted boundary by more than 5 mm, a provisional contact margin
 * for the polygon rig. Zhu et al. describe a shared wrist and per-finger
 * inverse kinematics (doi:10.1002/cav.1477). Huang et al. distinguish note and
 * chord timing in MOSA (doi:10.1109/TASLP.2024.3407529).
 */
export const pianoScore: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPianoScore> =
  {
    name: "pianoScore",
    interrupts: {},
    plan,
  };

/**
 * Resolve the score over the seated entry's existing supports.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPianoScore>,
): IAutoMovieMotionHumanActionPlan {
  const { entry, params } = context;
  if (entry.base.kind !== "seated" || context.carrier !== undefined)
    refuse("base", entry.base.kind, "enter this score seated at the keyboard");
  const piano: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  if (
    piano.prop.fixed !== true ||
    piano.prop.motion !== undefined ||
    piano.prop.articulate === undefined
  )
    refuse(
      "prop",
      params.prop,
      "place the upright piano as a fixed articulated prop",
    );
  if (params.notes.length === 0)
    refuse("notes", 0, "provide at least one scored key");
  if (params.notes[0]!.start < PIANO_SCORE_DATA_READY)
    refuse(
      "notes.from",
      params.notes[0]!.start,
      "allow 0.25 s for the seated entry to settle before the first key contact",
    );

  const groups: Record<AutoMovieHumanSide, IChord[]> = {
    left: [],
    right: [],
  };
  // Until when each key of the keyboard is held, in the order of its sites.
  const until: number[] = [];
  // The last note struck on each key, in the order of the sites: the next
  // strike of a key is linked to it as the score is scanned.
  const latest: (IStruck | undefined)[] = [];
  const sites: readonly IAutoMovieAffordance[] = piano.prop.affordances ?? [];
  const state: Readonly<Record<string, number>> =
    piano.state?.(context.offset) ?? {};
  const frame: IAutoMovieRigidTransform = piano.frame(context.offset);
  const bends: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieMotionHumanBend.prepareHang(
      context.body,
      "left",
      0.1,
    )(entry.posture),
    right: AutoMovieMotionHumanBend.prepareHang(
      context.body,
      "right",
      0.1,
    )(entry.posture),
  };
  const notes: IStruck[] = [];
  const entryShape: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of entry.pose.joints)
    entryShape[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  let duration: number = 0;
  for (const score of params.notes) {
    if (score.hand !== "left" && score.hand !== "right")
      refuse("notes.side", score.hand, "name the left or right hand");
    if (
      score.digit !== "thumb" &&
      score.digit !== "index" &&
      score.digit !== "middle" &&
      score.digit !== "ring" &&
      score.digit !== "little"
    )
      refuse("notes.digit", score.digit, "name one of the hand's five digits");
    const previous: IStruck | undefined = notes.at(-1);
    if (
      0 >= score.start ||
      score.start >= score.time ||
      score.time > score.release ||
      score.release >= score.end ||
      (previous !== undefined && previous.score.start > score.start)
    )
      refuse(
        "notes",
        score.key,
        "use finite 0 < from < at <= release < to times, in attack order",
      );
    const own: IChord[] = score.hand === "left" ? groups.left : groups.right;
    const chord: IChord | undefined = own.at(-1);
    const prior: IAutoMovieMotionHumanPianoScore.INote | undefined =
      chord?.keys[0]?.score;
    const simultaneous: boolean = prior?.start === score.start;
    const bit: number = digitBit(score.digit);
    if (prior !== undefined && prior.end >= score.start) {
      if (
        !simultaneous ||
        prior.time !== score.time ||
        prior.release !== score.release ||
        prior.end !== score.end
      )
        refuse(
          "notes.side",
          score.hand,
          "match all four chord times or leave time for the hand to travel",
        );
      if ((chord!.digits & bit) !== 0)
        refuse(
          "notes.digit",
          score.digit,
          "assign a different digit to each key of the chord",
        );
    }
    // The authored key resolved to its site once, by a scan of the sites.
    const index: number = sites.findIndex(
      (site: IAutoMovieAffordance): boolean => site.id === score.key,
    );
    if ((until[index] ?? 0) >= score.start)
      refuse(
        "notes.key",
        score.key,
        "use different keys for overlapping notes and leave time to transfer a key",
      );

    const key: IAutoMovieAffordance | undefined = sites[index];
    if (
      !/^key(?:[1-9]|[1-7][0-9]|8[0-8])$/.test(score.key) ||
      key?.kind !== "button" ||
      key.travel === undefined ||
      key.travel <= 0 ||
      key.rides !== undefined ||
      key.follows !== undefined ||
      AutoMovieEngineAffordanceArticulation.travel(sites, state, score.key) !==
        0
    )
      refuse(
        "notes.key",
        score.key,
        "name an upright piano button that starts at rest",
      );
    const note: IStruck = { score, key };
    notes.push(note);
    if (simultaneous) {
      chord!.keys.push(note);
      chord!.digits |= bit;
    } else own.push({ keys: [note], digits: bit });
    // A key is struck again only after its note ends, so the note linked here
    // is the key's next strike.
    const struck: IStruck | undefined = latest[index];
    if (struck !== undefined) struck.after = note;
    latest[index] = note;
    until[index] = score.end;
    duration = Math.max(duration, score.end);
  }

  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    entry.pose,
  );
  const byHand: Record<AutoMovieHumanSide, ResolvePianoScoreVoicingVoicing[]> =
    {
      left: groups.left.map(
        ({ keys }: IChord): ResolvePianoScoreVoicingVoicing =>
          resolvePianoScoreVoicing(context, frame, keys, bends.left),
      ),
      right: groups.right.map(
        ({ keys }: IChord): ResolvePianoScoreVoicingVoicing =>
          resolvePianoScoreVoicing(context, frame, keys, bends.right),
      ),
    };
  // Reuse the final key return's duration for withdrawal, shortened by the
  // end of the score or the next strike on one of those keys.
  function returnAt(chord: IChord): number {
    const { release, end: to } = chord.keys[0]!.score;
    let end: number = Math.min(duration, to + (to - release));
    for (const { after } of chord.keys)
      if (after !== undefined) end = Math.min(end, after.score.start);
    return end;
  }
  // One hand's samples of the score and its arm's goal, left before right.
  const plays: IPlay[] = [];
  for (const side of ["left", "right"] as const) {
    const voicings: ResolvePianoScoreVoicingVoicing[] =
      side === "left" ? byHand.left : byHand.right;
    if (voicings.length === 0) continue;
    const chords: IChord[] = side === "left" ? groups.left : groups.right;
    plays.push({
      side,
      voicings,
      sample: preparePianoScoreHand(voicings, returnAt(chords.at(-1)!)),
      fingers: prepareFingers(entryShape, voicings),
      arm: prepareMovingArm(
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand
        ]!,
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!.worldPosition,
        voicings,
      ),
    });
  }
  const hands: AutoMovieHumanSide[] = plays.map(
    (play: IPlay): AutoMovieHumanSide => play.side,
  );

  // Simultaneous boundaries share a single arm fit, with the same pair of
  // goals as the displayed pose. Transport uses these actual contact angles.
  // Every instant a voicing is fitted at, in the order the score gives them.
  const touches: ITouch[] = [];
  for (const play of plays)
    for (const voicing of play.voicings) {
      const { start: from, time: at, release, end: to } = voicing.score;
      const fit: ReturnType<typeof prepareFitPianoScoreContact> =
        prepareFitPianoScoreContact(context.body, voicing);
      const checked: Array<IPlanCheckedItem> = [
        { time: from, end: 0 },
        { time: to, end: 1 },
      ];
      if (voicing.notes.length > 1) {
        checked.push({ time: at });
        if (release !== at) checked.push({ time: release });
      }
      for (const { time, end } of checked)
        touches.push({
          time,
          order: touches.length,
          contact: end === undefined ? { voicing, fit } : { voicing, fit, end },
        });
    }
  // The instants shared by several fits are one boundary, taken where the
  // score first reaches them: the touches sorted by instant (the sort keeps
  // their order within an instant), folded into runs of one instant, the runs
  // put back in the order of their first touch.
  const boundaries: IBoundary[] = [];
  for (const { time, order, contact } of [...touches].sort(
    (a: ITouch, b: ITouch): number => a.time - b.time,
  )) {
    const last: IBoundary | undefined = boundaries.at(-1);
    if (last !== undefined && last.time === time) last.contacts.push(contact);
    else boundaries.push({ time, contacts: [contact], order });
  }
  boundaries.sort((a: IBoundary, b: IBoundary): number => a.order - b.order);
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(context.body);
  for (const { time, contacts } of boundaries) {
    const arms: IAutoMovieMotionHumanPosture["limbs"] = {
      leftArm: entry.posture.limbs.leftArm,
      rightArm: entry.posture.limbs.rightArm,
    };
    for (const play of plays) {
      const goal: IAutoMovieHumanLimbGoal = play.arm(play.sample(time));
      if (play.side === "left") arms.leftArm = goal;
      else arms.rightArm = goal;
    }
    const pose: IAutoMoviePose = refit(entry.pose, arms, {}).pose;
    for (const { voicing, fit, end } of contacts) {
      const joints: IAutoMovieMotionHumanPosture["joints"] = fit(
        pose,
        end === undefined,
      );
      if (end !== undefined) voicing.ends[end] = joints;
    }
  }
  return {
    end: duration,
    contacts: base.contacts,
    events: pianoScoreEvents(
      notes.map(
        ({
          score,
        }: ResolvePianoScoreVoicingKey): IAutoMovieMotionHumanPianoScore.INote =>
          score,
      ),
    ),
    drives: notes.map(
      ({
        score,
        key,
      }: ResolvePianoScoreVoicingKey): IAutoMovieMotionPropDrive => {
        const depress: (t: number) => number = prepareDepression(score);
        return {
          prop: params.prop,
          articulation: score.key,
          start: score.start / duration,
          end: score.end / duration,
          travel: (t: number): number => key.travel! * depress(t),
        };
      },
    ),
    hands,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: IAutoMovieMotionHumanPosture = base.posture(t);
      const posture: IAutoMovieMotionHumanPosture = {
        ...held,
        limbs: { ...held.limbs },
        joints: { ...held.joints },
        digits: { ...held.digits },
      };
      if (t <= 0) return posture;
      let played: IAutoMovieMotionHumanPosture = posture;
      for (const play of plays) {
        const hand: IPianoScoreHandSample = play.sample(t);
        const arm: IAutoMovieHumanLimbGoal = play.arm(hand);
        played = play.fingers(
          t,
          {
            ...played,
            limbs:
              play.side === "left"
                ? { ...played.limbs, leftArm: arm }
                : { ...played.limbs, rightArm: arm },
          },
          hand,
        );
      }
      return played;
    },
  };
}
/**
 * Minimum-jerk progress from the undepressed surface to the key's stop.
 */
function prepareDepression(
  score: IAutoMovieMotionHumanPianoScore.INote,
): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    if (t <= score.start || t >= score.end) return 0;
    if (t >= score.time && t <= score.release) return 1;
    // The symmetric polynomial read keeps a nearly released key nonnegative.
    // Near full depression, floating-point evaluation can exceed one by an ulp.
    const ratio: number =
      t < score.time
        ? (t - score.start) / (score.time - score.start)
        : (score.end - t) / (score.end - score.release);
    return Math.min(1, share(ratio));
  };
}

/**
 * Read the wrist and elbow goals shared by planning and playback.
 */
function prepareMovingArm(
  entry: IAutoMovieResolvedBone,
  elbow: IAutoMovieVector3,
  voicings: readonly ResolvePianoScoreVoicingVoicing[],
): (hand: IPianoScoreHandSample) => IAutoMovieHumanLimbGoal {
  function prepareTravel(
    note: ResolvePianoScoreVoicingVoicing,
    previous?: ResolvePianoScoreVoicingVoicing,
  ): (transport: number) => IAutoMovieHumanLimbGoal {
    const point = AutoMovieEngineVector3.prepareLerp(
      previous?.arm.point ?? entry.worldPosition,
      note.arm.point,
    );
    const bend = AutoMovieEngineVector3.prepareLerp(
      previous?.arm.bend ?? elbow,
      note.arm.bend,
    );
    const rotation = AutoMovieEngineQuaternion.prepareSlerp(
      previous?.arm.rotation ?? entry.worldRotation,
      note.arm.rotation!,
    );
    return (transport: number): IAutoMovieHumanLimbGoal => ({
      ...note.arm,
      point: AutoMovieEngineVector3.add(
        point(transport),
        AutoMovieEngineVector3.scale(
          note.normal,
          HUMAN_TYPING_PASSAGE_HOVER * Math.sin(Math.PI * transport),
        ),
      ),
      bend: bend(transport),
      rotation: rotation(transport),
    });
  }
  const forward = voicings.map((note, i) =>
    prepareTravel(note, voicings[i - 1]),
  );
  const home = voicings.length > 1
    ? prepareTravel(voicings.at(-1)!)
    : forward[0]!;
  return ({
    index,
    note,
    previous,
    transport,
  }: IPianoScoreHandSample): IAutoMovieHumanLimbGoal => {
    if (transport === 1) return note.arm;
    return (index > 0 && previous === undefined ? home : forward[index]!)(
      transport,
    );
  };
}

/**
 * Place one hand's digits while preserving the other hand's goals.
 */
function prepareFingers(
  entryShape: IAutoMovieMotionHumanPosture["joints"],
  voicings: readonly ResolvePianoScoreVoicingVoicing[],
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
  hand: IPianoScoreHandSample,
) => IAutoMovieMotionHumanPosture {
  // Each voicing's key depression, prepared once; a sample names its voicing by
  // its place.
  const depressions: ((t: number) => number)[] = voicings.map(
    ({ score }: ResolvePianoScoreVoicingVoicing): ((t: number) => number) =>
      prepareDepression(score),
  );
  const contacts = voicings.map(({ notes }) =>
    notes.map(({ digit, normal, points }) => ({
      digit,
      normal,
      point: AutoMovieEngineVector3.prepareLerp(points[0], points[1]),
    })),
  );
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
    { index, note, previous, transport }: IPianoScoreHandSample,
  ): IAutoMovieMotionHumanPosture => {
    // The hand's own digits are rewritten; the other hand's stay.
    const digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    for (const digit of Object.keys(posture.digits!) as AutoMovieHumanDigit[])
      if (!digit.startsWith(note.score.hand)) digits[digit] = posture.digits![digit];
    const retracting: boolean = t > note.score.end;
    if (retracting || t < note.score.start) {
      // Transport uses the fitted release and attack shapes. After the last
      // release the fitted fingers travel back toward the entry shape.
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      for (const bone of Object.keys(note.ends[0]) as AutoMovieHumanoidBone[]) {
        const from = (previous?.ends[1] ?? entryShape)[bone]!;
        const to = note.ends[retracting ? 1 : 0][bone]!;
        joints[bone] = [
          from[0] + (to[0] - from[0]) * transport,
          from[1] + (to[1] - from[1]) * transport,
          from[2] + (to[2] - from[2]) * transport,
        ];
      }
      return { ...posture, joints, digits };
    }
    const travel: number = depressions[index]!(t);
    for (const contact of contacts[index]!)
      digits[contact.digit] = goal(contact.point(travel), contact.normal);
    return {
      ...posture,
      joints: { ...posture.joints, ...note.shape },
      digits,
    };
  };
}

/**
 * The moving button's top meets the active fingertip.
 */
function goal(
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieHumanDigitGoal {
  return { point, normal, surface: "tip", contact: true };
}

/**
 * Report the score field and its corrected authoring direction.
 */
function refuse(axis: string, value: RefuseValue, fix: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason: "the input cannot be placed as a seated piano score",
    fix,
  });
}

/**
 * The record of `IPlanContactsItem`'s site.
 */
type IPlanContactsItem = {
  voicing: ResolvePianoScoreVoicingVoicing;
  fit: ReturnType<typeof prepareFitPianoScoreContact>;
  end?: ContactsEndItem;
};

/**
 * The alternatives of `ContactsEndItem`'s site.
 */
type ContactsEndItem = 0 | 1;

/**
 * The record of `IPlanCheckedItem`'s site.
 */
type IPlanCheckedItem = { time: number; end?: CheckedEndItem };

/**
 * The alternatives of `CheckedEndItem`'s site.
 */
type CheckedEndItem = 0 | 1;

/**
 * The record of `IBoundariesItemEntry`'s site.
 */
type IBoundariesItemEntry = {
  voicing: ResolvePianoScoreVoicingVoicing;
  fit: ReturnType<typeof prepareFitPianoScoreContact>;
  end?: EndItemEntry;
};
/**
 * The alternatives of `EndItemEntry`'s site.
 */
type EndItemEntry = 0 | 1;

/**
 * The alternatives of `RefuseValue`'s site.
 */
type RefuseValue = string | number;

/**
 * A boundary's time and the contacts checked at it.
 */
interface IBoundary {
  time: number;
  contacts: Array<IBoundariesItemEntry>;

  /**
   * The place of its first touch among all the touches of the score.
   */
  order: number;
}

/**
 * One instant a voicing is fitted at, with the place of the instant in the
 * score's order.
 */
interface ITouch {
  time: number;
  order: number;
  contact: IPlanContactsItem;
}

/**
 * A note of the score with its key, linked to the next note struck on the same
 * key.
 */
interface IStruck extends ResolvePianoScoreVoicingKey {
  after?: IStruck;
}

/**
 * The notes of one hand that start together: its voicing's keys, and the
 * digits they use as a mask of `digitBit`.
 */
interface IChord {
  keys: IStruck[];
  digits: number;
}

/**
 * The place of a digit in a chord's mask.
 */
function digitBit(digit: IAutoMovieMotionHumanPianoScore.INote["digit"]): number {
  switch (digit) {
    case "thumb":
      return 1;
    case "index":
      return 2;
    case "middle":
      return 4;
    case "ring":
      return 8;
    case "little":
      return 16;
  }
}

/**
 * One hand's voicings, its samples of them and its arm's goal at a sample.
 */
interface IPlay {
  side: AutoMovieHumanSide;
  voicings: ResolvePianoScoreVoicingVoicing[];
  sample: (t: number) => IPianoScoreHandSample;
  arm: (hand: IPianoScoreHandSample) => IAutoMovieHumanLimbGoal;
  fingers: ReturnType<typeof prepareFingers>;
}
