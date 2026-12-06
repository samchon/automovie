import type { IHumanGripSource } from "./IHumanGripSource";

/** One performer's carrying declarations of a prop, in source order. */
export interface IHumanPersonGripSources {
  /** The performer's subject. */
  readonly subject: string;

  /** Wears, mounts, holds, then hand grips, each in placement order. */
  readonly sources: Iterable<IHumanGripSource>;
}
