import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanGripSource } from "./IHumanGripSource";
import type { IHumanPersonGripSources } from "./IHumanPersonGripSources";
import { readHumanGripSources } from "./readHumanGripSources";

/**
 * Index every person's carrying declarations by prop in one pass.
 *
 * Valid while no placed action, overlay or hold changes. People keep their
 * declared order and each keeps its source order.
 */
export function indexHumanGripSources(
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
  subjects: ReadonlySet<string>,
): ReadonlyMap<string, readonly IHumanPersonGripSources[]> {
  const byProp: Map<string, IHumanPersonGripSources[]> = new Map();
  const includes = (subject: string): boolean => subjects.has(subject);
  for (const person of people) {
    const grouped: Map<string, IHumanGripSource[]> = new Map();
    for (const source of readHumanGripSources(person, includes)) {
      const group: IHumanGripSource[] | undefined = grouped.get(source.subject);
      if (group === undefined) grouped.set(source.subject, [source]);
      else group.push(source);
    }
    for (const [subject, sources] of grouped) {
      const entry: IHumanPersonGripSources = {
        subject: person.performer.subject,
        sources,
      };
      const entries: IHumanPersonGripSources[] | undefined = byProp.get(
        subject,
      );
      if (entries === undefined) byProp.set(subject, [entry]);
      else entries.push(entry);
    }
  }
  return byProp;
}
