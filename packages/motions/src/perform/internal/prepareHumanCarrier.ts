import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";

/*
 * The carrier an overlay rides: the action that carries the body at the
 * overlay's start, its posture read at the carrier's own second for an overlay
 * second, held at its ends, with the goals its motion leaves open, and the
 * first prop it plants on, the support the overlay rides.
 * Parameter context: The overlay's context, the carrier's motion beneath it.
 * Parameter previous: The carrying action.
 * Returns: The overlay's carrier.
 */
export function prepareHumanCarrier(
  context: IAutoMovieMotionHumanActionContext,
  previous: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanActionContext.ICarrier {
  const read: (seconds: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const track: IAutoMovieMotionHumanPreparedPosture | undefined = (
    context.beneath ?? []
  )
    .flatMap(
      ({ tracks }): readonly IAutoMovieMotionHumanPreparedTrack[] => tracks,
    )
    .find(
      (
        each: IAutoMovieMotionHumanPreparedTrack,
      ): each is IAutoMovieMotionHumanPreparedPosture =>
        each.type === "posture",
    );
  const opens: number = previous.start - context.start;
  function posture(seconds: number): IAutoMovieMotionHumanPosture {
    const own: number = Math.min(
      opens + previous.motion.duration,
      Math.max(opens, seconds),
    );
    const shown: IAutoMovieMotionHumanPosture = read(own);
    return track === undefined
      ? shown
      : { ...shown, limbs: track.read(own).limbs };
  }
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: "carrier",
    reader: (): IAutoMovieMotionEntityReader => ({
      entity: "carrier",
      root: (seconds: number): IAutoMovieRigidTransform =>
        humanFrameScope.root(posture(seconds)),
      link: (link: string): never => {
        throw new Error(`The carrier's root frame reads no link ${link}`);
      },
      site: (site: string): never => {
        throw new Error(`The carrier's root frame reads no site ${site}`);
      },
      segment: (link: string): never => {
        throw new Error(`The carrier's root frame reads no segment of ${link}`);
      },
      rate: (): null => null,
      cycle: (): undefined => undefined,
      instant: (): undefined => undefined,
      claims: (): [] => [],
      restsThrough: (): boolean => false,
    }),
  };
  const plant: IAutoMovieMotionHumanPreparedContact | undefined =
    previous.motion.contacts.find(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.kind === "plant" && contact.support.kind !== "ground",
    );
  return {
    name: previous.name,
    posture,
    frame: (seconds: number): IAutoMovieMotionFrameSample =>
      AutoMovieEngineMotionFrame.sample(scope, { type: "root" }, seconds),
    ...(plant === undefined ? {} : { support: plant.support }),
  };
}
