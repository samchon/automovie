import type { IAutoMovieScheduleCue } from "@automovie/interface";

import type { IGiven } from "./IGiven";

/** Group cues once and give each reader its own ordered track. */
export function track(cues: readonly IGiven[]): ITracks {
  const bySubject: Map<string, IAutoMovieScheduleCue[]> = new Map();
  for (const { subject, cue } of cues) {
    const found: IAutoMovieScheduleCue[] | undefined = bySubject.get(subject);
    if (found === undefined) bySubject.set(subject, [cue]);
    else found.push(cue);
  }
  return {
    has: (subject: string): boolean => bySubject.has(subject),
    read: (subject: string): readonly IAutoMovieScheduleCue[] =>
      [...(bySubject.get(subject) ?? [])].sort(
        (a: IAutoMovieScheduleCue, b: IAutoMovieScheduleCue): number =>
          a.time - b.time || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
      ),
  };
}

interface ITracks {
  has(subject: string): boolean;
  read(subject: string): readonly IAutoMovieScheduleCue[];
}
