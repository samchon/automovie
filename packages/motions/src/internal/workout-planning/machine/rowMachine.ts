import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanGymMachine,
} from "@automovie/interface";

import { rideMachine } from "./rideMachine";

/** Push the seat back, pull the handle in, then let both run forward again. */
export function rowMachine(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IRowing>,
): ReturnType<typeof rideMachine> {
  const { count, legs, pull, handsAway, recover, seatTravel, handleTravel, seatStroke, handleStroke }: IAutoMovieMotionHumanGymMachine.IRowing =
    context.params;
  const strokes: readonly number[] = Array.from(
    { length: count },
    (_, index) => index + 1,
  );
  return rideMachine(context, {
    phases: [
      ...strokes.flatMap((n) => [
        { name: `catch${n}`, length: legs },
        { name: `legsEnd${n}`, length: pull },
        { name: `finish${n}`, length: handsAway },
        { name: `handsAway${n}`, length: recover },
      ]),
      { name: "returned", length: 0 },
    ],
    joints: [slide(seatTravel, seatStroke), slide(handleTravel, handleStroke)],
    decisive: `finish${count}`,
  });

  /** A slide that moves with the seat and reaches its own stroke at the finish. */
  function slide(
    articulation: string,
    stroke: number,
  ): Omit<IAutoMovieMotionHumanDriveKeys, "prop"> {
    return {
      articulation,
      keys: [
        ...strokes.flatMap((n): IAutoMovieMotionHumanDriveKey[] => [
          { time: `catch${n}`, travel: 0, stop: true },
          { time: `legsEnd${n}`, travel: seatStroke, stop: true },
          { time: `finish${n}`, travel: stroke, stop: true },
          { time: `handsAway${n}`, travel: seatStroke, stop: true },
        ]),
        { time: "returned", travel: 0, stop: true },
      ],
    };
  }
}
