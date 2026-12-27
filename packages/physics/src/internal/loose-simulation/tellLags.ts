import type { ILooseCase } from "./ILooseCase";
import type { ILooseDrive } from "./ILooseDrive";
import type { ILooseStep } from "./ILooseStep";
import { readDrive } from "./readDrive";

/** Tell where the strength of a drive was used up, once for each stretch of time with the greatest lag in it. */
export function tellLags(
  { report, drives, joints, rigids }: ILooseCase,
  steps: readonly Pick<ILooseStep, "second" | "length" | "state">[],
): void {
  for (const drive of drives) {
    const lags: ILag[] = [];
    let open: boolean = false;
    for (const { second, length, state } of steps) {
      if (state.sides[drive.number] === 0) {
        open = false;
        continue;
      }
      const last: ILag | undefined = open ? lags.pop() : undefined;
      const wanted: number = readDrive(drive, second)?.wanted ??
        state.turns[drive.number];
      const size: number = Math.abs(state.turns[drive.number] - wanted) /
        drive.unit;
      lags.push({
        start: last?.start ?? second - length,
        end: second,
        size: Math.max(size, last?.size ?? 0),
      });
      open = true;
    }
    for (const lag of lags) tell(drive, lag);
  }

  function tell({ number }: ILooseDrive, { start, end, size }: ILag): void {
    const { child, first, freedoms } = joints.find(
      (joint) => number >= joint.first && number < joint.first + joint.freedoms.length,
    )!;
    const { coordinate, turns } = freedoms[number - first];
    const { body } = rigids[child];
    report.tell(
      "missed",
      [body, coordinate, start, end],
      "a strength that carries the played motion",
      `The strength of coordinate ${coordinate} of body ${body} is used up from second ${start} to ${end}. It falls behind its played motion by up to ${size} ${turns ? "degrees" : "metres"}.`,
      "State a greater strength, or accept that it gives way.",
    );
  }
}

/** A stretch of time in which a coordinate falls behind. */
interface ILag {
  readonly start: number;
  readonly end: number;

  /** Greatest lag in the unit of the rig. */
  readonly size: number;
}
