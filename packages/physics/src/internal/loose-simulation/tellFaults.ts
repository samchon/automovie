import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";

/**
 * Tell in which frames the fixed number of steps left more than the tolerance, once for all of them.
 *
 * @param rested The second since which everything rests, when these frames only led to that rest. What was left unmet
 *   before it the later steps have met, so there only what may have gone through another counts.
 */
export function tellFaults(
  { report, distance, meshes }: ILooseCase,
  frames: readonly Pick<ILooseFrame, "start" | "end" | "fault" | "cellFault">[],
  rested: number | null = null,
): void {
  const first = meshes?.volumes.length
    ? frames.find(({ cellFault }) => cellFault !== undefined)?.cellFault
    : undefined;
  if (first)
    report.tell(
      "undecided",
      [first.value],
      "a finite volume with the declared orientation at each step",
      first.reason,
      "Check the volume's supports and the motion prescribed to its corners.",
    );
  const all = frames.filter(
    ({ fault, end }) => fault !== null && (rested === null || fault.passes || end > rested),
  );
  if (all.length === 0) return;
  const [{ start, fault }] = all;
  report.tell(
    "undecided",
    [start, fault!.value],
    `steps that are known to within ${distance} metres`,
    `Between seconds ${start} and ${all[all.length - 1].end}${rested === null ? "" : " on the way to the rest"} ${all.length} of ${frames.length} stretches of time are not known as well as that. In the first of them ${fault!.reason}. What the last round found ${rested === null ? "is played there" : "was taken there"}.`,
    "Move what leads less abruptly, take fewer pieces, or allow a greater tolerance.",
  );
}
