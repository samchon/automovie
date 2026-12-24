import type {
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachCourseStage,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { handPlace } from "../../../internal/gesture/handPlace";
import { handDigits } from "../../../internal/hand/handDigits";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

/** Cooking at a counter and at a stove. Food is not cut, kneaded or cooked: the hands and the tools do their work. */
export namespace AutoMovieMotionHumanKitchen {
  /** The way of a blade through one cut. */
  export type ICut = IStroke | IRock;

  /** The whole edge leaves the board between two cuts. */
  export interface IStroke {
    readonly type: "stroke";

    /** Metres of the edge from the board to the middle of its way; it rises as far again. */
    readonly lift: number;

    /** Metres of the edge ahead of its middle as it meets the board; it comes back as far as it rises. */
    readonly push: number;

    /** Slope of the edge in the middle of its way, the point lower; twice that at the top and none on the board. */
    readonly slope: number;
  }

  /** The point of the knife rests on the board all the while, and the rest of the edge comes down about it. */
  export interface IRock {
    readonly type: "rock";

    /**
     * Degrees between the edge and the board when the heel is highest.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    readonly degrees: number;
  }

  interface IShared extends IAutoMovieMotionHumanTemplateParams {
    /** The hand that does the work; the tool is in it as the act opens. */
    readonly hand: AutoMovieHumanSide;

    /** The trunk, the head, the face and the eyes during the work; still when absent. */
    readonly body?: besides.IBody;
  }

  /** Three ways to cut. The numbers are authored choices. */
  export const CUTS = {
    rockDice: { type: "rock", degrees: 18 },
    pushCut: { type: "stroke", lift: 0.018, push: 0.02, slope: 0 },
    mince: { type: "stroke", lift: 0.012, push: 0, slope: 0.05 },
  } as const satisfies Record<string, ICut>;

  /** The parameters of {@link diceAndMince}. */
  export interface IDice extends IShared {
    /**
     * A knife whose `face` is the middle of its edge. A rocking cut turns about its `tip`, the place
     * of the edge by the point; both look out of the edge, with +X to the point.
     */
    readonly knife: IAutoMoviePropRef<"face" | "tip">;

    /**
     * Where the edge first meets the board, with its middle or, for a rocking cut, with its tip:
     * +Y up, +Z to the point of the knife, +X to the performer's left.
     */
    readonly at: IAutoMovieMotionFrameTarget;

    /** One of {@link CUTS} or a way of one's own. */
    readonly cut: ICut;

    /**
     * Cuts.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly cuts: number;

    /** Metres that the knife and the claw go to the side of the claw over all cuts. */
    readonly feed: number;

    /** The other hand, its fingers bent, its middle fingertip on the food. */
    readonly claw: {
      /** Metres from `at`, before the first cut: `x` away from the blade, `y` up and `z` to the point of the knife. */
      readonly place: IAutoMovieVector3;

      /** Where the fingertips point, `x` away from the blade. */
      readonly fingers: IAutoMovieVector3;

      /** Where the palm looks, `x` away from the blade. */
      readonly palm: IAutoMovieVector3;
    };

    /** Seconds to the board, of one cut and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "cut" | "withdraw", number>>;
  }

  /**
   * Cut food on a board in even strokes, with the other hand bent to a claw that goes back
   * before the blade.
   *
   * The edge lies on the board at `cutting` and again at `cut1` and on.
   *
   * @todo Waits for a change of matter along an edge. Then the food parts where the edge lies on
   *   the board at `cutting`, `cut1` and on.
   *
   * @param props The knife, the board, the way of one cut, the claw and the paces.
   * @returns The play. The knife stays in the hand.
   */
  export function diceAndMince(props: IDice): IAutoMovieMotionHumanPlay {
    const { hand, knife, at, cut, cuts, feed, claw, body, pace, manner } = props;
    const free: AutoMovieHumanSide = other(hand);
    /** Away from the blade is to the left of a knife in the right hand. */
    const away = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: hand === "right" ? x : -x,
      y,
      z,
    });
    const cycle = (
      from: number,
      amplitude: number,
      phase: number,
    ): IAutoMovieMotionHumanReachCourseStage.ICurve =>
      ({ from, waves: [{ amplitude, turns: cuts, phase }] });
    const fed: IAutoMovieMotionHumanReachCourseStage.ICurve = {
      from: 0,
      to: away({ x: feed, y: 0, z: 0 }).x,
    };
    const unit = { metres: 1 };
    /** The slope of an edge that lies flat at each cut and is twice as steep as `middle` between two. */
    const sloped = (
      middle: number,
    ): IAutoMovieMotionHumanReachCourseStage.IVector => ({
      x: 0,
      y: -1,
      z: cycle(-middle, middle, 90),
    });
    const way: Pick<IAutoMovieMotionHumanReachCourseStage, "place" | "up"> & { readonly site: "face" | "tip" } = cut.type === "rock"
      ? {
          site: "tip",
          place: { x: fed, y: 0, z: 0 },
          up: sloped(Math.tan(cut.degrees * Math.PI / 180) / 2),
        }
      : {
          site: "face",
          place: {
            x: fed,
            y: cycle(cut.lift, cut.lift, -90),
            z: cycle(0, cut.push, 90),
          },
          up: sloped(cut.slope),
        };
    return workPlay({
      name: "diceAndMince", decisive: "cutting", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "knife", prop: knife, hand, start: { type: "held" }, back: pace.withdraw,
          stops: [{
            name: "cutting", seconds: pace.approach, hold: pace.cut,
            within: Array.from({ length: cuts - 1 }, (_, i) => ({ name: `cut${i + 1}`, length: pace.cut })),
            move: {
              // The edge looks down, and its flat side to the left.
              type: "course", of: at, unit, ...way, forward: { x: 1, y: 0, z: 0 },
            },
          }],
        }, "start", "end"),
        {
          phases: [],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: free, back: "end",
              stages: [{
                type: "course", start: "cutting", end: "cuttingLeft", effector: { type: "hand", side: free, surface: "middleTip" },
                of: { type: "offset", of: at, transform: { position: away(claw.place), rotation: UNTURNED } }, unit,
                place: { x: fed, y: 0, z: 0 }, forward: away(claw.palm), up: away(claw.fingers),
              }],
            }),
            ...digits(free, "claw", "cutting", "cuttingLeft"),
            ...besides({ ...body, reached: "cutting", leave: "cuttingLeft" }),
          ],
        },
      ],
    });
  }

  const UNTURNED = { x: 0, y: 0, z: 0, w: 1 } as const;

  /** One stroke of a blade over food, or of food over a grater, gone through again and again. */
  export interface IScrape {
    /** The surface, +Y out of it. */
    readonly on: IAutoMovieMotionFrameTarget;

    /** The points of one stroke and of the way back in the frame of `on`, metres. A point with a positive Y is off it. */
    readonly points: readonly IAutoMovieVector3[];

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly strokes: number;

    /**
     * Seconds of all of them.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** The parameters of {@link peelAndGrate}. */
  export type IPrepare = IPeel | IGrate;

  /** A peeler drawn over food that the other hand holds as the act opens. */
  export interface IPeel extends IShared {
    readonly mode: "peel";

    readonly tool: IAutoMoviePropRef<"bladeEdge">;

    readonly food: string;

    /** The place of the food that is brought to `held`. */
    readonly foodSite: string;

    readonly held: IAutoMovieMotionFrameTarget;

    readonly scrape: IScrape;

    /** Sides that are peeled, with the food rolled on in the fingers between them; one when absent. */
    readonly turns?: {
      /**
       * @minimum 1
       * @multipleOf 1
       */
      readonly count: number;

      /** The round place of the food that rolls on the fingers. */
      readonly site: string;

      /**
       * Seconds of one roll.
       *
       * @exclusiveMinimum 0
       */
      readonly seconds: number;
    };

    /** Seconds until the blade is on the food, and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "withdraw", number>>;
  }

  /** Food in the hand rubbed over a grater that the other hand holds down by its top. */
  export interface IGrate extends IShared {
    readonly mode: "grate";

    readonly tool: IAutoMoviePropRef<"topHandle">;

    readonly food: string;

    /** The place of the food that lies on the grater. */
    readonly foodSite: string;

    readonly scrape: IScrape;

    /** Seconds until the food is on the grater, and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "withdraw", number>>;
  }

  /**
   * Peel food or grate it.
   *
   * Peeling begins at `peeling1`, and at `peeling2` and on after each roll. Grating begins
   * at `grating`.
   *
   * @param props The tool, the food, the strokes and the paces.
   * @returns The play. What the hands hold stays in them.
   */
  export function peelAndGrate(props: IPrepare): IAutoMovieMotionHumanPlay {
    return props.mode === "peel" ? peeled(props) : grated(props);
  }

  /** The parameters of {@link kneadAndRollDough}. */
  export type IDough = IKnead | IRoll;

  /** Dough pushed, folded and turned with both hands. */
  export interface IKnead extends Omit<IShared, "hand"> {
    readonly mode: "knead";

    /** Where both palms are at the end of each step of a round, +Y out of the dough. */
    readonly steps: Readonly<Record<"pushed" | "folded" | "turned", Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>>>;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly rounds: number;

    /** Degrees the trunk leans into each push; upright when absent. */
    readonly leanDegrees?: number;

    /** Seconds of each step, and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"push" | "fold" | "turn" | "withdraw", number>>;
  }

  /** Dough rolled out with a pin taken by both handles. */
  export interface IRoll extends Omit<IShared, "hand"> {
    readonly mode: "roll";

    readonly pin: IAutoMoviePropRef<"leftHandle" | "rightHandle">;

    /** A frame on the dough, and the pin in it as it is taken, at the far end and at the near end of a stroke. */
    readonly on: IAutoMovieMotionFrameTarget;
    readonly taken: IAutoMovieRigidTransform;
    readonly far: IAutoMovieRigidTransform;
    readonly near: IAutoMovieRigidTransform;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly rounds: number;

    /** Degrees the trunk leans into each stroke; upright when absent. */
    readonly leanDegrees?: number;

    /** Seconds to the handles, and of the way of the pin out and in. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "out" | "in", number>>;
  }

  /**
   * Knead dough or roll it out.
   *
   * A round of kneading passes `pushed1`, `folded1` and `turned1`. Rolling begins at
   * `rolling`, and a stroke passes `out1` and `in1`.
   *
   * @param props The places, the rounds and the paces.
   * @returns The play. The pin is in both hands at its end.
   */
  export function kneadAndRollDough(props: IDough): IAutoMovieMotionHumanPlay {
    return props.mode === "knead" ? kneaded(props) : rolled(props);
  }

  /** The parameters of {@link sauteAndFlipPan}. */
  export type IPanWork = IStir | ISwirl | IFlip;

  /** A round in a vessel. */
  export interface IRound {
    /** Its middle, +Y up. */
    readonly about: IAutoMovieMotionFrameTarget;

    /** Metres of its radius. */
    readonly radius: number;

    /** Rounds, positive from the +Z of `about` to its +X. */
    readonly turns: number;

    /**
     * Seconds of all of them.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** Food stirred in a vessel that the other hand steadies. */
  export interface IStir extends IShared {
    readonly mode: "stir";

    readonly utensil: string;

    /** The place of the utensil that goes round. */
    readonly tip: string;

    /** Where the +Z and the +Y of that place point, in the frame of the round. */
    readonly attitude: Readonly<Record<"forward" | "up", IAutoMovieVector3>>;

    readonly round: IRound;

    readonly vessel: string;

    /** The handle the other hand holds; it does nothing when absent. */
    readonly handle?: string;

    /** Seconds into the vessel, and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "withdraw", number>>;
  }

  /** A pan taken by its handle and led round over the stove. */
  export interface ISwirl extends IShared {
    readonly mode: "swirl";

    readonly pan: IAutoMoviePropRef<"handle" | "cookingSurface">;

    /** The round of the middle of the pan, its `about` with +Z along the handle to the performer. */
    readonly round: IRound;

    /** Where it is set down. */
    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds to the handle, up, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "way" | "withdraw", number>>;
  }

  /** A place the middle of a pan passes in a toss. */
  export interface IToss {
    /** Metres away from the performer and over the stove; negative `ahead` is toward the performer. */
    readonly ahead: number;
    readonly up: number;

    /** Degrees the pan is tilted, positive with its far edge down. */
    readonly pitch: number;

    /**
     * Seconds of the way here.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** The fingers of a hand held in a shape from one instant to another. */
  function digits(
    side: AutoMovieHumanSide, shape: handDigits.Fingers, from: string, to: string,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    const shown = handDigits(side, shape);
    return [
      AutoMovieMotionHumanHand.sequence<string>({
        side,
        back: "end",
        keys: [
          { time: from, digits: shown, stop: true },
          { time: to, digits: shown, stop: true },
        ],
      }),
    ];
  }

  function scraped(
    name: string,
    site: string,
    { on, points, strokes, seconds }: IScrape,
    way: number,
  ): handledBeat.IStop {
    return {
      name,
      seconds: way,
      hold: seconds,
      move: {
        type: "trace",
        site,
        frame: on,
        points,
        rounds: strokes,
        align: "contact",
      },
    };
  }

  function peeled(props: IPeel): IAutoMovieMotionHumanPlay {
    const { hand, tool, food, foodSite, held, scrape, turns, body, pace, manner } = props;
    const free: AutoMovieHumanSide = other(hand);
    const sides: number = turns?.count ?? 1;
    const last: string = `peeling${sides}Left`;
    return workPlay({
      name: "peelAndGrate", decisive: "peeling1", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "peeler", prop: tool, hand, start: { type: "held" }, back: pace.withdraw,
          stops: Array.from({ length: sides }, (_, i) =>
            scraped(`peeling${i + 1}`, "bladeEdge", scrape, i === 0 || turns === undefined ? pace.approach : turns.seconds)),
        }, "start", "end"),
        {
          phases: [],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: free, back: "end",
              stages: [{
                type: "goal", start: "peeling1", end: last, goal: { effector: { type: "held", prop: food, site: foodSite }, target: held, align: "frame" },
              }],
            }),
            ...(turns === undefined ? [] : Array.from({ length: sides - 1 }, (
              _,
              i,
            ) => AutoMovieMotionHumanCustody.regrip<string>({
              prop: food, side: free, move: { type: "roll", site: { type: "site", entity: food, site: turns.site } },
              start: `peeling${i + 1}Left`, end: `peeling${i + 2}`,
            }))),
            ...besides({ ...body, reached: "peeling1", leave: last }),
          ],
        },
      ],
    });
  }

  function grated(props: IGrate): IAutoMovieMotionHumanPlay {
    const { hand, tool, food, foodSite, scrape, body, pace, manner } = props;
    return workPlay({
      name: "peelAndGrate",
      decisive: "grating",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat(
          {
            name: "food",
            prop: food,
            hand,
            start: { type: "held" },
            back: pace.withdraw,
            stops: [scraped("grating", foodSite, scrape, pace.approach)],
          },
          "start",
          "end",
        ),
        steadied(tool, "topHandle", other(hand), "grating", "gratingLeft", body),
      ],
    });
  }

  /** The other hand on a thing that stands where it is, and the rest of the body meanwhile. */
  function steadied(
    prop: string, site: string, side: AutoMovieHumanSide, from: string, to: string, body: besides.IBody | undefined,
  ): IWorkBeat {
    return {
      phases: [],
      operations: [
        AutoMovieMotionHumanGrip.on<string>({
          target: { type: "site", entity: prop, site },
          side,
          start: "start",
          time: from,
          release: to,
          back: "end",
          take: false,
        }),
        ...besides({ ...body, reached: from, leave: to }),
      ],
    };
  }

  /** The numbers 1 to a count. */
  function counted(count: number): readonly number[] {
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  /** The trunk goes ahead with the first stage of every round and comes back with the next one. */
  function pressed(
    degrees: number | undefined, rounds: number, times: (
      round: number,
    ) => { start: string; reached: string; end: string },
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    return degrees === undefined ? [] : counted(rounds).flatMap((round) => {
      const { start, reached, end } = times(round);
      return besides({ start, reached, leave: reached, end, lean: degrees });
    });
  }

  function kneaded(props: IKnead): IAutoMovieMotionHumanPlay {
    const { steps, rounds, leanDegrees, body, pace, manner } = props;
    const beat = (
      name: string,
      step: keyof IKnead["steps"],
      approach: number,
    ): IHandPhrase.IBeat => ({
      name,
      approach,
      hands: (["left", "right"] as const).map((side) => ({
        side,
        at: steps[step][side],
        touch: true,
        fingers: step === "folded" ? "clasped" : "eased",
      })),
    });
    const { clock, operations } = handPhrase({
      beats: counted(rounds).flatMap((round) => [
        beat(`pushed${round}`, "pushed", pace.push),
        beat(`folded${round}`, "folded", pace.fold),
        beat(`turned${round}`, "turned", pace.turn),
      ]),
      retract: pace.withdraw,
    });
    return workPlay({
      name: "kneadAndRollDough", decisive: "pushed1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: clock.phases,
        operations: [
          ...operations,
          ...pressed(leanDegrees, rounds, (round) => ({
            start: round === 1 ? "start" : `turned${round - 1}`, reached: `pushed${round}`, end: `folded${round}`,
          })),
          ...besides({ ...body, reached: "pushed1", leave: `turned${rounds}` }),
        ],
      }],
    });
  }

  function rolled(props: IRoll): IAutoMovieMotionHumanPlay {
    const { pin, on, taken, far, near, rounds, leanDegrees, body, pace, manner } = props;
    /** The last way in ends with the act. */
    const back = (round: number): string => round === rounds
      ? "end"
      : `in${round}`;
    return workPlay({
      name: "kneadAndRollDough", decisive: "out1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: pace.reach }, { name: "rolling", length: pace.out },
          ...counted(rounds).flatMap((round) => [
            { name: `out${round}`, length: pace.in }, ...(round === rounds ? [] : [{ name: `in${round}`, length: pace.out }]),
          ]),
        ],
        operations: [
          AutoMovieMotionHumanCustody.share<string>({
            prop: pin, frame: on, approach: "together",
            holders: [{ side: "left", site: "leftHandle", start: "rolling" }, { side: "right", site: "rightHandle", start: "rolling" }],
            path: [
              { time: "rolling", pose: taken },
              ...counted(rounds).flatMap((round) => [{ time: `out${round}`, pose: far }, { time: back(round), pose: near }]),
            ],
          }),
          ...pressed(leanDegrees, rounds, (round) => ({
            start: round === 1 ? "rolling" : `in${round - 1}`, reached: `out${round}`, end: back(round),
          })),
          ...besides({ ...body, reached: "rolling", leave: "end" }),
        ],
      }],
    });
  }

  /** The dip, the snap up and back and the soft catch. The numbers are authored choices. */
  export const FLIP = {
    dipped: { ahead: 0.08, up: 0.05, pitch: 12, seconds: 0.35 },
    snapped: { ahead: -0.04, up: 0.14, pitch: -14, seconds: 0.18 },
    caught: { ahead: 0, up: 0.07, pitch: 0, seconds: 0.35 },
  } as const satisfies IFlip["toss"];

  /**
   * What lies in a pan thrown over with a snap of the wrist.
   *
   * What the scene mounts on the pan rides with it and stays on it.
   *
   * @todo Waits for the launch of a thing from a place of another held one. Then the contents
   *   leave the pan at `snapped1`, turn over in their flight and are met by it at `caught1`.
   */
  export interface IFlip extends IShared {
    readonly mode: "flip";

    readonly pan: IAutoMoviePropRef<"handle" | "cookingSurface">;

    /** Where the middle of the pan is on the stove, +Y up and +Z along the handle to the performer. */
    readonly stove: IAutoMovieMotionFrameTarget;

    /** The three places of a toss, such as {@link FLIP}. */
    readonly toss: Readonly<Record<"dipped" | "snapped" | "caught", IToss>>;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly tosses: number;

    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds to the handle, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "way" | "withdraw", number>>;
  }

  /**
   * Stir in a vessel, swirl a pan or toss what lies in it.
   *
   * Stirring begins at `stirring` and swirling at `swirling`. A toss passes `dipped1`,
   * `snapped1` and `caught1`. A pan is taken at `panTaken` and back at `panPlaced`.
   *
   * @param props The way, the vessel, its places and the paces.
   * @returns The play. A utensil stays in the hand.
   */
  export function sauteAndFlipPan(props: IPanWork): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "stir":
        return stirred(props);
      case "swirl":
        return swirled(props);
      case "flip":
        return flipped(props);
    }
  }

  function rounded(
    { about, radius, turns }: IRound, site: string, attitude: IStir["attitude"],
  ): handledBeat.ICourse {
    const swing = (
      phase: number,
    ): IAutoMovieMotionHumanReachCourseStage.ICurve => ({
      from: 0,
      waves: [{ amplitude: radius, turns, phase }],
    });
    return {
      type: "course",
      site,
      of: about,
      unit: { metres: 1 },
      place: { x: swing(0), y: 0, z: swing(90) },
      ...attitude,
    };
  }

  function stirred(props: IStir): IAutoMovieMotionHumanPlay {
    const { hand, utensil, tip, attitude, round, vessel, handle, body, pace, manner } = props;
    return workPlay({
      name: "sauteAndFlipPan",
      decisive: "stirring",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat(
          {
            name: "utensil",
            prop: utensil,
            hand,
            start: { type: "held" },
            back: pace.withdraw,
            stops: [
              {
                name: "stirring",
                seconds: pace.approach,
                hold: round.seconds,
                move: rounded(round, tip, attitude),
              },
            ],
          },
          "start",
          "end",
        ),
        handle === undefined
          ? {
              phases: [],
              operations: besides({
                ...body,
                reached: "stirring",
                leave: "stirringLeft",
              }),
            }
          : steadied(
              vessel,
              handle,
              other(hand),
              "stirring",
              "stirringLeft",
              body,
            ),
      ],
    });
  }

  /** A pan as it stands on a stove. */
  const LEVEL = {
    forward: { x: 0, y: 0, z: 1 },
    up: { x: 0, y: 1, z: 0 },
  } as const;

  /** The parameters of {@link tasteAndPlate}. */
  export type ITastePlate = ITaste | IPlate;

  function swirled(props: ISwirl): IAutoMovieMotionHumanPlay {
    const { hand, pan, round, rest, pace } = props;
    return panned(
      props,
      "swirling",
      handledBeat(
        {
          name: "pan",
          prop: pan,
          hand,
          start: { type: "taken", grip: "handle", reach: pace.reach },
          stops: [
            {
              name: "swirling",
              seconds: pace.way,
              hold: round.seconds,
              move: rounded(round, "cookingSurface", LEVEL),
            },
          ],
          place: { target: rest, seconds: pace.way, withdraw: pace.withdraw },
        },
        "start",
        "end",
      ),
    );
  }

  function flipped(props: IFlip): IAutoMovieMotionHumanPlay {
    const { hand, pan, stove, toss, tosses, rest, pace } = props;
    return panned(props, "snapped1", handledBeat({
      name: "pan", prop: pan, hand, start: { type: "taken", grip: "handle", reach: pace.reach },
      stops: counted(tosses).flatMap((round) => (["dipped", "snapped", "caught"] as const).map((
        name,
      ): handledBeat.IStop => {
        const { ahead, up, pitch, seconds } = toss[name];
        return {
          name: `${name}${round}`, seconds,
          move: {
            type: "at", site: "cookingSurface",
            // The performer is on the side of the handle, so ahead is against it.
            target: { type: "proportional", of: stove, axes: "of", y: { metres: up }, z: { metres: -ahead }, pitch: -pitch },
          },
        };
      })),
      place: { target: rest, seconds: pace.way, withdraw: pace.withdraw },
    }, "start", "end"));
  }

  function panned(
    { body, manner }: ISwirl | IFlip, decisive: string, beat: IWorkBeat,
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      name: "sauteAndFlipPan",
      decisive,
      ...(manner === undefined ? {} : { manner }),
      beats: [
        beat,
        {
          phases: [],
          operations: besides({
            ...body,
            reached: "panTaken",
            leave: "panPlaced",
          }),
        },
      ],
    });
  }

  /** Lips that blow on hot food. An authored choice. */
  export const BLOW: IAutoMovieExpressionRecipe = {
    name: "blowToCool",
    bases: [],
    channels: { mouthPucker: 0.7, mouthFunnel: 0.3, cheekPuff: 0.25 },
  };

  /** A spoon dipped, raised, cooled with breath and tasted. */
  export interface ITaste extends IShared {
    readonly mode: "taste";

    readonly utensil: string;

    /** The place of its bowl. */
    readonly bowl: string;

    /** Where the bowl is: in the vessel, before the chest, before the lips, at the lips and lowered again. */
    readonly places: Readonly<Record<"dipped" | "raised" | "cooled" | "tasted" | "judged", IAutoMovieMotionFrameTarget>>;

    /** The palm of the other hand under the bowl on its way up; it does nothing when absent. */
    readonly catch?: Omit<IHandPlace, "from">;

    /** The face that blows and the seconds of it, longer than 0; the spoon goes straight on when absent. */
    readonly blow?: { readonly face: IAutoMovieExpressionRecipe; readonly seconds: number };

    /** What the head and the face say to it, and for how long, longer than 0 seconds; nothing when absent. */
    readonly verdict?: besides.IBody & { readonly seconds: number };

    /** Seconds into the vessel, up, to the lips, of the sip, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"dip" | "raise" | "near" | "sip" | "lower" | "withdraw", number>>;
  }

  /** A portion that lies on a utensil laid on a plate, with a pinch strewn over it. */
  export interface IPlate extends IShared {
    readonly mode: "plate";

    readonly utensil: string;

    /** The place of the utensil that carries the food. */
    readonly bowl: string;

    readonly food: string;

    /** The plate and the place on it that carries the food from then on. */
    readonly plate: { readonly prop: string; readonly site: string };

    /** Where `bowl` is over the plate, on it and drawn away again. */
    readonly places: Readonly<Record<"over" | "laid" | "cleared", IAutoMovieMotionFrameTarget>>;

    /** A pinch rubbed out over the plate by the other hand; none when absent. */
    readonly garnish?: {
      readonly at: IHandPlace;

      /** The far end of each stroke. */
      readonly to: IHandPlace;

      /**
       * @minimum 1
       * @multipleOf 1
       */
      readonly count: number;

      /** Seconds to the plate and of one stroke. Each is longer than 0. */
      readonly pace: Readonly<Record<"reach" | "cycle", number>>;
    };

    /** Seconds over the plate, down, away and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"over" | "lay" | "clear" | "withdraw", number>>;
  }

  /**
   * Taste from a spoon, or lay a portion on a plate.
   *
   * Tasting passes `dipped`, `raised`, `cooled`, `tasted` and `judged`. Plating passes
   * `over`, `laid`, `cleared` and `strewn` where a pinch follows.
   *
   * @param props The utensil, its places and the paces.
   * @returns The play. The utensil stays in the hand.
   */
  export function tasteAndPlate(props: ITastePlate): IAutoMovieMotionHumanPlay {
    return props.mode === "taste" ? tasted(props) : plated(props);
  }

  function tasted(props: ITaste): IAutoMovieMotionHumanPlay {
    const { hand, utensil, bowl, places, catch: caught, blow, verdict, body, pace, manner } = props;
    const stop = (
      name: keyof ITaste["places"],
      seconds: number,
      hold?: number,
    ): handledBeat.IStop => ({
      name,
      seconds,
      move: { type: "at", site: bowl, target: places[name] },
      ...(hold === undefined ? {} : { hold }),
    });
    const free: AutoMovieHumanSide = other(hand);
    const { seconds: judging, ...judged } = verdict ?? { seconds: undefined };
    /** The spoon leaves the lips. */
    const left: string = "tastedLeft";
    return workPlay({
      name: "tasteAndPlate", decisive: "tasted", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "spoon", prop: utensil, hand, start: { type: "held" }, back: pace.withdraw,
          stops: [
            stop("dipped", pace.dip), stop("raised", pace.raise), stop("cooled", pace.near, blow?.seconds), stop("tasted", pace.near, pace.sip),
            stop("judged", pace.lower, judging),
          ],
        }, "start", "end"),
        {
          phases: [],
          operations: [
            ...(caught === undefined ? [] : [
              AutoMovieMotionHumanReach.arm<string>({
                side: free, start: "dipped", back: "judged",
                stages: [{
                  type: "goal", start: "raised", end: left,
                  goal: {
                    effector: { type: "hand", side: free, surface: "palm" }, align: "frame",
                    target: handPlace(free, { ...caught, from: { frame: { type: "site", entity: utensil, site: bowl } } }),
                  },
                }],
              }),
            ]),
            ...(blow === undefined ? [] : besides({ start: "raised", reached: "cooled", leave: "cooledLeft", end: "tasted", face: blow.face })),
            ...(verdict === undefined ? [] : besides({ ...judged, start: left, reached: "judged", leave: "judgedLeft" })),
            ...besides({ ...body, reached: "raised", leave: left, end: "judged" }),
          ],
        },
      ],
    });
  }

  function plated(props: IPlate): IAutoMovieMotionHumanPlay {
    const { hand, utensil, bowl, food, plate, places, garnish, body, pace, manner } = props;
    const cue = (name: string, approach: number): IHandPhrase.IBeat => ({
      name,
      approach,
      hands: [],
    });
    const { clock, operations } = handPhrase({
      beats: [
        cue("over", pace.over), cue("laid", pace.lay), cue("cleared", pace.clear),
        ...(garnish === undefined ? [] : [{
          name: "strewn", approach: garnish.pace.reach, repeat: { count: garnish.count, cycle: garnish.pace.cycle },
          hands: [{ side: other(hand), surface: "indexPad" as const, fingers: "moneyRub" as const, at: garnish.at, to: garnish.to }],
        }]),
      ],
      retract: pace.withdraw,
    });
    return workPlay({
      name: "tasteAndPlate",
      decisive: "laid",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: clock.phases,
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              back: "end",
              stages: (["over", "laid", "cleared"] as const).map((name) => ({
                type: "goal",
                start: name,
                goal: {
                  effector: { type: "held", prop: utensil, site: bowl },
                  target: places[name],
                  align: "frame",
                },
              })),
            }),
            AutoMovieMotionHumanCustody.transfer<string>({
              prop: food,
              to: { type: "mount", entity: plate.prop, site: plate.site },
              time: "laid",
            }),
            ...operations,
            ...besides({ ...body, reached: "over", leave: "cleared" }),
          ],
        },
      ],
    });
  }
}
