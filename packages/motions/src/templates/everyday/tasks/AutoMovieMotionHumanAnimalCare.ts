import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { handWay } from "../../../internal/work/handWay";
import { handledBeat } from "../../../internal/work/handledBeat";
import { pourStops } from "../../../internal/work/pourStops";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * Feed a dog or a cat, and pet it.
 *
 * The performer is within reach as the act opens. The animal is another subject of the
 * scene: its places are read where it is at each second, so it may breathe and shift
 * under the hand. The food that runs is not shown. Lay a face and a voice over the act.
 */
export namespace AutoMovieMotionHumanAnimalCare {
  /** The parameters of {@link feedAndPetCompanion}. */
  export type ICare = IFeed | IPet | IScratch;

  /** Fill a bowl and set it on the floor. */
  export interface IFeed extends IAutoMovieMotionHumanTemplateParams {
    readonly type: "feed";

    /** How the food gets into the bowl. */
    readonly food: IPouredFood | IScoopedFood;

    readonly bowl: IAutoMoviePropRef<"rimGrip" | "inside">;

    /** The hand that takes the bowl by its rim. */
    readonly hand: AutoMovieHumanSide;

    /**
     * Where the foot of the bowl goes on its way to the floor, +Y up, which keeps it level:
     * clear of where it stood first and then beside the feet. The knees bend from the last
     * one on.
     *
     * @minItems 1
     */
    readonly carry: readonly { readonly name: string; readonly bowl: IAutoMovieMotionFrameTarget; readonly seconds: number }[];

    /** Where it is set down. */
    readonly floor: IAutoMovieMotionHumanCustody.IDestination;

    /** The bend that brings the hand to the floor: degrees of the knees and of the trunk ahead. */
    readonly bend: { readonly knees: number; readonly pitch: number };

    readonly seconds: {
      /**
       * To the rim; the performer's `style.transport` when absent.
       *
       * @exclusiveMinimum 0
       */
      readonly reach?: number;

      /**
       * Down to the floor.
       *
       * @exclusiveMinimum 0
       */
      readonly lower: number;

      /**
       * Back up to the stance the act was entered in.
       *
       * @exclusiveMinimum 0
       */
      readonly rise: number;
    };
  }

  /** What both ways to fill the bowl state. */
  export interface IFood {
    /** The hand that takes the bag or the scoop. */
    readonly hand: AutoMovieHumanSide;

    /** Where the bag or the scoop is put back. */
    readonly rest: IAutoMovieMotionHumanCustody.IDestination;

    /**
     * Seconds to it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds back to where it is put.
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

  /** Tip a bag over the bowl. */
  export interface IPouredFood extends IFood {
    readonly type: "bag";

    readonly bag: IAutoMoviePropRef<"bagGrip" | "mouth">;

    /** Over the inside of the bowl. */
    readonly pour: Omit<pourStops.IPour, "name" | "prop" | "lip" | "mouth">;
  }

  /** Carry the food over in a scoop. */
  export interface IScoopedFood extends IFood {
    readonly type: "scoop";

    readonly scoop: IAutoMoviePropRef<"grip" | "cup">;

    /**
     * Where the floor of the cup is, in order, +Y out of the cup and +Z along the handle to
     * the hand: into the food, up with it, tipped over the bowl. Go through them again for
     * another portion.
     *
     * @minItems 1
     */
    readonly strokes: readonly {
      readonly name: string;
      readonly cup: IAutoMovieMotionFrameTarget;
      readonly seconds: number;

      /** Seconds it stays there, as over the bowl; it goes straight on when absent. */
      readonly hold?: number;
    }[];
  }

  /** What an act on the animal's coat states. */
  export interface ITouching extends IAutoMovieMotionHumanTemplateParams {
    readonly hand: AutoMovieHumanSide;

    /** How the body comes down to the animal. */
    readonly posture: IPosture;

    /**
     * Seconds to the coat; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds until the hand is back and the body upright.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** How the body comes down to an animal. */
  export type IPosture = IStoop | ICrouch | IKneel | ISeated;

  /** Standing, bent as little as brings the hand to the coat. */
  export interface IStoop {
    readonly type: "stoop";
  }

  /** Down on bent knees with both soles on the floor. */
  export interface ICrouch {
    readonly type: "crouch";

    /** Degrees of the knees. */
    readonly knees: number;

    /** Degrees of the trunk ahead. */
    readonly pitch: number;
  }

  /** On the knees, as the act is entered, bent as little as brings the hand to the coat. */
  export interface IKneel {
    readonly type: "kneel";
  }

  /** On a chair, as the act is entered, bent as little as brings the hand to the coat. */
  export interface ISeated {
    readonly type: "seated";
  }

  /** Stroke the coat with a relaxed palm, from the head to the hips. */
  export interface IPet extends ITouching {
    readonly type: "pet";

    /** Where on the coat. */
    readonly coat: ICoat;

    /**
     * How often.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly strokes: number;

    readonly pace: {
      /**
       * Seconds of one stroke along the coat.
       *
       * @exclusiveMinimum 0
       */
      readonly along: number;

      /**
       * Seconds back over it to the next one.
       *
       * @exclusiveMinimum 0
       */
      readonly over: number;
    };
  }

  /** A line along an animal's back. */
  export interface ICoat {
    /** A frame that rides the animal, such as one at its trunk, +Y out of the coat and +Z where the fingers point. */
    readonly frame: IAutoMovieMotionFrameTarget;

    /**
     * Points on the coat in that frame, in the order the palm goes over them.
     *
     * @minItems 2
     */
    readonly along: readonly IAutoMovieVector3[];

    /**
     * Points clear of the coat, on the way back to the first one.
     *
     * @minItems 1
     */
    readonly over: readonly IAutoMovieVector3[];
  }

  /** Scratch the animal with bent fingers, as behind an ear. */
  export interface IScratch extends ITouching {
    readonly type: "scratch";

    /** Where the middle finger's pad starts and where it turns back, +Y out of the coat and +Z where the finger points. */
    readonly spot: { readonly from: IAutoMovieMotionFrameTarget; readonly to: IAutoMovieMotionFrameTarget };

    readonly repeat: IHandPhrase.IRepeat;
  }

  /**
   * Feed a companion, stroke it or scratch it.
   *
   * A feed publishes `foodTaken`, the instants of the pour (`foodOver`, `foodPoured`,
   * `foodRighted`) or the names of the strokes, `foodPlaced`, `bowlTaken`, the names of
   * the way and `bowlPlaced`. Each stroke of a petting runs from `petting1` to `stroked1`
   * and so on. A scratch runs from `scratching` to `scratchingEnd` and turns back at
   * `scratch1`, `scratch2` and so on.
   *
   * @param props What is done, the props or the coat, and the paces.
   * @returns The play. A feed and a stoop end in the stance they were entered in.
   */
  export function feedAndPetCompanion(props: ICare): IAutoMovieMotionHumanPlay {
    switch (props.type) {
      case "feed":
        return fed(props);
      case "pet":
        return petted(props);
      case "scratch":
        return scratched(props);
    }
  }

  function fed(props: IFeed): IAutoMovieMotionHumanPlay {
    const { food, bowl, hand, carry, floor, bend, seconds, manner } = props;
    const { reach, lower, rise } = seconds;
    const low: string = carry[carry.length - 1]!.name;
    return workPlay({
      name: "feedAndPetCompanion",
      decisive: "bowlPlaced",
      base: AutoMovieMotionHumanBase.stand<string>(),
      ...(manner === undefined ? {} : { manner }),
      beats: [
        served(food, bowl),
        handledBeat(
          {
            name: "bowl",
            prop: bowl,
            hand,
            start: {
              type: "taken",
              grip: "rimGrip",
              ...(reach === undefined ? {} : { reach }),
            },
            stops: carry.map((stop) => ({
              name: stop.name,
              seconds: stop.seconds,
              move: { type: "at", target: stop.bowl },
            })),
            place: { target: floor, seconds: lower, withdraw: rise },
          },
          "served",
          "end",
        ),
        {
          phases: [],
          operations: [
            AutoMovieMotionHumanTrunk.crouch<string>({
              depth: { type: "knee", degrees: bend.knees },
              pitch: bend.pitch,
              start: low,
              end: "end",
              rise: { start: low, end: "bowlPlaced" },
              fall: { start: "bowlPlaced", end: "end" },
            }),
            gazeAt({ type: "site", entity: bowl, site: "inside" }),
          ],
        },
      ],
    });
  }

  function served(food: IFeed["food"], bowl: string): IWorkBeat {
    const { hand, rest, reach, way, withdraw } = food;
    const bag: boolean = food.type === "bag";
    return handledBeat(
      {
        name: "food",
        prop: food.type === "bag" ? food.bag : food.scoop,
        hand,
        start: {
          type: "taken",
          grip: bag ? "bagGrip" : "grip",
          ...(reach === undefined ? {} : { reach }),
        },
        stops: food.type === "bag"
          ? pourStops({
              ...food.pour,
              name: "food",
              prop: food.bag,
              lip: "mouth",
              mouth: { type: "site", entity: bowl, site: "inside" },
            })
          : food.strokes.map(({ name, cup, seconds, hold }) => ({
              name,
              seconds,
              ...(hold === undefined ? {} : { hold }),
              move: { type: "at", site: "cup", target: cup },
            })),
        place: { target: rest, seconds: way, withdraw },
      },
      "start",
      "served",
    );
  }

  function petted(props: IPet): IAutoMovieMotionHumanPlay {
    const { hand, posture, coat, strokes, pace, reach, withdraw, manner } = props;
    const { frame, along, over } = coat;
    const palm: IAutoMovieMotionHumanEffectorHand = {
      type: "hand",
      side: hand,
      surface: "palm",
    };
    const first: IAutoMovieMotionFrameTarget = placeIn(frame, along[0]!);
    const last: IAutoMovieMotionFrameTarget = placeIn(
      frame,
      along[along.length - 1]!,
    );
    const rounds: readonly number[] = Array.from(
      { length: strokes },
      (_, i) => i + 1,
    );
    return workPlay({
      name: "feedAndPetCompanion", decisive: "petting1", base: baseOf(posture), ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [
            handWay({ name: "start", side: hand, to: first, surface: "palm", ...(reach === undefined ? {} : { seconds: reach }) }),
            ...rounds.flatMap((i) => [
              { name: `petting${i}`, length: pace.along },
              { name: `stroked${i}`, length: i === strokes ? withdraw : pace.over },
            ]),
          ],
          operations: [AutoMovieMotionHumanReach.arm<string>({
            side: hand, start: "start", back: "end", shape: "relaxed",
            stages: rounds.flatMap((
              i,
            ): readonly IAutoMovieMotionHumanReach.IStage<string>[] => [
              {
                type: "trace", effector: palm, frame, align: "contact", contact: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
                path: { type: "polyline", points: along }, start: `petting${i}`, end: `stroked${i}`,
              },
              // Back over the coat to where the next stroke begins.
              ...(i === strokes ? [] : [{
                type: "trace" as const, effector: palm, frame, align: "contact" as const,
                path: { type: "polyline" as const, points: [along[along.length - 1]!, ...over, along[0]!] },
                start: `stroked${i}`, end: `petting${i + 1}`,
              }]),
            ]),
          })],
        },
        lowered(posture, "petting1", `stroked${strokes}`, [first, last].map((
          target,
        ) => ({ effector: palm, target, align: "contact" }))),
        { phases: [], operations: [gazeAt(first)] },
      ],
    });
  }

  function scratched(props: IScratch): IAutoMovieMotionHumanPlay {
    const { hand, posture, spot, repeat, reach, withdraw, manner } = props;
    const { clock, operations } = handPhrase({
      beats: [
        {
          name: "scratching",
          repeat,
          ...(reach === undefined ? {} : { approach: reach }),
          hands: [
            {
              side: hand,
              surface: "middlePad",
              at: spot.from,
              to: spot.to,
              touch: true,
              touchTo: true,
              fingers: "claw",
              events: "scratch",
            },
          ],
        },
      ],
      retract: withdraw,
    });
    return workPlay({
      name: "feedAndPetCompanion",
      decisive: "scratching",
      base: baseOf(posture),
      ...(manner === undefined ? {} : { manner }),
      beats: [
        { phases: clock.phases, operations },
        lowered(
          posture,
          "scratching",
          "scratchingEnd",
          [spot.from, spot.to].map((target) => ({
            effector: { type: "hand", side: hand, surface: "middlePad" },
            target,
            align: "contact",
          })),
        ),
        { phases: [], operations: [gazeAt(spot.from)] },
      ],
    });
  }

  /** What bears the body: the feet, or the knees or the seat it was entered on. */
  function baseOf(posture: IPosture): NonNullable<workPlay.IProps["base"]> {
    switch (posture.type) {
      case "stoop":
      case "crouch":
        return AutoMovieMotionHumanBase.stand<string>();
      case "kneel":
        return AutoMovieMotionHumanBase.kneel();
      case "seated":
        return AutoMovieMotionHumanBase.seat();
    }
  }

  /** The body comes down as the hand arrives and is up again as it is back. */
  function lowered(
    posture: IPosture, there: string, leave: string,
    within: NonNullable<Parameters<typeof AutoMovieMotionHumanTrunk.lean<string>>[0]["within"]>,
  ): IWorkBeat {
    const window = {
      start: "start",
      end: "end",
      rise: { start: "start", end: there },
      fall: { start: leave, end: "end" },
    };
    return {
      phases: [],
      operations: [
        posture.type === "crouch"
          ? AutoMovieMotionHumanTrunk.crouch<string>({
              ...window,
              depth: { type: "knee", degrees: posture.knees },
              pitch: posture.pitch,
            })
          : AutoMovieMotionHumanTrunk.lean<string>({ ...window, within }),
      ],
    };
  }

  function gazeAt(
    target: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanLook.at<string>({
      target,
      recruit: "head",
      start: "start",
      end: "end",
    });
  }

  function placeIn(
    of: IAutoMovieMotionFrameTarget,
    position: IAutoMovieVector3,
  ): IAutoMovieMotionFrameTargetOffset {
    return {
      type: "offset",
      of,
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }
}
