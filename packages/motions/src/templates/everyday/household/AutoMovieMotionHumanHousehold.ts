import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHandSequenceContact,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachCourseStage,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { contactPlay } from "../../../internal/play/contactPlay";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Household actions on the performer's entered supports. */
export namespace AutoMovieMotionHumanHousehold {
  function action(
    name: string,
    decisive: string,
    phases: IAutoMovieMotionHumanPhases.IPhase<string>[],
    work: readonly IAutoMovieMotionHumanOperand[],
  ): IAutoMovieMotionHumanPlay {
    return contactPlay.sequence(name, { phases }, work, decisive);
  }

  /** Seat the bundle at its base site, steady it, then release and retract. */
  export function loadLaundry(p: ILoadLaundry): IAutoMovieMotionHumanPlay {
    return action("loadLaundry", "loaded", [
      { name: "approach", length: p.approachSeconds, fixed: true, event: false },
      { name: "loaded", length: p.dwellSeconds, fixed: true },
      { name: "released", length: p.retractSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.place({
        prop: p.bundle, side: p.side, via: p.baseSite,
        setback: p.setback, retreat: p.retreat,
        target: { type: "rest", on: p.receiving }, freedom: { type: "fixed" },
        start: "start", time: "loaded", holdEnd: "released", end: "end",
      }),
    ]);
  }

  /** Scrub out and back against the dish before lifting the sponge clear. */
  export function washDish(p: IWashDish): IAutoMovieMotionHumanPlay {
    return action("washDish", "scrubStart", [
      { name: "approach", length: p.approachSeconds, fixed: true, event: false },
      { name: "scrubStart", length: p.outSeconds, fixed: true },
      { name: "scrubTurn", length: p.backSeconds, fixed: true },
      { name: "scrubEnd", length: p.liftSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.sponge, lead: p.side, frame: p.dish,
        path: [
          { time: "scrubStart", pose: p.contact },
          { time: "scrubTurn", pose: p.far },
          { time: "scrubEnd", pose: p.contact },
          { time: "end", pose: p.clear },
        ],
      }),
    ]);
  }

  /** Raise the knife, cut on the board and lift clear without releasing it. */
  export function chopOnBoard(p: IChopOnBoard): IAutoMovieMotionHumanPlay {
    return action("chopOnBoard", "cut", [
      { name: "raise", length: p.raiseSeconds, fixed: true, event: false },
      { name: "raised", length: p.cutSeconds, fixed: true },
      { name: "cut", length: p.liftSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.knife, lead: p.side, frame: p.board,
        path: [
          { time: "raised", pose: p.raised },
          { time: "cut", pose: p.cut },
          { time: "end", pose: p.clear },
        ],
      }),
    ]);
  }

  /** Tip the held cup at the lips and dwell before lowering it. */
  export function takeMedicine(p: ITakeMedicine): IAutoMovieMotionHumanPlay {
    return action("takeMedicine", "tipped", [
      { name: "raise", length: p.raiseSeconds, fixed: true, event: false },
      { name: "atLips", length: p.tipSeconds, fixed: true },
      { name: "tipped", length: p.dwellSeconds, fixed: true },
      { name: "lower", length: p.lowerSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.cup, lead: p.side, frame: p.mouth,
        path: [
          { time: "atLips", pose: p.atLips },
          { time: "tipped", pose: p.tipped },
          { time: "lower", pose: p.tipped },
          { time: "end", pose: p.lowered },
        ],
      }),
    ]);
  }

  /** Keep the mouthpiece sealed throughout the digit press and return. */
  export function useInhaler(p: IUseInhaler): IAutoMovieMotionHumanPlay {
    return action("useInhaler", "actuated", [
      { name: "raise", length: p.raiseSeconds, fixed: true, event: false },
      { name: "sealed", length: p.pressSeconds, fixed: true },
      { name: "actuated", length: p.releaseSeconds, fixed: true },
      { name: "lower", length: p.lowerSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.move({
        prop: p.inhaler, lead: p.side, frame: p.mouth,
        path: [
          { time: "sealed", pose: p.sealed },
          { time: "lower", pose: p.sealed },
          { time: "end", pose: p.lowered },
        ],
      }),
      AutoMovieMotionHumanHand.sequence({
        side: p.side, prop: p.inhaler, start: "sealed", back: "lower",
        keys: [{ time: "actuated", digits: [p.press], stop: true }],
      }),
    ]);
  }

  /** Release at the displayed grip velocity and relax the hand as the prop falls. */
  export function dropObject(p: IDropObject): IAutoMovieMotionHumanPlay {
    return action("dropObject", "dropped", [
      { name: "hold", length: p.holdSeconds, fixed: true, event: false },
      { name: "dropped", length: p.openSeconds, fixed: true },
    ], [
      AutoMovieMotionHumanCustody.prepareLaunch({
        prop: p.prop, sides: [p.side], time: "dropped", aim: { type: "inherit" },
      }),
      AutoMovieMotionHumanHand.shape({
        side: p.side, start: "dropped", shape: "relaxed",
      }),
    ]);
  }

  /** A face of a dish scrubbed with a sponge. */
  export interface IScrub {
    /** The site of the face, +Y out of it. */
    readonly site: string;

    /** Where that site is held meanwhile, over the basin. */
    readonly held: IAutoMovieMotionFrameTarget;

    /** Metres of the round of the sponge about the site. */
    readonly radius: number;

    /** Rounds, positive from the +Z of the site to its +X. */
    readonly turns: number;

    /**
     * Seconds of all of them.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** A towel drawn over a dish that the other hand holds. */
  export interface IDry {
    readonly towel: string;

    /** The place the towel is taken by, and the place that lies on the dish, +Y out of it. */
    readonly grip: string;
    readonly face: string;

    /** Where the dish is held, the `site` of its first face there. */
    readonly held: IAutoMovieMotionFrameTarget;

    /** The two ends of the way over the dish, +Y out of it. */
    readonly from: IAutoMovieMotionFrameTarget;
    readonly to: IAutoMovieMotionFrameTarget;

    /**
     * Strokes there and back.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Where the sponge is laid down first, and the towel afterwards. */
    readonly rests: Readonly<Record<"sponge" | "towel", IAutoMovieMotionHumanCustody.IDestination>>;

    /** Seconds with the sponge to its rest, back, to the towel, up, of all strokes, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"leave" | "clear" | "reach" | "raise" | "wipe" | "lower" | "withdraw", number>>;
  }

  /** The parameters of {@link washAndDryDishes}. */
  export interface IWashDishes extends IAutoMovieMotionHumanTemplateParams {
    /** The dish and the sponge, each in its hand as the act opens. */
    readonly dish: string;
    readonly sponge: IAutoMoviePropRef<"face">;

    /** The hand with the sponge; the other one holds the dish. */
    readonly hand: AutoMovieHumanSide;

    /**
     * The faces in order.
     *
     * @minItems 1
     */
    readonly faces: readonly IScrub[];

    /** The dish held under the water, the `site` of its first face there; not rinsed when absent. */
    readonly rinse?: { readonly held: IAutoMovieMotionFrameTarget; readonly seconds: number };

    /** The dish is dried with a towel; it stays wet when absent. */
    readonly dry?: IDry;

    /** Where the dish is set down; the hand keeps it when absent. */
    readonly rest?: IAutoMovieMotionHumanCustody.IDestination;

    /** The trunk, the head, the face and the eyes during the work; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds to the first face, of each turn of the dish, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "turn" | "lower" | "withdraw", number>>;
  }

  /**
   * Scrub the faces of a dish in the hand, rinse it, dry it and set it down.
   *
   * The sponge goes round from `scrubbed1`, `scrubbed2` and on. The dish is under the water
   * from `rinsing`, the towel is on it from `wiping`, and it is set down at `dishPlaced`.
   *
   * @param props The dish, the sponge, the faces and the paces.
   * @returns The play. Water, foam and dirt are not shown.
   */
  export function washAndDryDishes(props: IWashDishes): IAutoMovieMotionHumanPlay {
    const { dish, sponge, hand, faces, rinse, dry, rest, body, pace, manner } = props;
    const first: string = faces[0]!.site;
    const scrubs: readonly string[] = faces.map((_, i) => `scrubbed${i + 1}`);
    const scrubbed: string = `${scrubs.at(-1)!}Left`;
    const ended: string = rest === undefined ? "back" : "dishDown";
    const dried: string = dry === undefined ? ended : "drying";
    const washed: string = rinse === undefined ? dried : "washed";
    const held = (site: string, target: IAutoMovieMotionFrameTarget, start: string, end: string): IAutoMovieMotionHumanReach.IStage<string> => ({
      type: "goal", start, end, goal: { effector: { type: "held", prop: dish, site }, target, align: "frame" },
    });
    const stages: readonly IAutoMovieMotionHumanReach.IStage<string>[] = [
      ...faces.map(({ site, held: at }, i) => held(site, at, scrubs[i]!, `${scrubs[i]!}Left`)),
      ...(rinse === undefined ? [] : [held(first, rinse.held, "rinsing", dried)]),
      ...(dry === undefined ? [] : [held(first, dry.held, "wiping", "wipingLeft")]),
    ];
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return workPlay({
      name: "washAndDryDishes", decisive: "scrubbed1", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "sponge", prop: sponge, hand, start: { type: "held" },
          stops: faces.map(({ site, radius, turns, seconds }, i): handledBeat.IStop => {
            const swing = (phase: number): IAutoMovieMotionHumanReachCourseStage.ICurve => ({ from: 0, waves: [{ amplitude: radius, turns, phase }] });
            return {
              name: scrubs[i]!, seconds: i === 0 ? pace.approach : pace.turn, hold: seconds,
              move: {
                type: "course", site: "face", of: { type: "site", entity: dish, site }, unit: { metres: 1 },
                place: { x: swing(0), y: 0, z: swing(90) }, forward: { x: 0, y: 0, z: 1 }, up: { x: 0, y: -1, z: 0 },
              },
            };
          }),
          ...(dry === undefined
            ? { back: pace.turn }
            : { place: { target: dry.rests.sponge, seconds: dry.pace.leave, withdraw: dry.pace.clear } }),
        }, "start", washed),
        {
          phases: rinse === undefined ? [] : [{ name: "washed", length: pace.turn, event: false }, { name: "rinsing", length: rinse.seconds }],
          operations: besides({ ...body, reached: "scrubbed1", leave: scrubbed }),
        },
        ...(dry === undefined ? [] : [handledBeat({
          name: "towel", prop: dry.towel, hand, start: { type: "taken", grip: dry.grip, reach: dry.pace.reach },
          stops: [{
            name: "wiping", seconds: dry.pace.raise, hold: dry.pace.wipe,
            move: { type: "strokes", site: dry.face, from: dry.from, to: dry.to, count: dry.count, align: "contact" },
          }],
          place: { target: dry.rests.towel, seconds: dry.pace.lower, withdraw: dry.pace.withdraw },
        }, "drying", ended)]),
        rest === undefined ? {
          phases: [{ name: "back", length: pace.withdraw, event: false }],
          operations: [AutoMovieMotionHumanReach.arm<string>({ side: free, start: "start", stages, back: "end" })],
        } : {
          phases: [{ name: "dishDown", length: pace.lower, event: false }, { name: "dishPlaced", length: pace.withdraw }],
          operations: [AutoMovieMotionHumanCustody.place<string>({
            prop: dish, side: free, target: rest, setback: 0, stages, start: "start", time: "dishPlaced", end: "end",
          })],
        },
      ],
    });
  }

  /** One piece of the work on a bed. */
  export type IBedStage = IDrawCover | ITuckCorner | IFluffPillow;

  interface IBedWork {
    /** The stem of the published instants, unlike that of any other stage. */
    readonly name: string;

    /** The trunk, the head, the face and the eyes during the stage; still when absent. */
    readonly body?: besides.IBody;
  }

  /** A cover drawn up by its edge with both hands and smoothed with both palms. */
  export interface IDrawCover extends IBedWork {
    readonly kind: "smoothSheet";

    readonly cover: string;

    /** The places of the edge the hands take. */
    readonly grips: Readonly<Record<AutoMovieHumanSide, string>>;

    /** A frame on the bed, and the cover in it as it lies and drawn up. */
    readonly on: IAutoMovieMotionFrameTarget;
    readonly lying: IAutoMovieRigidTransform;
    readonly drawn: IAutoMovieRigidTransform;

    /** Where each palm sweeps from and to, +Y out of the bed. */
    readonly sweeps: Readonly<Record<AutoMovieHumanSide, Readonly<Record<"from" | "to", IAutoMovieMotionFrameTarget>>>>;

    /**
     * Sweeps there and back.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Seconds to the edge, of the pull, to the sheet, of all sweeps and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "draw" | "lay" | "sweep" | "withdraw", number>>;
  }

  /** The edge of a sheet pushed under a mattress whose corner the other hand holds up. */
  export interface ITuckCorner extends IBedWork {
    readonly kind: "tuckCorner";

    /** The hand that pushes the sheet under. */
    readonly hand: AutoMovieHumanSide;

    /** Where the palm of the other hand takes the corner from below, +Y down out of it, and where it holds it. */
    readonly corner: Readonly<Record<"taken" | "lifted", IAutoMovieMotionFrameTarget>>;

    /** The palm of the pushing hand before the edge and under the mattress. */
    readonly push: Readonly<Record<"from" | "to", IAutoMovieMotionFrameTarget>>;

    /**
     * Pushes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Seconds to the corner, of the lift, of all pushes and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "lift" | "push" | "withdraw", number>>;
  }

  /** A pillow taken by two corners, shaken and laid down. */
  export interface IFluffPillow extends IBedWork {
    readonly kind: "fluffPillow";

    readonly pillow: IAutoMoviePropRef<"leftCornerGrip" | "rightCornerGrip">;

    /** The corner each hand takes. */
    readonly grips: Readonly<Record<AutoMovieHumanSide, "leftCornerGrip" | "rightCornerGrip">>;

    /** A frame on the bed, and the pillow in it as it lies, at both ends of a shake and laid down. */
    readonly on: IAutoMovieMotionFrameTarget;
    readonly poses: Readonly<Record<"lying" | "up" | "down" | "laid", IAutoMovieRigidTransform>>;

    /**
     * Shakes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly shakes: number;

    /** Seconds to the pillow, up, of a half shake, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "raise" | "shake" | "lay" | "withdraw", number>>;
  }

  /** The parameters of {@link makeBed}. */
  export interface IMakeBed extends IAutoMovieMotionHumanTemplateParams {
    /**
     * The pieces of the work in order.
     *
     * @minItems 1
     */
    readonly stages: readonly IBedStage[];
  }

  /**
   * Make a bed: draw the cover up and smooth it, tuck a corner in, fluff a pillow.
   *
   * With the name of each stage in front, a cover is taken at `Held`, drawn up at `Drawn`,
   * smoothed from `Smoothing` to `Smoothed`; a corner is taken at `Taken`, up at `Lifted` and
   * tucked at `Tucked`; a pillow is taken at `Held`, up at `Up`, down at `Down1` and on, and
   * laid at `Laid`.
   *
   * @param props The stages with their places and paces.
   * @returns The play. The cover keeps its form and the mattress stays where it is.
   */
  export function makeBed(props: IMakeBed): IAutoMovieMotionHumanPlay {
    const { stages, manner } = props;
    return workPlay({
      name: "makeBed", ...(manner === undefined ? {} : { manner }),
      beats: stages.map((stage, i) => {
        const from: string = i === 0 ? "start" : `${stage.name}Reach`;
        const after: string = i === stages.length - 1 ? "end" : `${stages[i + 1]!.name}Reach`;
        switch (stage.kind) {
          case "smoothSheet":
            return drawnCover(stage, from, after);
          case "tuckCorner":
            return tuckedCorner(stage, from, after);
          case "fluffPillow":
            return fluffedPillow(stage, from, after);
        }
      }),
    });
  }

  const SIDES = ["left", "right"] as const;

  /** Both hands on one thing over an instant and another one. */
  function holders(grips: Readonly<Record<AutoMovieHumanSide, string>>, start: string, end: string) {
    return SIDES.map((side) => ({ side, site: grips[side], start, end }));
  }

  /** A palm that strokes from a place to another one while it touches both. */
  function swept(
    side: AutoMovieHumanSide, { from, to }: Readonly<Record<"from" | "to", IAutoMovieMotionFrameTarget>>, count: number,
    window: Readonly<Record<"start" | "at" | "end" | "back", string>>,
  ): IAutoMovieMotionHumanOperand<string> {
    const place = (target: IAutoMovieMotionFrameTarget) => ({ effector: { type: "hand", side, surface: "palm" }, target, align: "contact" }) as const;
    return AutoMovieMotionHumanReach.arm<string>({
      side, start: window.start, back: window.back,
      stages: [
        { type: "goal", start: window.at, touch: true, goal: place(from) },
        { type: "stroke", start: window.at, end: window.end, count, stroke: { type: "between", from: place(from), to: place(to) } },
      ],
    });
  }

  function drawnCover(stage: IDrawCover, from: string, after: string): IWorkBeat {
    const { name, cover, grips, on, lying, drawn, sweeps, count, body, pace } = stage;
    return {
      phases: [
        { name: from, length: pace.reach, event: false }, { name: `${name}Held`, length: pace.draw }, { name: `${name}Drawn`, length: pace.lay },
        { name: `${name}Smoothing`, length: pace.sweep }, { name: `${name}Smoothed`, length: pace.withdraw },
      ],
      operations: [
        AutoMovieMotionHumanCustody.share<string>({
          prop: cover, frame: on, approach: "together", holders: holders(grips, `${name}Held`, `${name}Drawn`),
          path: [{ time: `${name}Held`, pose: lying }, { time: `${name}Drawn`, pose: drawn }],
        }),
        ...SIDES.map((side) => swept(side, sweeps[side], count, {
          start: `${name}Drawn`, at: `${name}Smoothing`, end: `${name}Smoothed`, back: after,
        })),
        ...besides({ ...body, start: from, reached: `${name}Held`, leave: `${name}Smoothed`, end: after }),
      ],
    };
  }

  function tuckedCorner(stage: ITuckCorner, from: string, after: string): IWorkBeat {
    const { name, hand, corner, push, count, body, pace } = stage;
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const palm = (target: IAutoMovieMotionFrameTarget) => ({ effector: { type: "hand", side: free, surface: "palm" }, target, align: "contact" }) as const;
    return {
      phases: [
        { name: from, length: pace.reach, event: false }, { name: `${name}Taken`, length: pace.lift },
        { name: `${name}Lifted`, length: pace.push }, { name: `${name}Tucked`, length: pace.withdraw },
      ],
      operations: [
        AutoMovieMotionHumanReach.arm<string>({
          side: free, start: from, back: after,
          stages: [
            { type: "goal", start: `${name}Taken`, touch: true, goal: palm(corner.taken) },
            { type: "goal", start: `${name}Lifted`, end: `${name}Tucked`, goal: palm(corner.lifted) },
          ],
        }),
        swept(hand, push, count, { start: from, at: `${name}Lifted`, end: `${name}Tucked`, back: after }),
        ...besides({ ...body, start: from, reached: `${name}Taken`, leave: `${name}Tucked`, end: after }),
      ],
    };
  }

  function fluffedPillow(stage: IFluffPillow, from: string, after: string): IWorkBeat {
    const { name, pillow, grips, on, poses, shakes, body, pace } = stage;
    const rounds: readonly number[] = Array.from({ length: shakes }, (_, i) => i + 1);
    /** The pillow goes down to the bed from the top of its last shake. */
    const raised = (round: number): string => round === 0 ? `${name}Up` : `${name}Up${round}`;
    return {
      phases: [
        { name: from, length: pace.reach, event: false }, { name: `${name}Held`, length: pace.raise },
        ...rounds.flatMap((round) => [
          { name: raised(round - 1), length: pace.shake }, { name: `${name}Down${round}`, length: pace.shake },
        ]),
        { name: raised(shakes), length: pace.lay }, { name: `${name}Laid`, length: pace.withdraw },
      ],
      operations: [
        AutoMovieMotionHumanCustody.share<string>({
          prop: pillow, frame: on, approach: "together", holders: holders(grips, `${name}Held`, `${name}Laid`),
          path: [
            { time: `${name}Held`, pose: poses.lying }, { time: raised(0), pose: poses.up },
            ...rounds.flatMap((round) => [{ time: `${name}Down${round}`, pose: poses.down }, { time: raised(round), pose: poses.up }]),
            { time: `${name}Laid`, pose: poses.laid },
          ],
        }),
        ...besides({ ...body, start: from, reached: `${name}Held`, leave: `${name}Laid`, end: after }),
      ],
    };
  }

  /** The parameters of {@link hangAndIronLaundry}. */
  export type ILaundryCare = IHang | IIron;

  /** A garment brought onto a hanger, and the hanger onto a rail. */
  export interface IHang extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "hang";

    /** The hanger, in `hand` as the act opens. */
    readonly hanger: IAutoMoviePropRef<"hook">;
    readonly hand: AutoMovieHumanSide;

    /** Where its hook is held meanwhile. */
    readonly held: IAutoMovieMotionFrameTarget;

    /** The garment, in the other hand as the act opens. */
    readonly garment: string;

    /**
     * Places of the garment and where each is brought on the hanger, in order, such as one
     * shoulder and then the other one.
     *
     * @minItems 1
     */
    readonly threads: readonly { readonly site: string; readonly at: IAutoMovieMotionFrameTarget }[];

    /** The place of the hanger that carries the garment from then on. */
    readonly carries: string;

    /** Where the hook goes. */
    readonly rail: IAutoMovieMotionHumanCustody.IDestination;

    /** The trunk, the head, the face and the eyes during the work; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds to each place, onto the hanger, back, up to the rail and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"thread" | "seat" | "clear" | "lift" | "withdraw", number>>;
  }

  /** An iron taken off its rest, led over cloth and stood up again. */
  export interface IIron extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "iron";

    readonly iron: IAutoMoviePropRef<"handle" | "soleplate" | "heelRest">;
    readonly hand: AutoMovieHumanSide;

    /** The cloth, +Y out of it, and the points of one pass in this frame, metres. */
    readonly on: IAutoMovieMotionFrameTarget;
    readonly points: readonly IAutoMovieVector3[];

    /**
     * How often the points are gone through.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly passes: number;

    /** Where the palm of the other hand holds the cloth flat, +Y out of it; it does nothing when absent. */
    readonly flat?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds the thumb holds the steam button, from the end of `pace.iron`, and seconds the
     * passes go on after it, each longer than 0; the button is not pressed when absent.
     */
    readonly steam?: Readonly<Record<"seconds" | "after", number>>;

    /** Where its heel is stood afterwards, +Y into the support and +Z to the side of the handle. */
    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /** The trunk, the head, the face and the eyes during the work; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds to the iron, down to the cloth, of the passes without `steam`, to the rest and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "lay" | "iron" | "stand" | "withdraw", number>>;
  }

  /**
   * Hang a garment on a hanger and a rail, or iron it.
   *
   * Hanging passes `threaded1` and on, `garmentPlaced` as it is on the hanger and `hung`.
   * Ironing passes `ironTaken`, goes from `ironing` to `ironingLeft` and stands the iron up at
   * `ironPlaced`. Steam blows from `steaming` to `steamed`.
   *
   * @param props The mode, the props, their places and the paces.
   * @returns The play. The garment keeps its form.
   */
  export function hangAndIronLaundry(props: ILaundryCare): IAutoMovieMotionHumanPlay {
    return props.mode === "hang" ? hung(props) : ironed(props);
  }

  function hung(props: IHang): IAutoMovieMotionHumanPlay {
    const { hanger, hand, held, garment, threads, carries, rail, body, pace, manner } = props;
    return workPlay({
      name: "hangAndIronLaundry", decisive: "hung", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "garment", prop: garment, hand: AutoMovieMotionHumanSide.other(hand), start: { type: "held" },
          stops: threads.map(({ site, at: target }, i) => ({ name: `threaded${i + 1}`, seconds: pace.thread, move: { type: "at", site, target } })),
          place: { target: { type: "mount", entity: hanger, site: carries }, seconds: pace.seat, withdraw: pace.clear },
        }, "start", "lifting"),
        {
          phases: [{ name: "lifting", length: pace.lift, event: false }, { name: "hung", length: pace.withdraw }],
          operations: [
            AutoMovieMotionHumanCustody.place<string>({
              prop: hanger, side: hand, target: rail, via: "hook", setback: 0, start: "start", time: "hung", end: "end",
              stages: [{
                type: "goal", start: "threaded1", end: "lifting", goal: { effector: { type: "held", prop: hanger, site: "hook" }, target: held, align: "frame" },
              }],
            }),
            ...besides({ ...body, reached: "threaded1", leave: "hung" }),
          ],
        },
      ],
    });
  }

  function ironed(props: IIron): IAutoMovieMotionHumanPlay {
    const { iron, hand, on, points, passes, flat, steam, rest, body, pace, manner } = props;
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return workPlay({
      name: "hangAndIronLaundry", decisive: "ironing", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "iron", prop: iron, hand, start: { type: "taken", grip: "handle", reach: pace.reach },
          stops: [{
            name: "ironing", seconds: pace.lay, hold: pace.iron,
            ...(steam === undefined ? {} : { within: [{ name: "steaming", length: steam.seconds }, { name: "steamed", length: steam.after }] }),
            move: { type: "trace", site: "soleplate", frame: on, points, rounds: passes, align: "contact" },
          }],
          place: { target: rest, via: "heelRest", seconds: pace.stand, withdraw: pace.withdraw },
        }, "start", "end"),
        {
          phases: [],
          operations: [
            ...(flat === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
              side: free, back: "end", shape: "flat",
              stages: [{
                type: "goal", start: "ironTaken", end: "ironingLeft", touch: true,
                goal: { effector: { type: "hand", side: free, surface: "palm" }, target: flat, align: "contact" },
              }],
            })]),
            ...(steam === undefined ? [] : [AutoMovieMotionHumanHand.driveHeld<string>({
              prop: iron, side: hand, by: { digit: "thumb", site: "steamButton" }, start: "ironing", time: "steaming", holdEnd: "steamed", end: "ironingLeft",
            })]),
            ...besides({ ...body, reached: "ironing", leave: "ironingLeft" }),
          ],
        },
      ],
    });
  }

  /** A plant that is watered. */
  export interface IWatered {
    /** The stem of the published instants. */
    readonly name: string;

    /** The middle of its soil, +Y up and +X the way the rose sweeps. */
    readonly at: IAutoMovieMotionFrameTarget;

    /** Metres of the rose over the soil. */
    readonly gap: number;

    /** Metres the rose goes from the middle to either side. */
    readonly sweep: number;

    /**
     * Sweeps there and back.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Seconds to the plant, and of the water, each longer than 0. */
    readonly seconds: Readonly<Record<"way" | "pour", number>>;

    /** The trunk, the head, the face and the eyes at this plant; still when absent. */
    readonly body?: besides.IBody;
  }

  /** The parameters of {@link waterPlant}. */
  export interface IWaterPlant extends IAutoMovieMotionHumanTemplateParams {
    /** The can, which between the plants stands and faces as it does when the act opens. */
    readonly can: IAutoMoviePropRef<"roseHead">;
    readonly hand: AutoMovieHumanSide;

    /** The handle it is taken by; it is in the hand as the act opens when absent. */
    readonly grip?: string;

    /** Where the palm of the other hand helps to carry it; that hand does nothing when absent. */
    readonly support?: IAutoMovieMotionFrameTarget;

    /**
     * The plants in order.
     *
     * @minItems 1
     */
    readonly plants: readonly IWatered[];

    /** Degrees the can is tilted ahead while the water runs. */
    readonly tilt: number;

    /** Where the can is set down; the hand keeps it when absent. */
    readonly rest?: IAutoMovieMotionHumanCustody.IDestination;

    /** Seconds to the can, of each tilt, down and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "tip" | "lower" | "withdraw", number>>;
  }

  /**
   * Water plants one after another from a can that goes level between them.
   *
   * With the name of each plant in front, the can is over it at `Over`, runs from `Watered`
   * to `WateredLeft` while the rose goes from side to side, and is level again at `Level`.
   *
   * @param props The can, the plants and the paces.
   * @returns The play. Water is not shown.
   */
  export function waterPlant(props: IWaterPlant): IAutoMovieMotionHumanPlay {
    const { can, hand, grip, support, plants, tilt, rest, pace, manner } = props;
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const first: string = `${plants[0]!.name}Over`;
    const last: string = `${plants.at(-1)!.name}Level`;
    return workPlay({
      name: "waterPlant", decisive: `${plants[0]!.name}Watered`, ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "can", prop: can, hand, start: grip === undefined ? { type: "held" } : { type: "taken", grip, reach: pace.reach },
          stops: plants.flatMap(({ name, at, gap, sweep, count, seconds }): readonly handledBeat.IStop[] => {
            /** The rose above the soil beside its middle, the can turned as it was. */
            const rose = (x: number): IAutoMovieMotionFrameTargetProportional => {
              const from: IAutoMovieMotionFrameTarget = { type: "proportional", of: at, x: { metres: x }, y: { metres: gap } };
              return { type: "proportional", of: { type: "site", entity: can, site: "roseHead" }, axes: "of", x: { from }, y: { from }, z: { from } };
            };
            return [
              { name: `${name}Over`, seconds: seconds.way, move: { type: "at", site: "roseHead", target: rose(sweep) } },
              {
                name: `${name}Watered`, seconds: pace.tip, hold: seconds.pour,
                move: { type: "strokes", site: "roseHead", from: { ...rose(sweep), pitch: tilt }, to: { ...rose(-sweep), pitch: tilt }, count },
              },
              { name: `${name}Level`, seconds: pace.tip, move: { type: "at", site: "roseHead", target: rose(sweep) } },
            ];
          }),
          ...(rest === undefined ? { back: pace.lower } : { place: { target: rest, seconds: pace.lower, withdraw: pace.withdraw } }),
        }, "start", "end"),
        {
          phases: [],
          operations: [
            ...(support === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
              side: free, back: "end",
              stages: [{
                type: "goal", start: first, end: last, touch: true,
                goal: { effector: { type: "hand", side: free, surface: "palm" }, target: support, align: "contact" },
              }],
            })]),
            ...plants.flatMap(({ name, body }, i) => besides({
              ...body, start: i === 0 ? "start" : `${plants[i - 1]!.name}Level`, reached: `${name}Over`, leave: `${name}WateredLeft`, end: `${name}Level`,
            })),
          ],
        },
      ],
    });
  }

  /** The joint and the handle of each thing before a window. */
  const COVERINGS = {
    curtain: { articulation: "track", handle: "leftDrawEdge" },
    curtainWand: { articulation: "track", handle: "wand" },
    blindsTilt: { articulation: "slatTilt", handle: "tiltWand" },
    blindsLift: { articulation: "cordPull", handle: "liftCord" },
    window: { articulation: "sash", handle: "handle" },
  } as const;

  /** The parameters of {@link operateCurtainsAndWindow}. */
  export type IWindowWork = ICoveringWork | ICurtainWork;

  interface ICoveringShared extends IAutoMovieMotionHumanTemplateParams {
    readonly prop: string;
    readonly hand: AutoMovieHumanSide;

    /** Where the joint stands as it is taken, in degrees or metres, or as it was staged. */
    readonly at: number | "rest";

    /**
     * The pulls or turns in order: where the joint is then, in degrees or metres, the
     * seconds of the way and of a rest after it, each longer than 0.
     *
     * @minItems 1
     */
    readonly travels: readonly { readonly travel: number; readonly seconds: number; readonly hold?: number }[];

    /** The trunk, the head, the face and the eyes meanwhile; still when absent. */
    readonly body?: besides.IBody;

    /** Seconds to the handle, on it at the end and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "settle" | "withdraw", number>>;
  }

  /** A sash, a blind or a curtain on its wand, worked by one hand. */
  export interface ICoveringWork extends ICoveringShared {
    readonly kind: Exclude<keyof typeof COVERINGS, "curtain">;

    /** Where the palm of the other hand goes along, such as beside the handle of a hung sash; it does nothing when absent. */
    readonly palm?: IAutoMovieMotionFrameTarget;
  }

  /** A curtain drawn by its leading edge, or by both of them. */
  export interface ICurtainWork extends ICoveringShared {
    readonly kind: "curtain";

    /** Whether the other hand takes the other edge, which goes the other way; one hand works when absent. */
    readonly both?: true;
  }

  /**
   * Draw a curtain, tilt or raise a blind, or open a window.
   *
   * The handle is held from `coveringHeld` to `coveringLeft`, and the joint is where each
   * travel ends at `moved1`, `moved2` and on.
   *
   * @param props The thing, its travels and the paces.
   * @returns The play. The joint stays where the last travel left it.
   */
  export function operateCurtainsAndWindow(props: IWindowWork): IAutoMovieMotionHumanPlay {
    const { prop, hand, at, travels, body, pace, manner } = props;
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return workPlay({
      name: "operateCurtainsAndWindow", decisive: "moved1", ...(manner === undefined ? {} : { manner }),
      beats: [
        drivenBeat({
          name: "covering", prop, hand, ...COVERINGS[props.kind], at, reach: pace.reach, settle: pace.settle, withdraw: pace.withdraw,
          travels: travels.map((travel, i) => ({ name: `moved${i + 1}`, ...travel })),
        }, "start", "end"),
        {
          phases: [],
          operations: [
            ...(props.kind === "curtain"
              ? props.both === undefined ? [] : [AutoMovieMotionHumanGrip.on<string>({
                  target: { type: "site", entity: prop, site: "rightDrawEdge" }, side: free, take: false,
                  start: "start", time: "coveringHeld", release: "coveringLeft", back: "end",
                })]
              : props.palm === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
                  side: free, back: "end",
                  stages: [{
                    type: "goal", start: "coveringHeld", end: "coveringLeft", touch: true,
                    goal: { effector: { type: "hand", side: free, surface: "palm" }, target: props.palm, align: "contact" },
                  }],
                })]),
            ...besides({ ...body, reached: "coveringHeld", leave: "coveringLeft" }),
          ],
        },
      ],
    });
  }

  /** One laundry placement into an open receptacle. */
  export interface ILoadLaundry {
    /** Length of the final straight approach in metres. */
    setback: number;
    /** Distance the placing hand withdraws after release in metres. */
    retreat: number;
    /** Rigid bundle already in hand. */
    bundle: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** Material site on the bundle that lands on the receiving frame. */
    baseSite: string;
    /** Fixed receiving frame inside the washer or basket. */
    receiving: IAutoMovieMotionFrameTarget;
    /** Seconds to bring the bundle to the receiving frame. */
    approachSeconds: number;
    /** Seconds to steady the bundle before release. */
    dwellSeconds: number;
    /** Seconds to open the hand and pull it clear. */
    retractSeconds: number;
  }

  /** One scrubbing pass on a supported dish. */
  export interface IWashDish {
    /** Sponge already in hand. */
    sponge: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The frame of the supported dish. */
    dish: IAutoMovieMotionFrameTarget;
    /** Sponge pose in `dish` at both ends of the scrub's round trip. */
    contact: IAutoMovieRigidTransform;
    /** Sponge pose in `dish` at the turn of the scrub. */
    far: IAutoMovieRigidTransform;
    /** Sponge pose in `dish` after lifting off. */
    clear: IAutoMovieRigidTransform;
    /** Seconds to lower onto the dish. */
    approachSeconds: number;
    /** Seconds along the outward pass. */
    outSeconds: number;
    /** Seconds along the return pass. */
    backSeconds: number;
    /** Seconds to lift off. */
    liftSeconds: number;
  }

  /** One chopping stroke through an ingredient. */
  export interface IChopOnBoard {
    /** Knife already in hand. */
    knife: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The cutting board's frame. */
    board: IAutoMovieMotionFrameTarget;
    /** Knife pose in `board` above the ingredient. */
    raised: IAutoMovieRigidTransform;
    /** Knife pose in `board` with the edge at the cutting surface. */
    cut: IAutoMovieRigidTransform;
    /** Knife pose in `board` after the edge clears the surface. */
    clear: IAutoMovieRigidTransform;
    /** Seconds to raise the knife. */
    raiseSeconds: number;
    /** Seconds for the chopping stroke. */
    cutSeconds: number;
    /** Seconds to clear the cutting surface. */
    liftSeconds: number;
  }

  /** One sip from a prepared medicine cup. */
  export interface ITakeMedicine {
    /** Medicine cup already in hand. */
    cup: string;
    /** The holding hand. */
    side: AutoMovieHumanSide;
    /** The staged mouth frame. */
    mouth: IAutoMovieMotionFrameTarget;
    /** Cup pose in `mouth` at first lip contact. */
    atLips: IAutoMovieRigidTransform;
    /** Cup pose in `mouth` tipped with the rim still at the lips. */
    tipped: IAutoMovieRigidTransform;
    /** Cup pose in `mouth` after lowering. */
    lowered: IAutoMovieRigidTransform;
    /** Seconds to reach the lips. */
    raiseSeconds: number;
    /** Seconds to tip the cup. */
    tipSeconds: number;
    /** Seconds to hold the cup tipped. */
    dwellSeconds: number;
    /** Seconds to lower the cup. */
    lowerSeconds: number;
  }

  /** One staged actuation of a held inhaler. */
  export interface IUseInhaler {
    /** Uncapped inhaler already in hand. */
    inhaler: string;
    /** The holding and pressing hand. */
    side: AutoMovieHumanSide;
    /** The staged mouth frame. */
    mouth: IAutoMovieMotionFrameTarget;
    /** Inhaler pose in `mouth` during the actuation. */
    sealed: IAutoMovieRigidTransform;
    /** Inhaler pose in `mouth` after lowering. */
    lowered: IAutoMovieRigidTransform;
    /** The pressed digit's angles or a momentary touch on the actuator frame. */
    press: IAutoMovieMotionHumanHandSequencePose | IActuatorTouch;
    /** Seconds to bring the mouthpiece to the lips. */
    raiseSeconds: number;
    /** Seconds from the seal to the pressed key. */
    pressSeconds: number;
    /** Seconds for the digit to release and return. */
    releaseSeconds: number;
    /** Seconds to lower the device. */
    lowerSeconds: number;
  }

  /** A digit touches the actuator at `actuated` and can return immediately. */
  export interface IActuatorTouch extends IAutoMovieMotionHumanHandSequenceContact {
    /** The touch ends at its key. */
    hold: false;
  }

  /** A fumble ending with one prop dropped. */
  export interface IDropObject {
    /** Prop already in hand. */
    prop: string;
    /** The hand that loses the prop. */
    side: AutoMovieHumanSide;
    /** Seconds before the grip ends. */
    holdSeconds: number;
    /** Seconds to relax the hand after release. */
    openSeconds: number;
  }
}
