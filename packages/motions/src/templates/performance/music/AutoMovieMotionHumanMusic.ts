import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetString,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionSpeechLine,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { CELLO_POSITIONS } from "../../../internal/music/CELLO_POSITIONS";
import { DRUM_GROOVES } from "../../../internal/music/DRUM_GROOVES";
import type { DrumSurface } from "../../../internal/music/DrumSurface";
import { GUITAR_SHAPES } from "../../../internal/music/GUITAR_SHAPES";
import type { IDrumGroove } from "../../../internal/music/IDrumGroove";
import type { IGuitarStop } from "../../../internal/music/IGuitarStop";
import type { ISungPassage } from "../../../internal/music/ISungPassage";
import type { IWindHold } from "../../../internal/music/IWindHold";
import type { IWindIntensity } from "../../../internal/music/IWindIntensity";
import { PERFORMANCE_MOVES } from "../../../internal/music/PERFORMANCE_MOVES";
import { SINGING_STYLES } from "../../../internal/music/SINGING_STYLES";
import { WIND_HOLDS } from "../../../internal/music/WIND_HOLDS";
import { WIND_INTENSITIES } from "../../../internal/music/WIND_INTENSITIES";
import { musicPlay } from "../../../internal/music/musicPlay";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { AutoMovieMotionHumanContact as Contact } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanContact";
import { AutoMovieMotionHumanGrip as Grip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanGroove as Groove } from "../../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFaceExpression as FaceExpression } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";
import { AutoMovieMotionHumanSpeech as Speech } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanSpeech";
import { AutoMovieMotionHumanFoot as Foot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanInstrumentStroke as Stroke } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose as Pose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide as Side } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Point = IAutoMovieMotionHumanInstrumentStroke.IIctus;

type Operand = IAutoMovieMotionHumanOperand<string>;
type Stage = IAutoMovieMotionHumanReach.IStage<string>;
type Press = IAutoMovieMotionHumanPartPressSites.IContact<string>;

/**
 * Players of instruments and singers: a conductor's beat figure, a violinist's bow
 * stroke, and whole passages for guitar, drums, winds, cello, voice and turntables.
 *
 * The passages keep time on one music clock that starts half a beat ahead of the
 * first beat and ends half a beat after the last one.
 */
export namespace AutoMovieMotionHumanMusic {
  /** One point per beat, in the baton hand's frontal frame. */
  export type IConduct = Omit<Stroke.IBeatFigure, "ictuses"> & {
    down: Point;
    up: Point;
  } & (
    | { meter: "2/4" }
    | { meter: "3/4"; out: Point }
    | { meter: "4/4"; inward: Point; out: Point }
  );

  /**
   * Order the authored ictuses by meter. The held baton decides the hand.
   * @see Max Rudolf, The Grammar of Conducting, third edition, 1995.
   */
  export function conduct(p: IConduct): IAutoMovieMotionHumanPlay {
    const ictuses: Stroke.IBeatFigure["ictuses"] = p.meter === "2/4" ? [p.down, p.up]
        : p.meter === "3/4" ? [p.down, p.out, p.up]
        : [p.down, p.inward, p.out, p.up];
    const figure = Stroke.beatFigure({ ...p, ictuses });
    return {
      name: "conduct",
      law: {
        type: "human", timing: { type: "input" }, base: Base.entered(),
        parts: [{ type: "input", name: "figure", operation: "sided", over: ["base"] }],
        policy: { decisive: "strokeStart" },
      },
      binding: {
        timing: {
          ...figure.clock,
          names: { "beat.1": "strokeStart", [`beat.${p.bars * ictuses.length}`]: "strokeEnd" },
        },
        operands: { figure: figure.operation },
      },
    };
  }

  /** Travel is ordered from the frog side to the tip side for a down-bow. */
  export interface IBow extends Omit<IAutoMovieMotionHumanInstrumentStroke.IBowHair, "string"> {
    violin: string;
    string: "string1" | "string4";
    direction: "down" | "up";
    /** Seconds to reach the waiting position, lower, sound and lift clear. */
    approach: number;
    lower: number;
    duration: number;
    recover: number;
  }

  /** Draw the hair across the selected outer string, reversing the stroke on an up-bow. */
  export function bowViolin(p: IBow): IAutoMovieMotionHumanPlay {
    return {
      name: "bowViolin",
      law: {
        type: "human", timing: { type: "input" },
        base: Base.entered({ require: { held: [{ prop: p.bow, side: "right" }] } }),
        parts: [{ type: "input", name: "bow", operation: "drawAcross", over: ["base"] }],
        policy: { decisive: "contact" },
      },
      binding: {
        timing: { phases: [
          { name: "approach", length: p.approach, fixed: true },
          { name: "ready", length: p.lower, fixed: true },
          { name: "contact", length: p.duration, fixed: true },
          { name: "lift", length: p.recover, fixed: true },
        ] },
        operands: { bow: Stroke.bowHair({
          hand: "right", bow: p.bow,
          string: { type: "site", entity: p.violin, site: p.string },
          tilt: p.tilt, sounding: p.sounding, clearance: p.clearance,
          travel: p.direction === "down" ? p.travel : [p.travel[1], p.travel[0]],
        }) },
      },
    };
  }

  /** The chord shapes of `playGuitar`. */
  export const CHORD_SHAPES = GUITAR_SHAPES;

  /** One chord of `playGuitar`. */
  export interface IChord {
    /** The beat it sounds from, counted from 1 through all the bars. */
    beat: number;

    /** The fret the shape is counted from, 0 at the nut. */
    fret: number;

    /** A shape of `CHORD_SHAPES`, or fingers of the author's own. */
    shape: keyof typeof GUITAR_SHAPES | readonly IGuitarStop[];
  }

  /** How the strumming hand moves over the strings. */
  export interface IStrum {
    /** What each eighth sounds; the hand goes down on the beat and up after it either way. */
    pattern: readonly ("sound" | "miss")[];

    /** Metres the stroke goes past the middle of the strings to either side. */
    reach: number;

    /** Metres above the strings where the stroke turns round. */
    lift: number;

    /** Where the pick's or the fingertip's +Z points: +X toward the bridge, +Y off the strings, +Z to the high one. */
    forward: { x: number; y: number; z: number };
  }

  /** An author's strum: down on every beat, up after the second, the third and the fourth. */
  export const STRUM: IStrum = {
    pattern: ["sound", "miss", "sound", "sound", "sound", "sound", "sound", "sound"],
    reach: 0.06, lift: 0.015, forward: { x: 0, y: -0.4, z: 1 },
  };

  /** One pluck: the finger and the string it sounds, 1 for the highest. */
  export interface IPluck {
    digit: IGuitarStop["digit"];
    string: number;
  }

  /** An author's picking pattern: the thumb on the low strings, the fingers on the three high ones. */
  export const PICKING: readonly (readonly IPluck[])[] = [
    [{ digit: "thumbTip", string: 6 }], [{ digit: "indexTip", string: 3 }],
    [{ digit: "middleTip", string: 2 }], [{ digit: "ringTip", string: 1 }],
    [{ digit: "thumbTip", string: 4 }], [{ digit: "indexTip", string: 3 }],
    [{ digit: "middleTip", string: 2 }], [{ digit: "ringTip", string: 1 }],
  ];

  /** Inputs of `playGuitar`. */
  export interface IPlayGuitar extends musicPlay.IMusic {
    guitar: string;

    /** The guitar lies on the thigh of a sitter, or hangs from the strap it was put on with. */
    stance: "seated" | "standingStrap";

    /** Strokes across the strings, or single strings by the eighth. */
    style: "strum" | "fingerpick";

    bars: number;

    /** Beats of a bar; 4 when absent. */
    meter?: number;

    /** The chords in order. */
    chordChanges: readonly IChord[];

    /** Metres from the strings to the back of the neck, where the thumb lies. */
    neckDepth: number;

    /** A plectrum held by the strumming hand; the index fingertip when absent. */
    plectrum?: string;

    /** The strumming hand; the right when absent. */
    dominantHand?: AutoMovieHumanSide;

    /** The strum; `STRUM` when absent. */
    strum?: IStrum;

    /** What each eighth plucks, read over and over; `PICKING` when absent. */
    picking?: readonly (readonly IPluck[])[];
  }

  /**
   * Play chords on a guitar: one hand takes the shapes along the neck, the other
   * strums across the strings or picks them.
   *
   * The fretting hand leaves a chord half a beat before the next one and has it a
   * quarter of a beat before it sounds. The hand that strums never stops: a stroke
   * that sounds nothing passes above the strings.
   *
   * @param p The guitar, how it is held, the chords and the strokes.
   * @returns The passage.
   */
  export function playGuitar(p: IPlayGuitar): IAutoMovieMotionHumanPlay {
    const hand: AutoMovieHumanSide = p.dominantHand ?? "right";
    const count: number = p.bars * (p.meter ?? 4);
    const clock = Groove.clock({ ...p, count, parts: 4 });
    const { at } = clock;
    const place = (string: number, fret?: number): IAutoMovieMotionFrameTargetString => ({
      type: "string", entity: p.guitar, site: `string${string}`, ...(fret === undefined ? {} : { fret }),
    });
    const contacts: Press[] = p.chordChanges.flatMap(({ beat, fret, shape }, index): Press[] => {
      const next: IChord | undefined = p.chordChanges[index + 1];
      const span = {
        travel: 0,
        time: at((beat - 1) * 4 - 1),
        hold: next === undefined ? clock.last : at((next.beat - 1) * 4 - 2),
      };
      const stops: readonly IGuitarStop[] = typeof shape === "string" ? GUITAR_SHAPES[shape] : shape;
      return [
        ...stops.map(({ digit, string, above }): Press => ({ ...span, digit, target: place(string, fret + above) })),
        // The thumb lies behind the neck, across from the fingers.
        {
          ...span, digit: "thumbPad",
          target: {
            type: "proportional", of: place(3, fret + 1), y: { metres: -p.neckDepth },
            facing: { y: { x: 0, y: -1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
          },
        },
      ];
    });
    const sounded = <T>(row: readonly T[]): readonly { time: string; value: T; eighth: number }[] =>
      Array.from({ length: count * 2 - 1 }, (_, eighth) => ({
        eighth, time: at(eighth * 2), value: row[eighth % row.length]!,
      }));
    const { reach, lift, forward, pattern }: IStrum = p.strum ?? STRUM;
    const strings: IAutoMovieMotionFrameTarget = { type: "between", a: place(6), b: place(1), share: 0.5, axes: "a" };
    return musicPlay({
      name: "playGuitar", music: p, clock, moves: PERFORMANCE_MOVES.guitar,
      ...(p.stance === "seated" ? { base: "seated" as const } : {}),
      held: p.plectrum === undefined ? [] : [{ prop: p.plectrum, side: hand }],
      work: [
        ...(p.stance === "seated"
          ? [Contact.hold<string>({
            part: hand === "left" ? "leftUpperLeg" : "rightUpperLeg", kind: "bear",
            support: { kind: "prop", subject: p.guitar, point: "lap" }, start: "start", end: "end",
          })]
          : []),
        Hand.pressSites<string>({ side: Side.other(hand), start: "start", end: "end", contacts }),
        p.style === "fingerpick"
          ? Hand.pressSites<string>({
            side: hand, start: "start", end: "end",
            contacts: sounded(p.picking ?? PICKING).flatMap(({ time, value }) =>
              value.map(({ digit, string }): Press => ({ digit, time, target: place(string), travel: 0 }))),
          })
          : Reach.arm<string>({
            side: hand, back: "end",
            stages: sounded(pattern).map(({ eighth, value }): Stage => ({
              type: "course", of: strings, unit: { metres: 1 },
              effector: p.plectrum === undefined
                ? { type: "hand", side: hand, surface: "indexTip" }
                : { type: "held", prop: p.plectrum, site: "pickTip" },
              // From one turn of the stroke to the other, fastest over the strings.
              place: {
                x: 0,
                y: { from: lift, waves: value === "sound" ? [{ amplitude: lift, turns: 0.5, phase: 180 }] : [] },
                z: { from: 0, waves: [{ amplitude: reach, turns: 0.5, phase: eighth % 2 === 0 ? -90 : 90 }] },
              },
              forward, up: { x: 0, y: -1, z: 0 },
              start: at(eighth * 2 - 1), end: at(eighth * 2 + 1),
            })),
          }),
      ],
    });
  }

  /** The grooves of `playDrumKit`. */
  export const GROOVES = DRUM_GROOVES;

  /** Inputs of `playDrumKit`. */
  export interface IPlayDrumKit extends musicPlay.IMusic {
    kit: string;
    leftStick: string;
    rightStick: string;

    /** A groove of `GROOVES`, or a bar of the author's own. */
    groove: keyof typeof DRUM_GROOVES | IDrumGroove;

    bars: number;

    /** Strike the crash cymbal on the first beat instead; false when absent. */
    crashOnBeatOne?: boolean;

    /**
     * Metres each stick comes up between its strokes. The right one needs more where
     * it crosses over the left.
     */
    raise: Readonly<Record<AutoMovieHumanSide, number>>;

    /** Degrees each pedal goes down. */
    pedals: { readonly kick: number; readonly hiHat: number };
  }

  /**
   * Play a groove at a drum kit from its seat, with a stick in each hand.
   *
   * Each stick is up one part of the beat before its stroke. The feet stay on the
   * pedals: the ball of the foot goes down with the plate and comes up with it.
   *
   * @param p The kit, the sticks, the groove and how far everything travels.
   * @returns The passage.
   */
  export function playDrumKit(p: IPlayDrumKit): IAutoMovieMotionHumanPlay {
    const groove: IDrumGroove = typeof p.groove === "string" ? DRUM_GROOVES[p.groove] : p.groove;
    const bar: number = groove.meter * groove.parts;
    const clock = Groove.clock({ ...p, count: p.bars * groove.meter, parts: groove.parts });
    const { at, total } = clock;
    // The half beat ahead of the first bar plays the end of the bar before it. A stroke
    // on the seam itself has no time to be raised and is left out.
    const spread = (row: readonly number[]): readonly number[] =>
      Array.from({ length: p.bars + 1 }, (_, n) => row.map((part) => (n - 1) * bar + part))
        .flat()
        .filter((part) => part > -groove.parts / 2 && part < total);
    const stick = (hand: AutoMovieHumanSide): Operand => {
      const strokes: readonly { part: number; on: DrumSurface }[] = groove.sticks
        .filter((row) => row.hand === hand)
        .flatMap(({ on, at: row }) => spread(row).map((part) => ({ part, on })))
        .sort((a, b) => a.part - b.part);
      const goal = (part: number, on: DrumSurface, raised: boolean): Stage => {
        const surface: IAutoMovieMotionFrameTarget = {
          type: "site", entity: p.kit,
          site: p.crashOnBeatOne === true && hand === "right" && part === 0 ? "crashCymbal" : on,
        };
        return {
          type: "goal", start: at(raised ? part - 1 : part), ...(raised ? {} : { touch: true as const }),
          goal: {
            effector: { type: "held", prop: hand === "left" ? p.leftStick : p.rightStick, site: "face" },
            target: raised
              ? { type: "proportional", of: surface, y: { metres: p.raise[hand] } }
              : surface,
            align: "contact",
          },
        };
      };
      return Reach.arm<string>({
        side: hand, back: "end",
        stages: strokes.flatMap(({ part, on }) => [goal(part, on, true), goal(part, on, false)]),
      });
    };
    const pedal = (side: AutoMovieHumanSide, joint: string, row: readonly number[], degrees: number): readonly Operand[] => {
      const keys: IAutoMovieMotionHumanDriveKey<string>[] = [];
      for (const part of spread(row)) {
        // Strokes two parts apart share the moment the plate is up.
        if (keys[keys.length - 1]?.time !== at(part - 1)) keys.push({ time: at(part - 1), travel: 0 });
        keys.push({ time: at(part), travel: degrees }, { time: at(part + 1), travel: 0 });
      }
      return [
        Foot.plant<string>({
          side, point: "ball", target: { type: "site", entity: p.kit, site: joint }, track: "live",
          start: "start", end: "end", fall: 0,
        }),
        ...(keys.length === 0 ? [] : [Mechanism.drive<string>({ prop: p.kit, articulation: joint, keys })]),
      ];
    };
    return musicPlay({
      name: "playDrumKit", music: p, clock, base: "seated", moves: PERFORMANCE_MOVES.drums,
      held: [{ prop: p.leftStick, side: "left" }, { prop: p.rightStick, side: "right" }],
      work: [
        ...pedal("right", "kickPedal", groove.kick, p.pedals.kick),
        ...pedal("left", "hiHatPedal", groove.hiHat, p.pedals.hiHat),
        stick("left"), stick("right"),
      ],
    });
  }

  /** The three ways of playing of `playWindInstrument`. */
  export const INTENSITIES = WIND_INTENSITIES;

  /** Inputs of `playWindInstrument`. */
  export interface IPlayWind extends musicPlay.IMusic {
    prop: string;

    /** The instrument, which decides the hold. */
    instrumentKind: keyof typeof WIND_HOLDS;

    /** Bars of each phrase, each on one breath. */
    phraseBars: readonly number[];

    /** Beats of a bar; 4 when absent. */
    meter?: number;

    /** How the body plays along, by name or by the author; `expressive` when absent. */
    intensity?: keyof typeof WIND_INTENSITIES | IWindIntensity;

    /**
     * What the fingers of the right hand hold down on each beat, read over and over:
     * the valves of a trumpet, 1 to 3, or the fingers on the keys, 1 for the index.
     */
    fingering: readonly (readonly number[])[];

    /** Metres a trumpet's valve goes down, or degrees a finger closes on its key. */
    press: number;

    /**
     * Where the mouthpiece's +Y and +Z point, +Z ahead of the player and +X to the
     * left; the usual slant of the instrument when absent.
     */
    facing?: IAutoMovieMotionFrameTargetProportional.IFacing;
  }

  /**
   * Play phrases on a flute, a saxophone or a trumpet, each on one breath.
   *
   * The mouthpiece stays at the lips from the first breath to the last note, so the
   * bell goes with the head and the trunk. The chest fills on the beat before a
   * phrase and empties through it.
   *
   * @param p The instrument, the phrases, the fingers and the way of playing.
   * @returns The passage.
   */
  export function playWindInstrument(p: IPlayWind): IAutoMovieMotionHumanPlay {
    const { mouthpiece, holder, facing, keys }: IWindHold = WIND_HOLDS[p.instrumentKind];
    const intensity: IWindIntensity = typeof p.intensity === "object"
      ? p.intensity
      : WIND_INTENSITIES[p.intensity ?? "expressive"];
    const meter: number = p.meter ?? 4;
    const opens: readonly number[] = p.phraseBars.map((_, index) =>
      p.phraseBars.slice(0, index).reduce((sum, bars) => sum + bars * meter, 0));
    const count: number = p.phraseBars.reduce((sum, bars) => sum + bars * meter, 0);
    const clock = Groove.clock({ ...p, count, parts: 4 });
    const { at } = clock;
    const player: AutoMovieHumanSide = Side.other(holder);
    const beats = clock.windows.map((beat, index) => ({
      ...beat, fingers: p.fingering[index % p.fingering.length]!,
    }));
    const finger = (index: number) => (["Index", "Middle", "Ring", "Little"] as const)[index - 1]!;
    return musicPlay({
      name: "playWindInstrument", music: p, clock, moves: intensity.moves,
      held: [{ prop: p.prop, side: holder }],
      work: [
        ...opens.map((open, index): Operand => {
          const phrase: string = at(open * 4);
          // The breath is taken on the last half beat before the phrase.
          const start: string = at(open * 4 - 2);
          const end: string = index === opens.length - 1 ? clock.last : at(opens[index + 1]! * 4 - 2);
          return Pose.add<string>({
            angles: intensity.breath, start, end,
            rise: { start, end: phrase }, fall: { start: phrase, end },
          });
        }),
        Reach.arm<string>({
          side: holder, back: "end",
          stages: [{
            type: "goal", start: "upbeat", end: clock.last,
            goal: {
              effector: { type: "held", prop: p.prop, site: mouthpiece },
              target: { type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", facing: p.facing ?? facing },
              align: "frame", track: "live",
            },
          }],
        }),
        ...(keys === undefined
          ? [Hand.pressSites<string>({
            side: player, start: "start", end: "end",
            contacts: beats.flatMap(({ time, close, fingers }) => fingers.map((valve): Press => ({
              digit: (["indexTip", "middleTip", "ringTip"] as const)[valve - 1]!,
              target: { type: "site", entity: p.prop, site: `valve${valve}` },
              drive: `valve${valve}`, travel: p.press, time, hold: close,
            }))),
          })]
          : [
            Reach.arm<string>({
              side: player, back: "end",
              stages: [{
                type: "goal", start: "upbeat", end: clock.last,
                goal: {
                  effector: { type: "hand", side: player, surface: "middlePad" },
                  target: { type: "site", entity: p.prop, site: keys }, align: "contact", track: "live",
                },
              }],
            }),
            ...beats.filter(({ fingers }) => fingers.length !== 0).map(({ leave, time, close, fingers }): Operand =>
              Pose.add<string>({
                angles: Object.fromEntries(fingers.map((index) => [
                  `${player}${finger(index)}Proximal`, [p.press, 0, 0],
                ])),
                start: leave, end: close, rise: { start: leave, end: time }, fall: { start: time, end: close },
              })),
          ]),
      ],
    });
  }

  /** The hand positions of `playCello`, in semitones above the open string. */
  export const POSITIONS = CELLO_POSITIONS;

  /** Where the left hand is, and the finger of that position that stops the string; an open string when absent. */
  export type ICelloStop = {
    [Position in keyof typeof CELLO_POSITIONS]: {
      position: Position;
      finger?: keyof (typeof CELLO_POSITIONS)[Position];
    };
  }[keyof typeof CELLO_POSITIONS];

  /** One stroke of the bow on one stopped note. */
  export type ICelloPhrase = ICelloStop & {
    /** The string, 1 for the highest. */
    string: 1 | 2 | 3 | 4;

    /** The way the bow goes; a down-bow starts at the frog. */
    direction: "down" | "up";

    /** How many times the hand rocks on the finger through the note; none when absent. */
    vibrato?: number;

    beats: number;
  };

  /** Inputs of `playCello`. */
  export interface IPlayCello extends musicPlay.IMusic {
    cello: string;
    bow: string;
    phrases: readonly ICelloPhrase[];

    /** The bow on the string: its shares, tilt, place and clearance as in `bowViolin`. */
    bowing: Pick<IBow, "tilt" | "sounding" | "travel" | "clearance">;

    /** Degrees the forearm rolls either way in a vibrato. */
    rock: number;
  }

  /**
   * Play notes on a cello held between the knees, one stroke of the bow for each.
   *
   * The bow lies on the string from the first beat of a note to half a beat before
   * the next. The left hand has the next note a quarter of a beat ahead. The sitter
   * already has the cello between the knees with its pin on the floor.
   *
   * @param p The cello, the bow, the notes and the stroke.
   * @returns The passage.
   */
  export function playCello(p: IPlayCello): IAutoMovieMotionHumanPlay {
    const count: number = p.phrases.reduce((sum, { beats }) => sum + beats, 0);
    const clock = Groove.clock({ ...p, count, parts: 4 });
    const { at } = clock;
    const stops: Readonly<Record<string, Readonly<Record<string, number>>>> = CELLO_POSITIONS;
    const notes = p.phrases.map((phrase, index) => {
      const from: number = p.phrases.slice(0, index).reduce((sum, { beats }) => sum + beats * 4, 0);
      return { ...phrase, from, to: from + phrase.beats * 4 };
    });
    const { travel } = p.bowing;
    return musicPlay({
      name: "playCello", music: p, clock, base: "seated", moves: PERFORMANCE_MOVES.cello,
      held: [{ prop: p.bow, side: "right" }],
      work: [
        ...([["leftLowerLeg", "upperBoutLeft"], ["rightLowerLeg", "upperBoutRight"], ["chest", "chestContact"]] as const)
          .map(([part, point]): Operand => Contact.hold<string>({
            part, kind: "bear", support: { kind: "prop", subject: p.cello, point }, start: "start", end: "end",
          })),
        Hand.pressSites<string>({
          side: "left", start: "start", end: "end",
          contacts: notes.flatMap(({ string, position, finger, from, to }): Press[] => finger === undefined ? [] : [{
            digit: finger, travel: 0, time: at(from - 1), hold: at(to - 2),
            target: { type: "string", entity: p.cello, site: `string${string}`, fret: stops[position]![finger]! },
          }]),
        }),
        ...notes.flatMap(({ string, direction, vibrato, from, to }): Operand[] => [
          {
            type: "drawAcross",
            props: {
              side: "right", edge: { prop: p.bow, from: "hairFrog", to: "hairTip" },
              bar: { type: "site", entity: p.cello, site: `string${string}` },
              at: p.bowing.sounding, tilt: p.bowing.tilt, clearance: p.bowing.clearance,
              travel: direction === "down" ? travel : [travel[1], travel[0]],
              // The elbow rises to the low strings with the plane of the bow.
              elbow: { type: "forearmLevel" },
              ready: at(from - 1), start: at(from), end: at(to - 2), lifted: at(to - 1),
            },
          },
          ...(vibrato === undefined ? [] : [Pose.add<string>({
            angles: { leftLowerArm: [0, 0, p.rock] }, start: at(from), end: at(to - 2),
            repeat: { count: vibrato, opposite: true },
          })]),
        ]),
      ],
    });
  }

  /** The four ways of singing of `singWithMicrophone`. */
  export const SINGING = SINGING_STYLES;

  /** One sung passage. */
  export interface ISung {
    /** Seconds from the one before to the next. */
    seconds: number;

    /** Sing it at full voice; false when absent. */
    belt?: boolean;

    /** The words, which move the mouth; the face of the style opens it when absent. */
    speech?: IAutoMovieMotionSpeechLine;
  }

  /** Inputs of `singWithMicrophone`. */
  export type ISing = IAutoMovieMotionHumanTemplateParams & {
    microphone: string;

    /** A style of `SINGING`, or the author's own two passages. */
    style: keyof typeof SINGING_STYLES | Readonly<Record<"plain" | "belt", ISungPassage>>;

    /** The song. */
    passages: readonly [ISung, ...ISung[]];

    /** Seconds to go from the hold of one passage to the next, shorter than any passage. */
    change: number;

    /** Seconds to come out of the last one. */
    release: number;
  } & (
    | {
      mode: "handheld";

      /** The hand that holds the microphone; the right when absent. */
      hand?: AutoMovieHumanSide;
    }
    | {
      mode: "stand";

      /** Degrees the stand tips toward the singer at full voice; it stays upright when absent. */
      tilt?: number;
    }
  );

  /**
   * Sing into a microphone in the hand or on a stand.
   *
   * In the hand, it comes away from the lips at full voice while the head goes back,
   * and the free palm goes out with the phrase. On a stand, both hands hold it by
   * the clip and the shaft and it may tip over its foot, which stays where it is.
   *
   * @param p The microphone, the style and the passages.
   * @returns The song.
   */
  export function singWithMicrophone(p: ISing): IAutoMovieMotionHumanPlay {
    const style: Readonly<Record<"plain" | "belt", ISungPassage>> =
      typeof p.style === "string" ? SINGING_STYLES[p.style] : p.style;
    const parts = { type: "split", lead: p.change, exact: true } as const;
    const passages = p.passages.map((passage, index) => ({
      ...passage,
      look: style[passage.belt === true ? "belt" : "plain"],
      leave: `change.${index + 1}`, reached: `phrase.${index + 1}`,
      next: index + 1 < p.passages.length ? `change.${index + 2}` : "release",
      closed: index + 1 < p.passages.length ? `phrase.${index + 2}` : "end",
    }));
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      ...passages.flatMap(({ seconds, leave, reached }) => [
        { name: leave, length: { ...parts, of: seconds, take: "lead" as const }, event: false },
        { name: reached, length: { ...parts, of: seconds, take: "rest" as const } },
      ]),
      { name: "release", length: p.release },
    ];
    const hand: AutoMovieHumanSide = p.mode === "handheld" ? p.hand ?? "right" : "right";
    const free: AutoMovieHumanSide = Side.other(hand);
    const stand: IAutoMovieMotionFrameTarget = { type: "root", entity: p.microphone };
    return supportedPlay({
      name: "singWithMicrophone", phases, decisive: "phrase.1",
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      base: Base.entered(p.mode === "handheld" ? { require: { held: [{ prop: p.microphone, side: hand }] } } : {}),
      work: [
        ...passages.flatMap(({ look, leave, reached, next, closed, speech }): readonly Operand[] => [
          ...besides({
            start: leave, reached, leave: next, end: closed,
            angles: { head: [-look.headBack, 0, 0] },
            ...(look.lean > 0 ? { lean: look.lean } : {}),
          }),
          ...(speech === undefined ? [] : [Speech.speak<string>({ start: reached, speech })]),
        ]),
        // One face for the whole song: it goes from the look of a passage to that of the next.
        FaceExpression.expression<string>({
          face: {
            type: "keys",
            keys: [
              { time: passages[0]!.leave, target: passages[0]!.look.face, weight: 0 },
              ...passages.flatMap(({ look, reached, next }) => [
                { time: reached, target: look.face, weight: 1 }, { time: next, target: look.face, weight: 1 },
              ]),
              { time: "end", target: passages[passages.length - 1]!.look.face, weight: 0 },
            ],
          },
        }),
        ...(p.mode === "handheld"
          ? [
            Reach.arm<string>({
              side: hand, back: "end",
              stages: passages.map(({ look, reached, next }): Stage => ({
                type: "goal", start: reached, end: next,
                goal: {
                  effector: { type: "held", prop: p.microphone, site: "head" },
                  // Ahead of the lips and a little below, pointing up at them.
                  target: {
                    type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading",
                    z: { metres: look.distance },
                    facing: { y: { x: 0, y: 0.6, z: -1 }, z: { x: 0, y: 1, z: 0.6 } },
                  },
                  align: "frame", track: "live",
                },
              })),
            }),
            Reach.arm<string>({
              side: free, back: "end",
              stages: passages.map(({ look, reached, next }): Stage => ({
                type: "goal", start: reached, end: next, goal: palm(free, look.palm),
              })),
            }),
          ]
          : [
            ...(["clip", "shaftGrip"] as const).map((site, index): Operand => Grip.on<string>({
              target: { type: "site", entity: p.microphone, site }, side: index === 0 ? hand : free,
              start: "start", time: "phrase.1", release: "release", back: "end", take: false,
              ...(index === 1 || p.tilt === undefined ? {} : {
                stages: passages.slice(1).map(({ belt, reached, next }): Stage => ({
                  type: "goal", start: reached, end: next,
                  goal: {
                    effector: { type: "held", prop: p.microphone },
                    // The foot stays; the shaft comes over it.
                    target: {
                      type: "proportional",
                      of: { type: "kept", of: stand, from: WORLD, to: WORLD },
                      axes: "of", pitch: belt === true ? p.tilt! : 0,
                    },
                    align: "frame",
                  },
                })),
              }),
            })),
          ]),
      ],
    });
  }

  /** The world's own frame. */
  const WORLD: IAutoMovieMotionFrameTarget = {
    type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };

  /** An open palm held out from its own shoulder, turned up and inward. */
  function palm(
    side: AutoMovieHumanSide, [out, up, ahead]: ISungPassage["palm"],
  ): Extract<Stage, { type: "goal" }>["goal"] {
    const outward: number = side === "left" ? 1 : -1;
    const share = (forearm: number): IAutoMovieMotionFrameTargetProportional.IDistance => ({ shares: { forearm } });
    return {
      effector: { type: "hand", side, surface: "palm" },
      target: {
        type: "proportional", of: { type: "site", site: side === "left" ? "shoulderLeft" : "shoulderRight" },
        axes: "heading", x: share(out * outward), y: share(up), z: share(ahead),
        facing: { y: { x: -0.4 * outward, y: 1, z: 0 }, z: { x: 0.3 * outward, y: 0.2, z: 1 } },
      },
      align: "frame",
    };
  }

  /** What a disc jockey does over some bars. */
  export type DjStage = "cue" | "scratch" | "eqBuild" | "dropHype";

  /** How far the parts of the deck and the hand in the air go. */
  export interface IDjTravels {
    /** Degrees the record goes to and fro under the hand in a scratch. */
    scratch: number;

    /** Degrees it is nudged while it is cued. */
    nudge: number;

    /** Metres the crossfader goes across. */
    crossfader: number;

    /** Metres the channel fader comes up in a build. */
    fader: number;

    /** Degrees the low knob is turned down in a build; it is back on the drop. */
    knob: number;
  }

  /** An author's travels for a common console. */
  export const DJ_TRAVELS: IDjTravels = { scratch: 40, nudge: 10, crossfader: 0.05, fader: 0.04, knob: -120 };

  /** Inputs of `djTurntableMix`. */
  export interface IDjMix extends musicPlay.IMusic {
    deck: string;

    /** Headphones round the neck, whose left cup is held to the ear while cueing; the bare hand cups it when absent. */
    headphones?: string;

    /** What is done, in order. */
    stages: readonly DjStage[];

    /** Bars of four beats for each stage; 2 when absent. */
    barsPerStage?: number;

    /** The travels; `DJ_TRAVELS` when absent. */
    travels?: IDjTravels;
  }

  /**
   * Mix records at a deck: cue the next one, scratch, build up and let it drop.
   *
   * The hands change places on the first beat of a stage and leave on its last. Both
   * keep their knob, fader or record between them. On the drop the right arm goes up
   * and stays there, pumping with the beat.
   *
   * @param p The deck, the stages and how far everything travels.
   * @returns The set.
   */
  export function djTurntableMix(p: IDjMix): IAutoMovieMotionHumanPlay {
    const span: number = (p.barsPerStage ?? 2) * 16;
    const travels: IDjTravels = p.travels ?? DJ_TRAVELS;
    const clock = Groove.clock({ ...p, count: (p.stages.length * span) / 4, parts: 4 });
    const { at } = clock;
    const drives = new Map<string, IAutoMovieMotionHumanDriveKey<string>[]>();
    const drive = (articulation: string, keys: readonly IAutoMovieMotionHumanDriveKey<string>[]): void => {
      drives.set(articulation, [...(drives.get(articulation) ?? []), ...keys]);
    };
    const work: Operand[] = p.stages.flatMap((stage, index): readonly Operand[] => {
      const from: number = index * span;
      const [start, on, off, back] = [at(from), at(from + 4), at(from + span - 4), at(from + span)] as const;
      const grip = (side: AutoMovieHumanSide, entity: string, site: string): Operand => Grip.on<string>({
        target: { type: "site", entity, site }, side, start, time: on, release: off, back, take: false,
      });
      // The record or the fader goes away on the beat and is home half a beat later.
      const shuttle = (travel: number, every: number): readonly IAutoMovieMotionHumanDriveKey<string>[] =>
        Array.from({ length: (span - 8) / every + 1 }, (_, n) => ({
          time: at(from + 4 + n * every), travel: n % 2 === 0 ? 0 : travel,
        }));
      const window = { start: on, end: back, rise: { start: on, end: at(from + 8) }, fall: { start: off, end: back } };
      switch (stage) {
        case "cue":
          drive("rightPlatter", shuttle(travels.nudge, 4));
          return [
            grip("right", p.deck, "rightPlatter"),
            p.headphones === undefined
              ? Reach.arm<string>({
                side: "left", start, back,
                stages: [{
                  type: "goal", start: on, end: off,
                  goal: {
                    effector: { type: "hand", side: "left", surface: "palm" },
                    target: { type: "site", site: "earLeft" }, align: "contact", track: "live",
                  },
                }],
              })
              : Grip.on<string>({
                target: { type: "site", entity: p.headphones, site: "leftCup" }, side: "left",
                start, time: on, release: off, back, take: false,
              }),
            // The ear goes to the cup.
            Pose.add<string>({ ...window, angles: { neck: [4, -8, 0], head: [4, -8, 0] } }),
          ];
        case "scratch":
          drive("rightPlatter", shuttle(travels.scratch, 1));
          drive("crossfader", shuttle(travels.crossfader, 2));
          return [grip("right", p.deck, "rightPlatter"), grip("left", p.deck, "crossfader")];
        case "eqBuild":
          for (const [joint, travel] of [["eqLowRight", travels.knob], ["channelFaderRight", travels.fader]] as const)
            drive(joint, [
              { time: on, travel: 0 }, { time: at(from + span - 5), travel, stop: true }, { time: off, travel: 0 },
            ]);
          return [
            grip("left", p.deck, "eqLowRight"), grip("right", p.deck, "channelFaderRight"),
            ...besides({ start: on, reached: at(from + span - 5), leave: off, end: back, lean: 12 }),
          ];
        case "dropHype":
          drive("crossfader", [
            { time: on, travel: 0 }, { time: at(from + 6), travel: travels.crossfader, stop: true },
            { time: at(from + span - 6), travel: travels.crossfader, stop: true }, { time: off, travel: 0 },
          ]);
          return [
            grip("left", p.deck, "crossfader"),
            Reach.arm<string>({
              side: "right", start, back,
              stages: Array.from({ length: (span - 8) / 2 + 1 }, (_, n): Stage => ({
                type: "goal", start: at(from + 4 + n * 2), goal: palm("right", [0.3, n % 2 === 0 ? 1.7 : 1.4, 0.4]),
              })),
            }),
            ...Groove.over({
              beats: clock.windows.slice(from / 4 + 1, (from + span) / 4 - 1),
              moves: [{ type: "bounce", knee: 25, pitch: 4 }, Groove.nod({ degrees: 10 })],
            }),
          ];
      }
    });
    return musicPlay({
      name: "djTurntableMix", music: p, clock, moves: PERFORMANCE_MOVES.deck, held: [],
      work: [
        ...[...drives].map(([articulation, keys]) => Mechanism.drive<string>({ prop: p.deck, articulation, keys })),
        ...work,
      ],
    });
  }
}
