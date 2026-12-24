import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
} from "@automovie/interface";

import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/**
 * Open and close cartons.
 *
 * The performer stands within reach of the box as the act opens. Carry it there and away
 * with `AutoMovieMotionHumanCarrying`.
 */
export namespace AutoMovieMotionHumanLogistics {
  /** The parameters of {@link unboxAndPackBox}. */
  export type IBoxWork = IUnbox | IPackAndTape;

  /** Cut the seam of a carton open, lay the flaps back and take the contents out. */
  export interface IUnbox extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "unbox";

    readonly box: string;

    /** The hand that cuts, and takes the contents out. */
    readonly hand: AutoMovieHumanSide;

    readonly cut: ICut;

    /**
     * The flaps in the order they open. The upper ones come first.
     *
     * @minItems 1
     */
    readonly folds: readonly IFold[];

    /** What is taken out; nothing when absent. */
    readonly contents?: IContents;
  }

  /** A cut along the seam with a snap-off cutter. */
  export interface ICut {
    readonly cutter: IAutoMoviePropRef<"grip" | "bladeSliderPad" | "bladeTip">;

    /** Where its grip is, clear of the box, while the thumb slides the blade out and in. */
    readonly ready: IAutoMovieMotionFrameTarget;

    /**
     * Where the blade's tip goes in and where it comes out, +Y the way the blade points.
     * The cut runs straight between them, away from the hand on the box.
     */
    readonly blade: { readonly from: IAutoMovieMotionFrameTarget; readonly to: IAutoMovieMotionFrameTarget };

    /** Where the other palm keeps the box, +Y out of the box; that hand stays free when absent. */
    readonly steady?: IAutoMovieMotionFrameTarget;

    /** Where the cutter is laid. */
    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to the cutter; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of each way before and after the cut.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds the thumb slides the blade out, and again in.
     *
     * @exclusiveMinimum 0
     */
    readonly slide: number;

    /**
     * Seconds of the cut.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds until the hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** One flap, or two opposite ones at once, held at `<name>Held` and turned at `<name>`. */
  export interface IFold extends Pick<
    drivenBeat.IDriven,
    "reach" | "settle" | "withdraw"
  > {
    /** The stem of the published instants. */
    readonly name: string;

    /** The flap of each hand, by its wall or by a joint and an edge of one's own box; at least one hand has one. */
    readonly flaps: Readonly<Partial<Record<AutoMovieHumanSide, Flap | IFlap>>>;

    /** Degrees the flap opens from where it stands, or `rest` to lie shut. */
    readonly travel: number | "rest";

    /**
     * Seconds of the turn.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** A top flap of the archetypes' box by its wall: the joint of that name and the edge site after it. */
  export type Flap = "flapFront" | "flapBack" | "flapLeft" | "flapRight";

  /** A flap or a lid of any other box: its joint, and the site of its edge that the hand takes. */
  export type IFlap = Pick<drivenBeat.IDriven, "articulation" | "handle">;

  /** One thing lifted out of the box: held at `contentTaken`, clear at `contentOut`. */
  export interface IContents {
    readonly prop: string;

    readonly grip: string;

    /** Where that site is once it is clear of the box. */
    readonly out: IAutoMovieMotionFrameTarget;

    readonly to: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds into the box; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds up, and again to where it is put.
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

  /** Fold a carton shut and tape its seam. */
  export interface IPackAndTape extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "packAndTape";

    readonly box: string;

    /** The hand that tapes. */
    readonly hand: AutoMovieHumanSide;

    /**
     * The flaps in the order they shut. The lower ones come first.
     *
     * @minItems 1
     */
    readonly folds: readonly IFold[];

    readonly tape: ITape;

    /** The palm that smooths the tape at last; none when absent. */
    readonly smooth?: ISmooth;
  }

  /** A strip of tape from a hand-held dispenser. */
  export interface ITape {
    readonly dispenser: IAutoMoviePropRef<"handle" | "roller">;

    /**
     * Where the roller is, in order: on the first wall, over the edge, along the seam and
     * down the far wall. It goes straight from one to the next.
     *
     * @minItems 2
     */
    readonly laid: readonly ILaid[];

    /** Where the roller is after the flick that cuts the tape, at `severed`. */
    readonly flick: { readonly roller: IAutoMovieMotionFrameTarget; readonly seconds: number };

    /** Where the dispenser is set down. */
    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to the dispenser; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds back to where it is set down.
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

  /** A place of the roller on the box. */
  export interface ILaid {
    /** The instant it is there. */
    readonly name: string;

    /** The frame of its joint: +Y along the axle, +X the way the dispenser's front looks. */
    readonly roller: IAutoMovieMotionFrameTarget;

    /**
     * Degrees the roller has turned by then. A negative turn feeds tape.
     *
     * @todo Waits for a round part that rolls without slipping on what it touches. Then the
     *   turn follows from the way of the roller over the box and this number goes.
     */
    readonly turned: number;

    /**
     * Seconds from the place before, or from the table to the first one.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** One stroke of a flat palm from `smoothing` to `smoothed`. */
  export interface ISmooth {
    readonly hand: AutoMovieHumanSide;

    /** The surface, such as the seam of the box. */
    readonly on: IAutoMovieMotionFrameTarget;

    /** Where the palm goes along its +X, metres. */
    readonly along: { readonly from: number; readonly to: number };

    /**
     * Seconds to the surface.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds of the stroke.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Cut a carton open and empty it, or fold it shut and tape it.
   *
   * An unboxing publishes `cutterTaken`, `readied`, `cutting`, `cut`, `cleared`,
   * `cutterPlaced`, the instants of the folds and those of the contents. A packing
   * publishes the folds, `dispenserTaken`, the names of the places of the roller,
   * `severed`, `dispenserPlaced`, `smoothing` and `smoothed`.
   *
   * @param props What is done, the box, the tools and the paces.
   * @returns The play. A flap stays where the hand leaves it.
   * @todo Waits for a strip that is laid along a path and parts at an edge. Then the tape
   *   comes off the roller, stays on the box and ends at `severed`, and the seam parts behind
   *   the blade.
   */
  export function unboxAndPackBox(props: IBoxWork): IAutoMovieMotionHumanPlay {
    const { manner } = props;
    const beats: readonly IWorkBeat[] = props.type === "unbox"
      ? unboxed(props)
      : packed(props);
    return workPlay({
      name: "unboxAndPackBox",
      beats,
      decisive: props.type === "unbox" ? "cutting" : "severed",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  function unboxed(
    { box, hand, cut, folds, contents }: IUnbox,
  ): readonly IWorkBeat[] {
    const { cutter, ready, blade, steady, rest, reach, way, slide, seconds, withdraw } = cut;
    return [
      handledBeat({
        name: "cutter", prop: cutter, hand, start: { type: "taken", grip: "grip", ...(reach === undefined ? {} : { reach }) },
        stops: [
          { name: "readied", seconds: way, hold: slide, move: { type: "at", site: "grip", target: ready } },
          { name: "cutting", seconds: way, move: { type: "at", site: "bladeTip", target: blade.from } },
          { name: "cut", seconds, move: { type: "at", site: "bladeTip", target: blade.to } },
          { name: "cleared", seconds: way, hold: slide, move: { type: "at", site: "grip", target: ready } },
        ],
        place: { target: rest, seconds: way, withdraw },
      }, "start", "folding"),
      {
        phases: [],
        operations: [
          AutoMovieMotionHumanHand.driveHeld<string>({
            prop: cutter, side: hand, by: { digit: "thumb", site: "bladeSliderPad" },
            start: "readied", time: "readiedLeft", holdEnd: "cleared", end: "clearedLeft",
          }),
          ...(steady === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
            side: AutoMovieMotionHumanSide.other(hand), start: "start", back: "folding", shape: "flat",
            stages: [{ type: "goal", start: "cutting", end: "cut", touch: true, goal: {
              effector: { type: "hand", side: AutoMovieMotionHumanSide.other(hand), surface: "palm" }, target: steady, align: "contact",
            } }],
          })]),
        ],
      },
      ...folded(box, folds, "folding", contents === undefined ? "end" : "emptying"),
      ...(contents === undefined ? [] : [handledBeat({
        name: "content", prop: contents.prop, hand,
        start: { type: "taken", grip: contents.grip, ...(contents.reach === undefined ? {} : { reach: contents.reach }) },
        stops: [{ name: "contentOut", seconds: contents.way, move: { type: "at", site: contents.grip, target: contents.out } }],
        place: { target: contents.to, seconds: contents.way, withdraw: contents.withdraw },
      }, "emptying", "end")]),
    ];
  }

  /** The folds one after another. */
  function folded(
    box: string,
    folds: readonly IFold[],
    from: string,
    after: string,
  ): readonly IWorkBeat[] {
    return folds.map(
      ({ name, flaps, travel, seconds, reach, settle, withdraw }, i) => {
        const [first, second] = (["left", "right"] as const).flatMap((hand) => {
          const flap: Flap | IFlap | undefined = flaps[hand];
          if (flap === undefined) return [];
          const { articulation, handle }: IFlap = typeof flap === "string"
            ? { articulation: flap, handle: `${flap}Edge` }
            : flap;
          return [{ articulation, handle, hand }];
        });
        return drivenBeat(
          {
            name,
            prop: box,
            ...first!,
            ...(second === undefined ? {} : { also: second }),
            settle,
            withdraw,
            ...(reach === undefined ? {} : { reach }),
            travels: [{ name, travel, seconds }],
          },
          i === 0 ? from : `${folds[i - 1]!.name}Out`,
          i === folds.length - 1 ? after : `${name}Out`,
        );
      },
    );
  }

  function packed(
    { box, hand, folds, tape, smooth }: IPackAndTape,
  ): readonly IWorkBeat[] {
    const { dispenser, laid, flick, rest, reach, way, withdraw } = tape;
    return [
      ...folded(box, folds, "start", "taping"),
      handledBeat({
        name: "dispenser", prop: dispenser, hand, start: { type: "taken", grip: "handle", ...(reach === undefined ? {} : { reach }) },
        stops: [
          ...laid.map(({ name, roller, seconds }): handledBeat.IStop => ({ name, seconds, move: { type: "at", site: "roller", target: roller } })),
          { name: "severed", seconds: flick.seconds, move: { type: "at", site: "roller", target: flick.roller } },
        ],
        place: { target: rest, seconds: way, withdraw },
      }, "taping", smooth === undefined ? "end" : "smoothingWay"),
      {
        phases: [],
        operations: [AutoMovieMotionHumanMechanism.drive<string>({
          prop: dispenser, articulation: "roller", keys: laid.map((
            { name, turned },
          ) => ({ time: name, travel: turned })),
        })],
      },
      ...(smooth === undefined ? [] : [smoothed(smooth)]),
    ];
  }

  function smoothed(
    { hand, on, along, reach, seconds, withdraw }: ISmooth,
  ): IWorkBeat {
    const at = (x: number) => ({ x, y: 0, z: 0 });
    return {
      phases: [
        { name: "smoothingWay", length: reach, event: false },
        { name: "smoothing", length: seconds },
        { name: "smoothed", length: withdraw },
      ],
      operations: [
        AutoMovieMotionHumanReach.arm<string>({
          side: hand,
          start: "smoothingWay",
          back: "end",
          shape: "flat",
          stages: [
            {
              type: "trace",
              effector: { type: "hand", side: hand, surface: "palm" },
              frame: on,
              align: "contact",
              contact: { type: "slab", of: on, normal: { x: 0, y: -1, z: 0 } },
              path: { type: "polyline", points: [at(along.from), at(along.to)] },
              start: "smoothing",
              end: "smoothed",
            },
          ],
        }),
      ],
    };
  }
}
