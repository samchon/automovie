import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";

/**
 * Tell in which frames even the finest steps did not keep the laws, once for all of them.
 *
 * @param way In what these frames were made, as a part of the sentence.
 */
export function tellFaults(
  { report, meshes }: ILooseCase,
  frames: readonly ILooseFrame[],
  way: string,
): void {
  const all: readonly ILooseFrame[] = frames.filter(
    ({ fault }) => fault !== null,
  );
  if (all.length === 0) return;
  const [{ start, fault }] = all;
  const finest: string = meshes ? "1/15360" : "1/7680";
  report.tell(
    "undecided",
    [start, fault!.value],
    `steps of ${finest} second or longer`,
    `Between seconds ${start} and ${all[all.length - 1].end}${way} steps of ${finest} second are still too long in ${all.length} of ${frames.length} stretches of time. In the first of them ${fault!.reason}. What the last round found is played there.`,
    "Move what leads less abruptly, take fewer pieces, or allow a greater tolerance.",
  );
}
