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
  // A carrier with a posture of its own hands that posture on, its goals open.
  const read: (t: number) => IAutoMovieMotionHumanPosture =
    track === undefined ? prepareHumanBeneath(context) : track.read;
  const start: number = previous.offset - context.offset;
  const end: number = start + previous.motion.end;
  function posture(t: number): IAutoMovieMotionHumanPosture {
    return read(Math.min(end, Math.max(start, t)));
  }
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: "carrier",
    reader: (): IAutoMovieMotionEntityReader => ({
      entity: "carrier",
      root: (t: number): IAutoMovieRigidTransform =>
        humanFrameScope.root(posture(t)),
      link: (link: string): never => {
        throw new Error(`The carrier's root frame reads no link ${link}`);
      },
      site: (site: string): never => {
        throw new Error(`The carrier's root frame reads no site ${site}`);
      },
      segment: (link: string): never => {
        throw new Error(`The carrier's root frame reads no segment of ${link}`);
      },
      rate: (): (() => null) => (): null => null,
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
    frame: (t: number): IAutoMovieMotionFrameSample =>
      AutoMovieEngineMotionFrame.sample(scope, { type: "root" }, t),
    ...(plant === undefined ? {} : { support: plant.support }),
  };
}
