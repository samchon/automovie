import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSharedCarry,
} from "@automovie/interface";

import { HumanPerformanceGrips } from "./HumanPerformanceGrips";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { humanPreparationReads } from "./humanPreparationReads";

/*
 * Prove that a prop stays as placed until a film second
 * (`IAutoMovieMotionHumanPropReader.restsThrough`): its frame and every site
 * give the same values at every second up to and including it.
 *
 * A prop's frame (`HumanPerformanceHold`, `HumanPerformanceTether`) is its
 * placed frame until a layer moves it, and each layer moves it only from a
 * known second: a grip, worn or mounted span from its start, a flight from its
 * launch whether or not a hand held it (a kick), a shared carry from its
 * episode's start, a line whenever it is paid in, and an articulation writer
 * moves its sites from its start. The author's own callbacks (motion, posed
 * sites, placed points) prove nothing. Every proof here reads what the frame
 * itself reads, so `true` makes a single read equal every sample; `false`
 * leaves the caller sampling as before.
 * Parameter self: The performance as placed now.
 * Parameter subject: The prop.
 * Parameter through: Film seconds.
 * Returns: Whether rest is proven through the second.
 */
export function HumanPerformanceRest(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  through: number,
): boolean {
  const prop: IAutoMovieMotionHumanProp | undefined = self.props.get(subject);
  if (prop === undefined) return false;
  if (
    prop.motion !== undefined ||
    prop.poseAt !== undefined ||
    prop.point !== undefined ||
    self.tethered.get(subject) !== undefined
  )
    return false;
  if (
    HumanPerformanceGrips(self, subject).some(
      (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        grip.from <= through,
    )
  )
    return false;
  // Every flight, swept or prepared, starts at one of these launches, each
  // its performer's action as placed: a read of them for the preparation
  // that traces its readers.
  for (const person of self.people.values())
    for (const segment of [...person.segments, ...person.overlays])
      for (const launch of segment.plan.launches ?? [])
        if (launch.prop === subject) {
          humanPreparationReads.performer(self, person.performer.subject);
          if (segment.start + launch.seconds <= through) return false;
        }
  if (
    (self.sharedCarry?.get(subject) ?? []).some(
      (episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode): boolean =>
        episode.from < through,
    )
  )
    return false;
  return HumanPerformanceObject.writers(self, prop).every(
    (writer: IAutoMovieMotionHumanPerformanceState.IWriter): boolean =>
      writer.from > through,
  );
}
