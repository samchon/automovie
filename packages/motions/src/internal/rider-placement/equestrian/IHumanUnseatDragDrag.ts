import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanUnseat,
} from "@automovie/interface";
import type {
  IKnockdownFloorFold,
} from "../../human-reaction/fall/knockdown-floor/IKnockdownFloorFold";
import { HumanMountedFrame, type IHumanMountedFrameReader } from "./HumanMountedFrame";

/*
 * A rider dragged behind a stirrup (`HumanUnseat`'s `drag`): the body on its
 * back behind the foot held in the stirrup, until a breakaway stirrup lets go.
 */
/*
 * The drag's inputs.
 */
export interface IHumanUnseatDragDrag {
  /*
   * The law's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUnseat>;

  /*
   * The carrier.
   */
  support: IAutoMovieMotionHumanPropReader;

  /*
   * The carrier contact's frame reader.
   */
  carrier: IHumanMountedFrameReader;

  /*
   * The seated posture at a local second.
   */
  seatedAt: (t: number) => IAutoMovieMotionHumanPosture;

  /*
   * The release, local seconds.
   */
  release: number;

  /*
   * The stirrup contact.
   */
  stirrup: string;

  /*
   * The dragged foot's side.
   */
  side: AutoMovieHumanSide;

  /*
   * Seconds after the release the stirrup lets go; never when absent.
   */
  free: number | undefined;

  /*
   * Seconds lying after the stop.
   */
  lie: number;

  /*
   * The fitted lie.
   */
  lying: IKnockdownFloorFold;

  /*
   * The lying root's height.
   */
  floor: number;

  /*
   * The contact window builder.
   */
  window: (
    part: string,
    kind: IAutoMovieMotionHumanContactWindow["kind"],
    from: number,
    to: number,
    on?: string,
  ) => IAutoMovieMotionHumanContactWindow;
}
