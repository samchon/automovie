import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import { carryHumanPoint } from "./carryHumanPoint";

/**
 * A carrier contact's world point at a film second: the carrier's own moving
 * reading, or the contact's model point under the carrier's frame where it
 * publishes none.
 * Parameter support: The carrier.
 * Parameter id: The contact's id, which the carrier declares.
 * Returns: A reader of film seconds, giving world metres.
 */
export function prepareHumanMountedFrameContact(
  support: IAutoMovieMotionHumanPropReader,
  id: string,
): (t: number) => IAutoMovieVector3 {
  const declared: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
  const point: ReturnType<NonNullable<typeof support.prop.point>> | undefined =
    support.prop.point?.(id);
  return (t: number): IAutoMovieVector3 => {
    const read: ReturnType<
      ReturnType<NonNullable<typeof support.prop.point>>
    > = point?.(t, support.state?.(t) ?? {});
    if (read !== undefined) return read.point;
    return carryHumanPoint(support.frame(t), declared!.frame.translation);
  };
}
