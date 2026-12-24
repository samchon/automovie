import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
} from "@automovie/interface";

import { posedDigit } from "../../../internal/hand/posedDigit";
import { heldDrive } from "../../../internal/play/heldDrive";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { heldPlace } from "../../../internal/work/heldPlace";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/**
 * Dig, plant and fish.
 *
 * The performer stands or kneels at the place as the act opens. Soil, water, line and
 * fish are not shown.
 */
export namespace AutoMovieMotionHumanOutdoor {
  /** The parameters of {@link gardenDigAndPlant}. */
  export type IGarden = IShovelDig | IPlantSeedling;

  /** Dig with a shovel in both hands and one foot on its blade. */
  export interface IShovelDig extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "shovelDig";

    readonly shovel: IAutoMoviePropRef<"grip" | "shaft" | "face">;

    /** The hand on the grip at the top; the other one holds the shaft. */
    readonly hand: AutoMovieHumanSide;

    /** Metres from the middle of the shaft to the lower hand, positive up. */
    readonly lower: number;

    /** Seconds to a shovel that stands free; both hands hold it as the act opens when absent. */
    readonly reach?: number;

    /** The foot that drives the blade. */
    readonly foot: AutoMovieHumanSide;

    /** Where that sole treads, on the shovel: +Y out of the top of the blade, +Z the way the toes point. */
    readonly tread: IAutoMovieMotionFrameTarget;

    /** Where that foot stands between two treads. */
    readonly stance: IAutoMovieMotionFrameTarget;

    /**
     * Metres the foot is lifted on its ways.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /**
     * The share of the body's weight on the blade as it goes in.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly weight: number;

    /** The frame of the poses of the shovel. */
    readonly frame: IAutoMovieMotionFrameTarget;

    /**
     * The scoops in order.
     *
     * @minItems 1
     */
    readonly scoops: readonly IScoop[];

    /** The bend as the load comes up: degrees of the knees and of the trunk ahead. */
    readonly bend: { readonly knees: number; readonly pitch: number };

    readonly pace: IDigPace;

    /** Where the shovel is at the end, in both hands. */
    readonly rest: Pose;
  }

  /** The poses of the shovel through one scoop, and the turn that empties it. */
  export interface IScoop {
    /** Its edge on the ground, at `onSoil1`, `onSoil2` and so on. */
    readonly onSoil: Pose;

    /** Driven in, at `sunk1`. */
    readonly sunk: Pose;

    /** Its handle drawn down and back, at `pried1`. */
    readonly pried: Pose;

    /** Loaded, clear of the ground, at `lifted1`. */
    readonly lifted: Pose;

    /** Over the place of the heap, at `swung1`. */
    readonly swung: Pose;

    /** Tipped over there, at `dumped1`. */
    readonly dumped: Pose;

    /** Degrees the hips and the trunk turn to the heap, positive to the left. */
    readonly turn: number;
  }

  /** Seconds of the parts of one scoop. */
  export interface IDigPace {
    /**
     * To the ground, from the start or from the last heap.
     *
     * @exclusiveMinimum 0
     */
    readonly set: number;

    /**
     * Of the foot onto the blade, and again back to the ground.
     *
     * @exclusiveMinimum 0
     */
    readonly step: number;

    /**
     * Of the drive into the ground.
     *
     * @exclusiveMinimum 0
     */
    readonly drive: number;

    /**
     * Of the lever.
     *
     * @exclusiveMinimum 0
     */
    readonly pry: number;

    /**
     * Of the load on its way up.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /**
     * Of the turn to the heap.
     *
     * @exclusiveMinimum 0
     */
    readonly swing: number;

    /**
     * Of the tip.
     *
     * @exclusiveMinimum 0
     */
    readonly tip: number;

    /**
     * Until the emptied blade leaves the heap.
     *
     * @exclusiveMinimum 0
     */
    readonly shake: number;
  }

  /** Scoop a hole with a trowel, set a seedling in it and press the soil around it, on the knees. */
  export interface IPlantSeedling extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "plantSeedling";

    /** The hand that digs. */
    readonly hand: AutoMovieHumanSide;

    /** Degrees the trunk bows from the hips over the bed. */
    readonly bow: number;

    readonly dig: IDigHole;

    readonly plant: ISetPlant;

    readonly firm: IFirmSoil;
  }

  /** A hole scooped with a trowel. */
  export interface IDigHole {
    readonly trowel: IAutoMoviePropRef<"grip" | "scoopBlade">;

    /**
     * Where the inside of the blade is, in order, +Y out of the scoop and +Z ahead of its
     * tip: into the soil, up with a load, over the heap.
     *
     * @minItems 1
     */
    readonly strokes: readonly { readonly name: string; readonly blade: IAutoMovieMotionFrameTarget; readonly seconds: number }[];

    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to the trowel; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds to where the trowel is laid.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** A plant out of its pot, held at `plantHeld`, over the hole at `plantOver` and in it at `planted`. */
  export interface ISetPlant {
    readonly seedling: IAutoMoviePropRef<"rootGrip" | "stem">;

    /** The hand under the root ball; the other one steadies the stem. */
    readonly under: AutoMovieHumanSide;

    /** Where the root ball stands over the hole, and in it. */
    readonly over: Pose;
    readonly set: Pose;

    /** The frame of both. */
    readonly frame: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to the plant.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds to over the hole.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds down into it.
     *
     * @exclusiveMinimum 0
     */
    readonly lower: number;
  }

  /** Both palms draw the soil in from `drawing` to `drawn` and press it until `firmed`. */
  export interface IFirmSoil {
    /** The surface around the stem: its origin at the stem, +Y up, +X to the performer's left. */
    readonly bed: IAutoMovieMotionFrameTarget;

    /** Metres of each palm from the stem as it starts and as it ends. */
    readonly from: number;
    readonly to: number;

    /** Metres the palms go down as they press. */
    readonly press: number;

    /**
     * Seconds from the plant to the soil.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds of the draw.
     *
     * @exclusiveMinimum 0
     */
    readonly draw: number;

    /**
     * Seconds of the press.
     *
     * @exclusiveMinimum 0
     */
    readonly push: number;

    /**
     * Seconds until the hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Dig with a shovel, or plant a seedling.
   *
   * A dig publishes for each scoop, counted from 1, `onSoil`, `trodden`, `sunk`,
   * `footBack`, `pried`, `lifted`, `swung` and `dumped`. A planting publishes the names of
   * the strokes, `trowelPlaced`, `plantHeld`, `plantOver`, `planted`, `drawing`, `drawn`
   * and `firmed`.
   *
   * @todo Waits for matter that is parted and heaped at the instants of an action. Then the
   *   soil leaves the ground on the blade, falls at `dumped` or on the heap, and closes around
   *   the plant from `drawing` on.
   * @param props What is done, the tools, where they go and the paces.
   * @returns The play. The dig ends standing with the shovel in both hands.
   */
  export function gardenDigAndPlant(props: IGarden): IAutoMovieMotionHumanPlay {
    return props.type === "shovelDig" ? dug(props) : seeded(props);
  }

  /** The parameters of {@link fishingCastAndReel}. The rod is in the hand as the act opens. */
  export type IFishing = ICast | IReel | IFightFish;

  /** Swing the rod back and snap it ahead; the index lets the line go on the way. */
  export interface ICast extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "cast";

    readonly rod: IAutoMoviePropRef<"grip">;

    /** The hand that holds it. */
    readonly hand: AutoMovieHumanSide;

    /** The way of the grip, such as one of {@link SWINGS}. */
    readonly swing: ISwing;

    /** The water that is aimed at. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** Degrees the trunk turns away from the target with the rod, positive to the left; none when absent. */
    readonly turn?: number;

    /** How the index holds the line and lets it go; {@link LINE_FINGER} when absent. */
    readonly finger?: ILineFinger;

    /**
     * Seconds back, of the wait there, of the snap, of the follow-through and of the look
     * after the line.
     */
    readonly pace: Readonly<Record<"back" | "wait" | "snap" | "follow" | "watch", number>>;
  }

  /** The index of the hand on the rod: degrees its three joints bend, from the knuckle to the tip. */
  export interface ILineFinger {
    /** Around the line, from `loaded` until the snap. */
    readonly hooked: readonly [number, number, number];

    /** Straight, from `released` on. */
    readonly open: readonly [number, number, number];
  }

  type Pose = IAutoMovieMotionHumanCustody.IKey<string>["pose"];

  function dug(props: IShovelDig): IAutoMovieMotionHumanPlay {
    const { shovel, hand, lower, reach, foot, tread, stance, lift, weight, frame, scoops, bend, pace, rest, manner } = props;
    const entered: Pose = { type: "root", entity: shovel };
    const stepping = { type: "foot", side: foot } as const;
    const held: string = reach === undefined ? "start" : "shovelHeld";
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      ...(reach === undefined ? [] : [{ name: "start", length: reach }]),
      {
        name: held,
        length: pace.set,
        ...(reach === undefined ? { event: false } : {}),
      },
    ];
    const path: IAutoMovieMotionHumanCustody.IKey<string>[] = [
      { time: held, pose: entered },
    ];
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = [
      { effector: { type: "foot", side: AutoMovieMotionHumanSide.other(foot) } },
      { effector: stepping, end: "onSoil1" },
    ];
    const trunk: IAutoMovieMotionHumanOperand<string>[] = [];
    for (const [i, scoop] of scoops.entries()) {
      const at = (instant: string): string => `${instant}${i + 1}`;
      const last: boolean = i === scoops.length - 1;
      const next: string = last ? "end" : `onSoil${i + 2}`;
      phases.push(
        { name: at("onSoil"), length: pace.step },
        { name: at("trodden"), length: pace.drive },
        { name: at("sunk"), length: pace.step },
        { name: at("footBack"), length: pace.pry },
        { name: at("pried"), length: pace.lift },
        { name: at("lifted"), length: pace.swing },
        { name: at("swung"), length: pace.tip },
        { name: at("dumped"), length: pace.shake },
        { name: at("emptied"), length: pace.set, event: false },
      );
      path.push(
        { time: at("onSoil"), pose: scoop.onSoil },
        { time: at("trodden"), pose: scoop.onSoil },
        { time: at("sunk"), pose: scoop.sunk },
        { time: at("footBack"), pose: scoop.sunk },
        { time: at("pried"), pose: scoop.pried },
        { time: at("lifted"), pose: scoop.lifted },
        { time: at("swung"), pose: scoop.swung },
        { time: at("dumped"), pose: scoop.dumped },
        { time: at("emptied"), pose: scoop.dumped },
      );
      contacts.push(
        {
          effector: stepping,
          target: tread,
          start: at("trodden"),
          end: at("sunk"),
          lift,
          load: { share: weight },
        },
        {
          effector: stepping,
          target: stance,
          start: at("footBack"),
          lift,
          ...(last ? {} : { end: next }),
        },
      );
      trunk.push(
        AutoMovieMotionHumanTrunk.crouch<string>({
          depth: { type: "knee", degrees: bend.knees },
          pitch: bend.pitch,
          start: at("footBack"),
          end: at("lifted"),
          rise: { start: at("footBack"), end: at("pried") },
          fall: { start: at("pried"), end: at("lifted") },
        }),
        AutoMovieMotionHumanTrunk.turn<string>({
          by: { type: "yaw", degrees: scoop.turn },
          share: "hips",
          start: at("lifted"),
          end: next,
          rise: { start: at("lifted"), end: at("swung") },
          fall: { start: at("emptied"), end: next },
        }),
      );
    }
    path.push({ time: "end", pose: rest });
    const closes = reach === undefined ? {} : { start: held };
    return workPlay({
      name: "gardenDigAndPlant",
      decisive: "sunk1",
      ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.support<string>({
        contacts,
        balance: "static",
        ends: "standing",
      }),
      beats: [
        {
          phases,
          operations: [
            ...trunk,
            AutoMovieMotionHumanCustody.share<string>({
              prop: shovel,
              frame,
              path,
              ...(reach === undefined ? {} : { approach: "together" }),
              holders: [
                { side: hand, site: "grip", ...closes },
                {
                  side: AutoMovieMotionHumanSide.other(hand),
                  site: "shaft",
                  along: lower,
                  ...closes,
                },
              ],
            }),
            AutoMovieMotionHumanLook.at<string>({
              target: { type: "site", entity: shovel, site: "face" },
              recruit: "head",
              start: "start",
              end: "end",
            }),
          ],
        },
      ],
    });
  }

  function seeded(
    { hand, bow, dig, plant, firm, manner }: IPlantSeedling,
  ): IAutoMovieMotionHumanPlay {
    const { trowel, strokes, rest, reach, way, withdraw } = dig;
    return workPlay({
      name: "gardenDigAndPlant",
      decisive: "planted",
      base: AutoMovieMotionHumanBase.kneel(),
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [],
          operations: [
            AutoMovieMotionHumanTrunk.bow<string>({
              angle: bow,
              start: "start",
              end: "end",
              rise: { start: "start", end: "trowelTaken" },
              fall: { start: "firmed", end: "end" },
            }),
          ],
        },
        handledBeat(
          {
            name: "trowel",
            prop: trowel,
            hand,
            start: {
              type: "taken",
              grip: "grip",
              ...(reach === undefined ? {} : { reach }),
            },
            stops: strokes.map(({ name, blade, seconds }) => ({
              name,
              seconds,
              move: { type: "at", site: "scoopBlade", target: blade },
            })),
            place: { target: rest, seconds: way, withdraw },
          },
          "start",
          "planting",
        ),
        planted(plant, firm),
      ],
    });
  }

  function planted(plant: ISetPlant, firm: IFirmSoil): IWorkBeat {
    const { seedling, under, over, set, frame } = plant;
    const place = (x: number, y: number) => ({ x, y, z: 0 });
    /** One palm from its side of the stem to beside it, then down. */
    const palm = (
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanOperand<string> => {
      const out = (metres: number): number => side === "left"
        ? metres
        : -metres;
      return AutoMovieMotionHumanReach.arm<string>({
        side,
        start: "planted",
        back: "end",
        shape: "flat",
        stages: [
          {
            type: "trace",
            effector: { type: "hand", side, surface: "palm" },
            frame: firm.bed,
            align: "contact",
            start: "drawing",
            end: "firmed",
            path: {
              type: "polyline",
              points: [
                place(out(firm.from), 0),
                place(out(firm.to), 0),
                place(out(firm.to), -firm.press),
              ],
            },
            times: ["drawing", "drawn", "firmed"],
          },
        ],
      });
    };
    return {
      phases: [
        { name: "planting", length: plant.reach, event: false },
        { name: "plantHeld", length: plant.way },
        { name: "plantOver", length: plant.lower },
        { name: "planted", length: firm.reach },
        { name: "drawing", length: firm.draw },
        { name: "drawn", length: firm.push },
        { name: "firmed", length: firm.withdraw },
      ],
      operations: [
        AutoMovieMotionHumanCustody.share<string>({
          prop: seedling,
          frame,
          approach: "together",
          holders: [
            {
              side: under,
              site: "rootGrip",
              start: "plantHeld",
              end: "planted",
            },
            {
              side: AutoMovieMotionHumanSide.other(under),
              site: "stem",
              start: "plantHeld",
              end: "planted",
            },
          ],
          path: [
            { time: "plantHeld", pose: { type: "root", entity: seedling } },
            { time: "plantOver", pose: over },
            { time: "planted", pose: set },
          ],
        }),
        palm("left"),
        palm("right"),
      ],
    };
  }

  /**
   * An index that hooks the line and lets it go. The bends are authored choices.
   *
   * @todo Waits for a soft line that a finger carries at one of its places, and that runs off
   *   a spool. Then the finger closes on the line itself, and the line flies from `released`.
   */
  export const LINE_FINGER = {
    hooked: [40, 70, 50],
    open: [15, 5, 5],
  } as const satisfies ILineFinger;

  /** Where the rod's grip is through a cast, its +X up the rod and +Y to the reel. */
  export interface ISwing {
    /** Drawn back, at `loaded`. */
    readonly loaded: Place;

    /** On the way ahead, as the index lets go, at `released`. */
    readonly released: Place;

    /** Pointing at the water, at `followed`. */
    readonly followed: Place;
  }

  /** A frame, or a place at the performer as the left hand has it; the right hand mirrors it. */
  export type Place = IAutoMovieMotionFrameTarget | heldPlace.IPlace;

  const LEFT = { x: 1, y: 0, z: 0 } as const;
  const DOWN = { x: 0, y: -1, z: 0 } as const;

  /** Authored casts of a spinning rod. `overhead` goes from eleven to ten o'clock past the ear, `sidearm` low past the hip. */
  export const SWINGS = {
    overhead: {
      loaded: {
        out: 1.2,
        up: 0.95,
        ahead: 0.25,
        y: { x: 0, y: 0.5, z: 0.866 },
        z: LEFT,
      },
      released: {
        out: 1.05,
        up: 0.95,
        ahead: 1.15,
        y: { x: 0, y: -0.5, z: 0.866 },
        z: LEFT,
      },
      followed: {
        out: 0.8,
        up: 0.2,
        ahead: 1.5,
        y: { x: 0, y: -0.966, z: 0.259 },
        z: LEFT,
      },
    },
    sidearm: {
      loaded: {
        out: 2,
        up: -0.35,
        ahead: 0.35,
        y: DOWN,
        z: { x: -0.5, y: 0, z: -0.866 },
      },
      released: {
        out: 1.6,
        up: -0.2,
        ahead: 1.1,
        y: DOWN,
        z: { x: 0.866, y: 0, z: -0.5 },
      },
      followed: { out: 0.8, up: -0.1, ahead: 1.5, y: DOWN, z: LEFT },
    },
  } as const satisfies Record<string, ISwing>;

  /** Hold the rod up and wind the line in, as one row of {@link ILeg}. */
  export interface IReel extends IAutoMovieMotionHumanTemplateParams, IWinding {
    readonly type: "reel";

    /**
     * What the rod and the crank do in order. A leg with a `grip` and no `degrees` is a
     * twitch.
     *
     * @minItems 1
     */
    readonly legs: readonly ILeg[];
  }

  /** The rod, the hand on its crank and the first way. */
  export interface IWinding {
    readonly rod: IAutoMoviePropRef<"grip" | "crank" | "handle">;

    /** The hand that holds the rod; the other one winds. */
    readonly hand: AutoMovieHumanSide;

    /** Where the grip is as the other hand takes the crank, at `crankHeld`. */
    readonly ready: Place;

    /**
     * Seconds to there.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds the hand stays on the still crank at last.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /**
     * Seconds until that hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** One stretch of work, over at the instant of its `name`. */
  export interface ILeg {
    readonly name: string;

    /** Degrees the crank turns, 360 for a whole turn; it stands still when absent. */
    readonly degrees?: number;

    /** Where the grip of the rod is at the end; it stays when absent. */
    readonly grip?: Place;

    /**
     * Seconds of it.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** Lean against a fish, pump the rod up slowly and wind fast as it goes down. */
  export interface IFightFish
    extends IAutoMovieMotionHumanTemplateParams, IWinding {
    readonly type: "fightFish";

    /**
     * Degrees the trunk leans back and the knees bend meanwhile.
     *
     * @todo Waits for a pull on a held thing that reaches its holder. Then the rod bends and
     *   the lean follows from the pull of the fish.
     */
    readonly brace: { readonly lean: number; readonly knees: number };

    /** Where the grip is with the rod up and with the rod down. */
    readonly raised: Place;
    readonly lowered: Place;

    /**
     * How often it is pumped.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly pumps: number;

    /** Seconds of each way up and of each way down. */
    readonly seconds: { readonly raise: number; readonly lower: number };

    /** Degrees the crank turns on each way down. */
    readonly degrees: number;
  }

  /**
   * Cast a spinning rod, wind the line in, or fight a fish.
   *
   * A cast publishes `loaded`, `released` and `followed`. The other two publish
   * `crankHeld`, the names of their legs and `crankLeft`. The legs of a fight are
   * `raised1`, `lowered1`, `raised2` and so on.
   *
   * @param props What is done, the rod, where it goes and the paces.
   * @returns The play. The rod stays in the hand.
   */
  export function fishingCastAndReel(
    props: IFishing,
  ): IAutoMovieMotionHumanPlay {
    const { manner } = props;
    const shared = {
      name: "fishingCastAndReel",
      ...(manner === undefined ? {} : { manner }),
    };
    if (props.type === "cast")
      return workPlay({ ...shared, beats: cast(props), decisive: "released" });
    if (props.type === "reel")
      return workPlay({ ...shared, beats: [wound(props, props.legs)], decisive: "crankHeld" });
    const { brace, raised, lowered, pumps, seconds, degrees } = props;
    const legs = Array.from({ length: pumps }, (_, i): readonly ILeg[] => [
      { name: `raised${i + 1}`, grip: raised, seconds: seconds.raise },
      { name: `lowered${i + 1}`, grip: lowered, seconds: seconds.lower, degrees },
    ]).flat();
    const braced = {
      start: "start",
      end: "end",
      rise: { start: "start", end: "crankHeld" },
      fall: { start: "crankLeft", end: "end" },
    } as const;
    return workPlay({
      ...shared,
      decisive: "raised1",
      beats: [
        {
          phases: [],
          operations: [
            AutoMovieMotionHumanTrunk.crouch<string>({
              depth: { type: "knee", degrees: brace.knees },
              pitch: 0,
              ...braced,
            }),
            AutoMovieMotionHumanTrunk.lean<string>({
              toward: { type: "heading", azimuth: 180 },
              angle: brace.lean,
              share: "hips",
              ...braced,
            }),
          ],
        },
        wound(props, legs),
      ],
    });
  }

  function cast(
    { rod, hand, swing, target, turn, finger: { hooked, open } = LINE_FINGER, pace }: ICast,
  ): readonly IWorkBeat[] {
    const at = (place: Place): handledBeat.IAt => ({
      type: "at",
      site: "grip",
      target: placed(hand, place),
    });
    return [
      handledBeat({
        name: "rod", prop: rod, hand, start: { type: "held" },
        stops: [
          { name: "loaded", seconds: pace.back, hold: pace.wait, move: at(swing.loaded) },
          { name: "released", seconds: pace.snap, move: at(swing.released) },
          { name: "followed", seconds: pace.follow, hold: pace.watch, move: at(swing.followed) },
        ],
      }, "start", "end"),
      {
        phases: [],
        operations: [
          // The index hooks the line until it lets it go.
          AutoMovieMotionHumanHand.sequence<string>({
            side: hand, prop: rod, back: "end",
            keys: [
              { time: "loaded", digits: [posedDigit("index", hooked)], stop: true },
              { time: "loadedLeft", digits: [posedDigit("index", hooked)], stop: true },
              { time: "released", digits: [posedDigit("index", open)] },
              { time: "followed", digits: [posedDigit("index", open)], stop: true },
            ],
          }),
          AutoMovieMotionHumanLook.at<string>({ target, recruit: "head", start: "start", end: "end" }),
          ...(turn === undefined ? [] : [AutoMovieMotionHumanTrunk.turn<string>({
            by: { type: "yaw", degrees: turn }, start: "start", end: "followed", righting: true,
            rise: { start: "start", end: "loaded" }, fall: { start: "loadedLeft", end: "followed" },
          })]),
        ],
      },
    ];
  }

  /** The rod in one hand and its crank in the other through the legs. */
  function wound(
    { rod, hand, ready, reach, settle, withdraw }: IWinding,
    legs: readonly ILeg[],
  ): IWorkBeat {
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "start", length: reach },
      { name: "crankHeld", length: legs[0]!.seconds },
    ];
    const effector = { type: "held", prop: rod, site: "grip" } as const;
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [];
    const keys: heldDrive.IProps["keys"][number][] = [
      { time: "crankHeld", travel: 0, stop: true },
    ];
    const still = (degrees: number | undefined): { stop?: true } => degrees === undefined
      ? { stop: true }
      : {};
    let grip: Place = ready;
    let since: string = "crankHeld";
    let turned: number = 0;
    for (const [i, leg] of legs.entries()) {
      const next: ILeg | undefined = legs[i + 1];
      phases.push({ name: leg.name, length: next?.seconds ?? settle });
      turned += leg.degrees ?? 0;
      keys.push({
        time: leg.name,
        travel: turned,
        ...still(leg.degrees),
        ...still(next?.degrees),
      });
      if (leg.grip === undefined) continue;
      stages.push({
        type: "goal",
        goal: { effector, target: placed(hand, grip), align: "frame" },
        start: since,
        ...stays(since, i, legs),
      });
      grip = leg.grip;
      since = leg.name;
    }
    phases.push({ name: "crankLeft", length: withdraw });
    stages.push({
      type: "goal",
      goal: { effector, target: placed(hand, grip), align: "frame" },
      start: since,
      end: "end",
    });
    keys.push({ time: "crankLeft", travel: turned, stop: true });
    return {
      phases,
      operations: [
        AutoMovieMotionHumanReach.arm<string>({ side: hand, start: "start", stages }),
        ...heldDrive({
          prop: rod, articulation: "crank", handle: "handle", side: AutoMovieMotionHumanSide.other(hand), keys, start: "start", time: "crankHeld", release: "crankLeft", end: "end",
        }),
      ],
    };
  }

  /** The end of the stay before leg `i` moves the rod, where legs without a `grip` came between. */
  function stays(
    since: string,
    i: number,
    legs: readonly ILeg[],
  ): { end?: string } {
    const before: string | undefined = legs[i - 1]?.name;
    return before === undefined || before === since ? {} : { end: before };
  }

  function placed(
    hand: AutoMovieHumanSide,
    place: Place,
  ): IAutoMovieMotionFrameTarget {
    return "type" in place ? place : heldPlace(hand, place);
  }
}
