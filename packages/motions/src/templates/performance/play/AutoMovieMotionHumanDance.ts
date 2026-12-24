import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { BALLET_POSITIONS } from "../../../internal/dance/BALLET_POSITIONS";
import { BALLET_SHAPES } from "../../../internal/dance/BALLET_SHAPES";
import { CELEBRATION_SHAPES } from "../../../internal/dance/CELEBRATION_SHAPES";
import { CHARLESTON_MOVES } from "../../../internal/dance/CHARLESTON_MOVES";
import { CHARLESTON_SHAPES } from "../../../internal/dance/CHARLESTON_SHAPES";
import { CLUB_GROOVES } from "../../../internal/dance/CLUB_GROOVES";
import { COUPLE_STYLES } from "../../../internal/dance/COUPLE_STYLES";
import { FOOT_SHARES } from "../../../internal/dance/FOOT_SHARES";
import { HEAD_BOB } from "../../../internal/dance/HEAD_BOB";
import { HIP_HOP_GROOVES } from "../../../internal/dance/HIP_HOP_GROOVES";
import type { IBalletPosition } from "../../../internal/dance/IBalletPosition";
import type { ICoupleFigure } from "../../../internal/dance/ICoupleFigure";
import type { IDanceRoutine } from "../../../internal/dance/IDanceRoutine";
import { PARTY_GROOVES } from "../../../internal/dance/PARTY_GROOVES";
import { POP_ROUTINES } from "../../../internal/dance/POP_ROUTINES";
import { SALSA_FIGURES } from "../../../internal/dance/SALSA_FIGURES";
import { SLOW_DANCE_HOLDS as SLOW_HOLDS } from "../../../internal/dance/SLOW_DANCE_HOLDS";
import { SLOW_DANCE_STYLE } from "../../../internal/dance/SLOW_DANCE_STYLE";
import { WALTZ_FIGURES } from "../../../internal/dance/WALTZ_FIGURES";
import { balletShapes } from "../../../internal/dance/balletShapes";
import { bearingLeg } from "../../../internal/dance/bearingLeg";
import { coupleDance } from "../../../internal/dance/coupleDance";
import { danceFace } from "../../../internal/dance/danceFace";
import { dancePlay } from "../../../internal/dance/dancePlay";
import { slowDance } from "../../../internal/dance/slowDance";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import { handDigits } from "../../../internal/hand/handDigits";
import type { contactPlay } from "../../../internal/play/contactPlay";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { AutoMovieMotionHumanGroove as Groove } from "../../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanLook as Look } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide as Side } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;
type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;
type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;

/**
 * Dances of one person, which are social, club, street and pop dances, a Charleston and
 * the basic figures of ballet, and a waltz, a salsa and a slow dance for two.
 *
 * A dance to music without `opening` and `release` starts half a beat ahead of its first beat
 * and ends half a beat after its last one with every part where it was, so it can be
 * played over and over. A routine or a figure is danced whole. For music or a scene that
 * stops inside one, `ending` says whether the dancers finish it, close on the last whole
 * step and hold, or are cut there; without it such a dance is refused, and the refusal
 * names the three.
 */
export namespace AutoMovieMotionHumanDance {
  /** The music, and a routine by name or by the author. */
  export interface IDance<Variant extends string> extends dancePlay.IMusic {
    /** The routine; the first named one of the dance when absent. */
    variant?: Variant | IDanceRoutine;
  }

  /** The routines of `partyGroove`. */
  export const PARTY = PARTY_GROOVES;

  /**
   * Dance casually at a party, stepping from side to side or swaying in place.
   *
   * @param p The tempo, the bars and the routine: `stepTouch` with the arms in the air
   *   in turn, or `swaySnap` with the fingers snapping on two and four.
   * @returns The dance.
   */
  export function partyGroove(
    p: IDance<keyof typeof PARTY_GROOVES>,
  ): IAutoMovieMotionHumanPlay {
    const { variant = "stepTouch" }: typeof p = p;
    return dancePlay({
      name: "partyGroove",
      music: p,
      routine: typeof variant === "string" ? PARTY_GROOVES[variant] : variant,
    });
  }

  /** What `musicHeadBob` adds to the nod. */
  export interface IHeadBob extends dancePlay.IMusic {
    /** The nod and the shoulders; `BOB` when absent. */
    routine?: IDanceRoutine;

    /** One foot taps the beat with its heel down; the feet stay when absent. */
    foot?: { side: AutoMovieHumanSide; /** Degrees the toes come up. */ degrees: number };

    /** The index finger of one hand taps the beat where the hand lies; it rests when absent. */
    finger?: { side: AutoMovieHumanSide; /** Degrees it comes up before each beat. */ degrees: number };
  }

  /** The routine of `musicHeadBob`. */
  export const BOB = HEAD_BOB;

  /**
   * Nod to music, standing or seated, with a tapping foot or finger if asked.
   *
   * @param p The tempo, the bars and what taps.
   * @returns The nod.
   */
  export function musicHeadBob(p: IHeadBob): IAutoMovieMotionHumanPlay {
    const { foot, finger, routine = HEAD_BOB }: typeof p = p;
    return dancePlay({
      name: "musicHeadBob",
      music: p,
      routine: {
        ...routine,
        taps: [
          ...(routine.taps ?? []),
          ...(foot === undefined ? [] : [{ part: "foot" as const, ...foot }]),
          ...(finger === undefined ? [] : [{ part: "finger" as const, ...finger }]),
        ],
      },
    });
  }

  /** The routines of `clubGroove`. */
  export const CLUB = CLUB_GROOVES;

  /**
   * Dance loosely in a club, the bent arms and the shoulders marking the beat.
   *
   * @param p The tempo, the bars and the routine: `stepTap` or `weightShift` over
   *   planted feet.
   * @returns The dance.
   */
  export function clubGroove(
    p: IDance<keyof typeof CLUB_GROOVES>,
  ): IAutoMovieMotionHumanPlay {
    const { variant = "stepTap" }: typeof p = p;
    return dancePlay({
      name: "clubGroove",
      music: p,
      routine: typeof variant === "string" ? CLUB_GROOVES[variant] : variant,
    });
  }

  /** The routines of `hipHopGroove`. */
  export const HIP_HOP = HIP_HOP_GROOVES;

  /**
   * Dance hip-hop, low in the knees, with hits that stop on the beat.
   *
   * @param p The tempo, the bars and the routine: `crossWave` with a cross step and a
   *   wave from the shoulder to the fingers, or `isolation` over planted feet.
   * @returns The dance.
   */
  export function hipHopGroove(
    p: IDance<keyof typeof HIP_HOP_GROOVES>,
  ): IAutoMovieMotionHumanPlay {
    const { variant = "crossWave" }: typeof p = p;
    return dancePlay({
      name: "hipHopGroove",
      music: p,
      routine: typeof variant === "string" ? HIP_HOP_GROOVES[variant] : variant,
    });
  }

  /** The routines of `popChoreo`. */
  export const POP = POP_ROUTINES;

  /**
   * Dance a short pop routine.
   *
   * @param p The tempo, the bars and the routine: `robot`, `disco` or `popChorus` with
   *   finger hearts and a victory sign.
   * @returns The dance.
   */
  export function popChoreo(
    p: IDance<keyof typeof POP_ROUTINES>,
  ): IAutoMovieMotionHumanPlay {
    const { variant = "popChorus" }: typeof p = p;
    return dancePlay({
      name: "popChoreo",
      music: p,
      routine: typeof variant === "string" ? POP_ROUTINES[variant] : variant,
    });
  }

  /** The shapes of `celebratoryDance`. */
  export const CELEBRATION: Readonly<Record<"loaded" | "air" | "turning", Shape>> = CELEBRATION_SHAPES;

  /** The face of `celebratoryDance` and `jazzCharleston`. */
  export const GRIN: IAutoMovieExpressionRecipe = GESTURE_FACES.grin;

  /** Inputs of `celebratoryDance`. */
  export interface ICelebration extends Omit<
    dancePlay.IMusic,
    "energy" | "meter" | "ending"
  > {
    /** The foot the spin turns on. */
    pivot: AutoMovieHumanSide;

    /** Fists or open hands in the air. */
    hands: "fist" | "eased";

    /** The shapes passed through; `CELEBRATION` when absent. */
    shapes?: Readonly<Record<"loaded" | "air" | "turning", Shape>>;

    /** The face from the first beat to the last; `GRIN` when absent. */
    face?: IAutoMovieExpressionRecipe;
  }

  /**
   * Celebrate: in every bar two hops that leave the floor on one and two with the
   * arms up, and a whole turn on one foot over three and four.
   *
   * A hop lasts half a beat, and its height follows from that: the faster the music,
   * the lower the hop.
   *
   * @param p The tempo, the bars, the pivot foot and the hands.
   * @returns The dance.
   */
  export function celebratoryDance(p: ICelebration): IAutoMovieMotionHumanPlay {
    const { pivot, hands, shapes = CELEBRATION_SHAPES, face = GRIN }: typeof p = p;
    const clock = Groove.clock({ ...p, count: p.bars * 4, parts: 4 });
    const { at } = clock;
    const bars: readonly { from: number; yaw: number }[] =
      Array.from({ length: p.bars }, (_, n) => ({
        from: n * 16,
        yaw: n * 360,
      }));
    // The turning shape is authored on the left foot, and the turn with it.
    const own = pivot === "right" ? { mirrored: true } : {};
    const key = (part: number, shape: Shape, yaw: number): Key => ({
      time: at(part),
      posture: { ...shape, trunk: { ...shape.trunk, yaw } },
      ...own,
    });
    const foot = (side: AutoMovieHumanSide): readonly Contact[] => [
      ...bars.flatMap(({ from }): readonly Contact[] => [
        { effector: { type: "foot", side }, start: from === 0 ? "start" : at(from - 3), end: at(from) },
        { effector: { type: "foot", side }, start: at(from + 2), end: at(from + 4) },
        { effector: { type: "foot", side }, start: at(from + 6), end: at(from + 8) },
        ...(side === pivot
          ? [{
            effector: { type: "foot" as const, side, point: "ball" as const }, kind: "pivot" as const,
            start: at(from + 8), end: at(from + 13),
          }]
          : []),
      ]),
      { effector: { type: "foot", side }, start: at(p.bars * 16 - 3), end: "end" },
    ];
    return supportedPlay({
      name: "celebratoryDance", phases: clock.phases, decisive: "beat.1",
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      base: Base.support<string>({
        contacts: [...foot("left"), ...foot("right")],
        keys: [
          { time: "start", posture: "entered", stop: true },
          ...bars.flatMap(({ from, yaw }): readonly Key[] => [
            key(from - 1, shapes.loaded, yaw), key(from + 1, shapes.air, yaw),
            key(from + 3, shapes.loaded, yaw), key(from + 5, shapes.air, yaw),
            key(from + 7, shapes.loaded, yaw), key(from + 10, shapes.turning, yaw + 180),
            // The turn is over as the other foot comes down.
            key(from + 13, shapes.loaded, yaw + 360),
          ]),
          { time: "end", posture: { trunk: { yaw: p.bars * 360 } }, ...own, stop: true },
        ],
        flights: bars.flatMap(({ from }) => [
          { start: at(from), end: at(from + 2) }, { start: at(from + 4), end: at(from + 6) },
        ]),
        balance: "free", ends: "standing",
      }),
      work: [
        ...(["left", "right"] as const).map((side) => Hand.sequence<string>({
          side, start: "start", back: "end",
          keys: ["beat.1", at(p.bars * 16 - 3)].map((time) => ({ time, digits: handDigits(side, hands), stop: true })),
        })),
        danceFace(face, clock),
      ],
    });
  }

  /** The shapes of `jazzCharleston`. */
  export const CHARLESTON: Readonly<Record<"home" | "ahead" | "behind", Shape>> = CHARLESTON_SHAPES;

  /** What the head and the shoulders do in `jazzCharleston`. */
  export const CHARLESTON_OVER = CHARLESTON_MOVES;

  /** Inputs of `jazzCharleston`. */
  export interface ICharleston extends Omit<
    dancePlay.IMusic,
    "meter" | "ending"
  > {
    /** The shapes passed through; `CHARLESTON` when absent. */
    shapes?: Readonly<Record<"home" | "ahead" | "behind", Shape>>;

    /** What else moves on the beat; `CHARLESTON_OVER` when absent. */
    moves?: readonly Groove.IMove[];

    /** The face from the first beat to the last; `GRIN` when absent. */
    face?: IAutoMovieExpressionRecipe;
  }

  /**
   * Dance a Charleston: the right leg kicks ahead on one and is home on two, the left
   * one kicks behind on three and is home on four.
   *
   * The bent arms swing against the legs, and the feet on the floor swivel on their
   * balls between turned in and turned out.
   *
   * @param p The tempo, the bars and how large the nod and the shoulders are.
   * @returns The dance.
   */
  export function jazzCharleston(p: ICharleston): IAutoMovieMotionHumanPlay {
    const { shapes = CHARLESTON_SHAPES, moves = CHARLESTON_MOVES, face = GRIN }: typeof p = p;
    const clock = Groove.clock({ ...p, count: p.bars * 4, parts: 4 });
    const { at } = clock;
    const bars: readonly number[] = Array.from(
      { length: p.bars },
      (_, n) => n * 16,
    );
    // Each foot is down but for its own kick, from half a beat ahead to the next beat.
    const foot = (side: AutoMovieHumanSide, kick: number): readonly Contact[] =>
      [...bars, p.bars * 16].map(
        (from, n): Contact => ({
          effector: { type: "foot", side, point: "ball" },
          kind: "pivot",
          start: n === 0 ? "start" : at(from - 16 + kick + 4),
          end: n === p.bars ? "end" : at(from + kick - 1),
        }),
      );
    const key = (part: number, posture: Shape): Key => ({
      time: at(part),
      posture,
    });
    return supportedPlay({
      name: "jazzCharleston", phases: clock.phases, decisive: "beat.1",
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      base: Base.support<string>({
        contacts: [...foot("right", 0), ...foot("left", 8)],
        keys: [
          { time: "start", posture: "entered", stop: true },
          ...bars.flatMap((from): readonly Key[] => [
            key(from, shapes.ahead), key(from + 4, shapes.home), key(from + 8, shapes.behind), key(from + 12, shapes.home),
          ]),
          { time: "end", posture: "entered", stop: true },
        ],
        balance: "free", ends: "standing",
      }),
      work: [
        ...Groove.over({
          beats: clock.windows, moves,
          ...(p.energy === undefined ? {} : { energy: p.energy }),
        }),
        danceFace(face, clock),
      ],
    });
  }

  /** The feet of `balletFundamentals`. */
  export const POSITIONS = BALLET_POSITIONS;

  /** The shapes of `balletFundamentals`. */
  export const BALLET = BALLET_SHAPES;

  /** Inputs of `balletFundamentals`. */
  export interface IBallet extends IAutoMovieMotionHumanTemplateParams {
    /** The figure; `phrase` goes from plie through releve and pirouette to an arabesque. */
    figure: "plie" | "releve" | "pirouette" | "arabesque" | "phrase";

    /** The working leg; the right when absent. */
    side?: AutoMovieHumanSide;

    /** The feet at the start; the fourth for figures that turn and the first otherwise when absent. */
    position?: keyof typeof BALLET_POSITIONS | IBalletPosition;

    /** How deep a plie goes; `demi` when absent. */
    depth?: "demi" | "grand";

    /** Whole turns of a pirouette; 1 when absent. */
    turns?: number;

    /**
     * Degrees each leg is turned out at the hip, in the feet and in the shapes; 45 when absent.
     *
     * @minimum 35
     * @maximum 90
     */
    turnout?: number;

    /**
     * Degrees the working leg goes up behind in an arabesque, from hanging down; 75 when absent.
     *
     * @minimum 30
     * @maximum 90
     */
    extensionDegrees?: number;

    /**
     * Degrees of `extensionDegrees` the hip itself opens; the pelvis tips ahead over the
     * standing leg by the rest. 30 when absent, as far as a hip opens without it.
     *
     * @minimum 0
     */
    hipDegrees?: number;

    /** The shapes passed through; `BALLET` when absent. */
    shapes?: Readonly<Record<keyof typeof BALLET_SHAPES, Shape>>;

    /** What the eyes stay on through a turn; a point five metres ahead at eye height when absent. */
    spotTarget?: IAutoMovieMotionFrameTarget;

    /**
     * Metres each foot clears the floor on its way into the position.
     *
     * @exclusiveMinimum 0
     */
    lift: number;

    /** Seconds to take the position. */
    prepare: number;

    /** Seconds of the figure. */
    duration: number;
  }

  /**
   * Do a basic figure of ballet with the legs turned out from the hips.
   *
   * A pirouette turns toward the working leg. In each turn the head stays on its spot
   * for the first quarter, comes round faster than the body through the half behind it
   * and is on the spot again for the last quarter.
   *
   * @param p The figure, the working leg, the depth, the turns and the seconds.
   * @returns The figure, ending in the position it started from or in the arabesque.
   */
  export function balletFundamentals(p: IBallet): IAutoMovieMotionHumanPlay {
    const working: AutoMovieHumanSide = p.side ?? "right";
    const support: AutoMovieHumanSide = Side.other(working);
    const turns: number = p.turns ?? 1;
    const { turnout = 45, extensionDegrees = 75, hipDegrees = 30 }: typeof p = p;
    const { stand, demi, grand, releve, passe, arabesque } = p.shapes ??
      balletShapes(turnout);
    /**
     * Degrees the pelvis and the trunk tip ahead over the standing leg.
     *
     * @todo Waits for a goal on the direction of a limb that the joints between it and the
     *   bearing foot share. Then the figure states that direction alone and leaves the hip,
     *   the pelvis and the back to the compiler.
     */
    const over: number = extensionDegrees - hipDegrees;
    const extended: Shape = {
      ...arabesque,
      trunk: { ...arabesque.trunk, pitch: over },
      left: {
        ...arabesque.left,
        ...bearingLeg({ knee: 0, ankle: 0, turn: turnout, pitch: over }),
      },
      right: { ...arabesque.right, hip: -hipDegrees },
    };
    const turned = (shape: Shape, yaw: number): Shape => ({
      ...shape,
      trunk: { ...shape.trunk, yaw },
    });
    // Toward the right for a right working leg; the mirrored postures turn the other way.
    const round: number = turns * -360;
    const figures: Readonly<Record<Exclude<IBallet["figure"], "phrase">, readonly IBalletBeat[]>> = {
      plie: [
        { name: "sink", share: 1, shape: p.depth === "grand" ? grand : demi, stance: "both" },
        { name: "straighten", share: 1, shape: stand, stance: "both" },
      ],
      releve: [
        { name: "rise", share: 1, shape: releve, stance: "both" },
        { name: "balance", share: 1, shape: releve, stance: "both" },
        { name: "lower", share: 1, shape: stand, stance: "both" },
      ],
      pirouette: [
        { name: "load", share: 1, shape: demi, stance: "both" },
        ...Array.from({ length: turns }, (_, n): readonly IBalletBeat[] => [
          { name: `leave${n + 1}`, share: 0.25, shape: turned(passe, (n + 0.25) * -360), stance: "turn" },
          { name: `whip${n + 1}`, share: 0.5, shape: turned(passe, (n + 0.75) * -360), stance: "turn" },
          { name: `home${n + 1}`, share: 0.25, shape: turned(passe, (n + 1) * -360), stance: "turn" },
        ]).flat(),
        { name: "land", share: 1, shape: turned(demi, round), stance: "both" },
        { name: "finish", share: 0.7, shape: turned(stand, round), stance: "both" },
      ],
      arabesque: [
        { name: "extend", share: 1.2, shape: extended, stance: "one" },
        { name: "poise", share: 1, shape: extended, stance: "one" },
      ],
    };
    const beats: readonly IBalletBeat[] = p.figure === "phrase"
      ? [
        ...figures.plie, ...figures.releve, ...figures.pirouette,
        // The arabesque keeps the heading the turns ended on.
        ...figures.arabesque.map((beat) => ({ ...beat, shape: turned(beat.shape, round) })),
      ]
      : figures[p.figure];
    const whole: number = beats.reduce((sum, { share }) => sum + share, 0);
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      ...(["shift", "supportSet", "workingSet"] as const).map((name) =>
        ({ name, length: { type: "part" as const, of: p.prepare, share: 1 / 3 }, event: false })),
      ...beats.map(({ name, share }) => ({ name, length: { type: "part" as const, of: p.duration, share: share / whole } })),
    ];
    const ends = (index: number): string => beats[index + 1]?.name ?? "end";
    const position: IBalletPosition = typeof p.position === "object"
      ? p.position
      : BALLET_POSITIONS[p.position ?? (p.figure === "pirouette" || p.figure === "phrase" ? "fourth" : "first")];
    const foot = (side: AutoMovieHumanSide): readonly Contact[] => {
      const { out, ahead } = side === working
        ? position.working
        : position.support;
      const sign: number = Side.sign(side);
      const target: IAutoMovieMotionFrameTarget = {
        type: "proportional", axes: "of",
        // The heel stands in its place and the foot turns out about it.
        of: {
          type: "proportional", of: { type: "root" }, axes: "heading", yaw: turnout * sign,
          ...(out === undefined ? {} : {
            x: { shares: { footLength: sign * (out.footLength ?? 0), footBreadth: sign * (out.footBreadth ?? 0) } },
          }), ...(ahead === undefined ? {} : { z: { shares: ahead } }),
        },
        z: { shares: { footLength: FOOT_SHARES.ball, footBreadth: -FOOT_SHARES.heelHalf } },
      };
      const contacts: Contact[] = [
        {
          effector: { type: "foot", side },
          start: "start",
          end: side === working ? "supportSet" : "shift",
        },
      ];
      const placed = side === working ? "workingSet" : "supportSet";
      for (const [index, { name, stance }] of beats.entries()) {
        if (stance !== "both" && side === working) continue;
        const kind: "bear" | "pivot" = stance === "turn" ? "pivot" : "bear";
        const last: Contact | undefined = contacts[contacts.length - 1];
        // A foot that stays down in the same way keeps one contact.
        if (index > 0 && last?.end === name && last.kind === kind)
          last.end = ends(index);
        else contacts.push({
          effector: { type: "foot", side, point: "ball" }, kind, start: index === 0 ? placed : name, end: ends(index),
          ...(contacts.length > 1 ? {} : { lift: p.lift }),
          ...(contacts.length > 1 && side === support ? {} : { target }),
        });
      }
      return contacts;
    };
    const mirrored = working === "left" ? { mirrored: true } : {};
    return supportedPlay({
      name: "balletFundamentals", phases, decisive: beats[0]!.name,
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      base: Base.support<string>({
        contacts: [...foot(support), ...foot(working)],
        keys: [
          { time: "start", posture: "entered", stop: true },
          { time: beats[0]!.name, posture: stand, ...mirrored, stop: true },
          ...beats.map(({ shape }, index): Key => ({
            time: ends(index), posture: shape, ...mirrored, ...(index === beats.length - 1 ? { stop: true } : {}),
          })),
        ],
        ends: "standing",
      }),
      work: beats.flatMap(({ name }, index) => {
        const home: boolean = name.startsWith("home");
        if (!home && !name.startsWith("leave")) return [];
        return [Look.at<string>({
          target: p.spotTarget ?? {
            type: "proportional",
            // The body has a quarter still to turn as the head is home.
            of: {
              type: "proportional", of: { type: "root" }, axes: "heading",
              ...(home ? { yaw: working === "right" ? -90 : 90 } : {}),
            },
            y: { shares: { eyeHeight: 1, hipHeight: -1 } }, z: { metres: 5 },
          },
          start: name, end: ends(index), recruit: "head", track: "frozen",
        })];
      }),
    });
  }

  /** Inputs of a dance for two. */
  export interface ICouple<
    Figure extends string,
  > extends Omit<dancePlay.IMusic, "meter" | "opening" | "release"> {
    /** Who leads, and dances alone when nobody follows. */
    leader: Omit<contactPlay.Role, "role">;

    /** Who follows, facing the leader; the leader practises alone when absent. */
    follower?: Omit<contactPlay.Role, "role">;

    /**
     * The floor halfway between the two as they stand, +Z the way the leader faces and +Y
     * up. Every step is placed from it, so stage both beside it with their feet together.
     */
    floor: IAutoMovieMotionFrameTarget;

    /**
     * The figures in order, by name or by the author, danced over and over; the first
     * named one of the dance when absent. A named figure takes two bars, so an odd number
     * of bars needs an `ending`.
     */
    figures?: readonly (Figure | ICoupleFigure)[];

    /** Metres between the tips of the toes of the two; 0.06 in a waltz and 0.2 in a salsa when absent. */
    gapMetres?: number;

    /** How the figures are danced, such as the rise, the hips and the place of the hands; `STYLES` when absent. */
    style?: coupleDance.IStyle;

    /** Seconds to take hold of each other. A cue track has its own wait instead. */
    opening: number;

    /** Seconds after the music to let go and close the feet; a dance that is cut has none. */
    release: number;
  }

  /** One stretch of a ballet figure, which ends in a shape. */
  interface IBalletBeat {
    name: string;
    share: number;
    shape: Shape;

    /** On both feet, on one, or turning on one. */
    stance: "both" | "one" | "turn";
  }

  /** How `waltz` and `salsa` are danced. */
  export const STYLES = COUPLE_STYLES;

  /** The figures of `waltz`. */
  export const WALTZ = WALTZ_FIGURES;

  /** The figures of `salsa`. */
  export const SALSA = SALSA_FIGURES;

  /**
   * Waltz: three beats to a bar, down into the knees on one and up on the balls of the
   * feet on two and three.
   *
   * @param p The two dancers, the floor between them, the tempo, the bars and the
   *   figures: `basic`, `turnLeft`, `turnRight` and `underarmTurn`.
   * @returns The leader's part, and the follower's when there is one.
   */
  export function waltz(
    p: ICouple<keyof typeof WALTZ_FIGURES>,
  ): readonly IAutoMovieMotionHumanPlay[] {
    const { figures = ["basic"], gapMetres = 0.06, style = COUPLE_STYLES.waltz, floor, leader, follower }: typeof p = p;
    return coupleDance({
      name: "waltz",
      music: p,
      style,
      leader,
      floor,
      gapMetres,
      ...(follower === undefined ? {} : { follower }),
      figures: figures.map((figure) =>
        typeof figure === "string" ? WALTZ_FIGURES[figure] : figure,
      ),
    });
  }

  /**
   * Salsa: steps on one, two and three and on five, six and seven, with the hips crossing
   * over the foot that lands.
   *
   * @param p The two dancers, the floor between them, the tempo, the bars and the
   *   figures: `basic`, `side`, `turnLeft`, `turnRight`, `underarmTurn` and
   *   `crossbodyLead`.
   * @returns The leader's part, and the follower's when there is one.
   */
  export function salsa(
    p: ICouple<keyof typeof SALSA_FIGURES>,
  ): readonly IAutoMovieMotionHumanPlay[] {
    const { figures = ["basic"], gapMetres = 0.2, style = COUPLE_STYLES.salsa, floor, leader, follower }: typeof p = p;
    return coupleDance({
      name: "salsa",
      music: p,
      style,
      leader,
      floor,
      gapMetres,
      ...(follower === undefined ? {} : { follower }),
      figures: figures.map((figure) =>
        typeof figure === "string" ? SALSA_FIGURES[figure] : figure,
      ),
    });
  }

  /** How `slowDanceSway` is danced. */
  export const SLOW_DANCE = SLOW_DANCE_STYLE;

  /** The named holds of `slowDanceSway`. */
  export const SLOW_DANCE_HOLDS = SLOW_HOLDS;

  /** Inputs of `slowDanceSway`. */
  export interface ISlowDance extends Omit<
    dancePlay.IMusic,
    "meter" | "opening" | "release" | "ending"
  > {
    /** Who has the arms around the other one's back, and steps to the left first. */
    first: Omit<contactPlay.Role, "role">;

    /** The other one, facing the first. */
    second: Omit<contactPlay.Role, "role">;

    /**
     * The floor halfway between the two as they stand, +Z the way the first one faces and
     * +Y up. They turn about it, so stage both beside it with their feet together.
     */
    floor: IAutoMovieMotionFrameTarget;

    /**
     * How they hold each other.
     *
     * - `waistNeck`: the first one's palms on the small of the back, and the second one's
     *   arms over the shoulders with the hands behind the neck.
     * - `closeClasp`: one pair of hands joined beside the shoulder and the other two on the
     *   back and the shoulder.
     *
     * An author's own lists what each lays on the other, as `SLOW_DANCE_HOLDS` does.
     */
    holdStyle: keyof typeof SLOW_HOLDS | slowDance.IHolds;

    /**
     * Which cheek the second one lays on the same cheek of the first, the right one when
     * true, rising on the balls of the feet or bending the knees for the height that is
     * missing; none when absent.
     */
    cheekProximity?: boolean | AutoMovieHumanSide;

    /** Degrees the couple turns in all, positive to the first one's left; the feet stay when absent. */
    turnDegrees?: number;

    /** Metres between the tips of the toes of the two; 0.03 when absent. */
    gapMetres?: number;

    /** Metres between the breastbones of the two; 0.04 when absent. */
    chestGapMetres?: number;

    /** The steps, the sway and the place of joined hands; `SLOW_DANCE` when absent. */
    style?: slowDance.IStyle;

    /** Seconds to come into the arms. A cue track has its own wait instead. */
    opening: number;

    /** Seconds after the music to part. */
    release: number;
  }

  /**
   * Sway together in each other's arms, the weight going from foot to foot on one and
   * three and the feet turning the couple by a little each time.
   *
   * @param p The two dancers, the floor between them, the tempo, the bars, the hold, the
   *   turn and whether the cheeks touch.
   * @returns The first one's part and the second one's.
   */
  export function slowDanceSway(
    p: ISlowDance,
  ): readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay] {
    const { first, second, floor, holdStyle, cheekProximity = false, turnDegrees = 0, gapMetres = 0.03, chestGapMetres = 0.04, style = SLOW_DANCE_STYLE }: typeof p = p;
    return slowDance({
      music: p,
      first,
      second,
      floor,
      turnDegrees,
      gapMetres,
      chestGapMetres,
      style,
      holds: typeof holdStyle === "string" ? SLOW_HOLDS[holdStyle] : holdStyle,
      cheek: typeof cheekProximity === "string"
        ? cheekProximity
        : cheekProximity
          ? "right"
          : undefined,
    });
  }
}
