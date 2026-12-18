import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGymMachine,
} from "@automovie/interface";

import { rideMachine } from "./rideMachine";

/** Turn the crank of an exercise bike through whole revolutions. */
export function cycleMachine(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.ICycling>,
): ReturnType<typeof rideMachine> {
  const { count, period, crank }: IAutoMovieMotionHumanGymMachine.ICycling =
    context.params;
  const turns: readonly number[] = Array.from(
    { length: count },
    (_, index) => index + 1,
  );
  return rideMachine(context, {
    phases: [
      ...turns.map((n) => ({ name: `drive${n}`, length: period })),
      { name: "pedalled", length: 0 },
    ],
    joints: [
      {
        articulation: crank,
        keys: [
          ...turns.map((n) => ({
            time: `drive${n}`,
            travel: 360 * (n - 1),
            stop: n === 1,
          })),
          { time: "pedalled", travel: 360 * count, stop: true },
        ],
      },
    ],
    decisive: "pedalled",
  });
}
