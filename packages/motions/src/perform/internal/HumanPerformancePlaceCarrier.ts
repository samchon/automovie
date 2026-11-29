import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";

/*
 * The carrier an overlay rides (`HumanPerformancePlace.place`): the action that
 * carries the body at the overlay's start, its posture read at the carrier's
 * own second for an overlay second, and the prop it plants on, the support the
 * overlay rides.
 * Parameter previous: The carrying action.
 * Parameter start: The overlay's film start, seconds.
 * Returns: The overlay's carrier.
 */
export function HumanPerformancePlaceCarrier(
  previous: HumanPerformancePlaceCarrier.IPrevious,
  start: number,
): NonNullable<IAutoMovieMotionHumanActionContext<never>["carrier"]> {
  // The carrier's own second for an overlay second, held at its ends.
  function own(seconds: number): number {
    return Math.min(
      previous.plan.duration,
      Math.max(0, start + seconds - previous.start),
    );
  }
  // The carrier's root, as the engine's frame reader reads an entity's: its
  // posture's root turned by its yaw, pitch and roll, at overlay seconds.
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: "carrier",
    reader: (): IAutoMovieMotionEntityReader => ({
      entity: "carrier",
      root: (seconds: number): IAutoMovieRigidTransform => {
        const posture: IAutoMovieMotionHumanPosture = previous.plan.posture(
          own(seconds),
        );
        return {
          position: posture.root,
          rotation: humanPostureHeading(posture),
        };
      },
      link: (link: string): never => {
        throw new Error(`The carrier's root frame reads no link ${link}`);
      },
      site: (site: string): never => {
        throw new Error(`The carrier's root frame reads no site ${site}`);
      },
      rate: (): null => null,
      cycle: (): undefined => undefined,
      instant: (): undefined => undefined,
      claims: (): [] => [],
      restsThrough: (): boolean => false,
    }),
  };
  return {
    name: previous.name,
    posture: (
      seconds: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
    ): IAutoMovieMotionHumanPosture => {
      // Query-scoped prefix sharing belongs to the composer.
      // A retained carrier callback must read current stop/plan
      // state and the exact caller's demand and metadata loans.
      return previous.plan.posture(
        own(seconds),
        channels,
        resolution,
        projection,
      );
    },
    // The root's motion: the carrying plan's closed form where it states one,
    // otherwise a central difference of its posture at the engine's plan step.
    frame: (seconds: number): IAutoMovieMotionFrameSample =>
      previous.plan.root?.(own(seconds)) ??
      AutoMovieEngineMotionFrame.sample(scope, { type: "root" }, seconds),
    // The prop the carrier plants on, the support the overlay rides.
    ...((): IPlaceDraftedResult => {
      const plant: IAutoMovieMotionHumanContactWindow | undefined =
        previous.plan.contacts.find(
          (c: IAutoMovieMotionHumanContactWindow): boolean =>
            c.kind === "plant" && c.support.kind !== "ground",
        );
      return plant === undefined ? {} : { support: plant.support };
    })(),
  };
}

/*
 * Companion types of HumanPerformancePlaceCarrier.
 */
export namespace HumanPerformancePlaceCarrier {
  /*
   * What the carrier reads of the carrying action: its name, its start, and its
   * plan's duration, posture and contacts.
   */
  export type IPrevious = Pick<
    IAutoMovieMotionHumanSegment,
    "name" | "start"
  > & {
    /*
     * The plan's duration, posture and contacts.
     */
    plan: Pick<
      IAutoMovieMotionHumanActionPlan,
      "duration" | "posture" | "contacts" | "root"
    >;
  };
}

/*
 * The record of `IPlaceDraftedResult`'s site.
 */
type IPlaceDraftedResult = {
  support?: IAutoMovieMotionHumanContactWindow.Support;
};
