import type {
  IAutoMovieCaptureSampling,
  IAutoMovieCaptureSamplingMovement,
  IAutoMovieDrawMovementCall,
  IAutoMovieDrawMovementResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawFunction } from "../../draw/IAutoMovieRenderDrawFunction";
import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import { REVIEW_MOVEMENT } from "../capture-host/REVIEW_MOVEMENT";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import type { IDrawSession } from "./IDrawSession";
import { boundDrawTask } from "./boundDrawTask";
import { observeDrawActivity } from "./observeDrawActivity";

/**
 * The seconds of the frames that show the subject's movement, both ends of the
 * range among them, once the page's earlier draw calls have answered.
 *
 * The page is asked for one second of the film at a time, so its timeout
 * bounds that second and not the film. A range outside the subject comes back
 * as it is, for the plan to refuse. It rejects when a call throws or does not
 * answer within the timeout, naming `what`.
 */
export async function movementDrawSession(
  session: IDrawSession,
  sampling: IAutoMovieCaptureSamplingMovement,
  what: string,
): Promise<IAutoMovieCaptureSampling> {
  const { durationSeconds, fps, width, height }: IDrawSession["subject"] =
    session.subject;
  const { from, share }: IAutoMovieCaptureSamplingMovement = sampling;
  const to: number = sampling.to ?? durationSeconds;
  if (from < 0 || from >= to || to > durationSeconds) return sampling;
  const [seconds, parts]: [number, number] = REVIEW_MOVEMENT.largestGap;
  const { first, last, stride, stretch }: Record<
    "first" | "last" | "stride" | "stretch",
    number
  > = withFrameGrid(fps, (grid) => {
    const count: number = grid.frame(durationSeconds);
    const start: number = Math.max(0, Math.min(count - 1, grid.frame(from)));
    return {
      first: start,
      last: Math.max(
        start,
        Math.min(count, grid.frame(to, "ceiling")) - 1,
      ),
      stride: Math.max(1, grid.frame(seconds / parts, "floor")),
      stretch: Math.max(1, grid.frame(1)),
    };
  });

  const frames: number[] = [first];
  for (let begin: number = first + 1; begin <= last; begin += stretch) {
    const call: IAutoMovieDrawMovementCall = {
      fps,
      chosen: frames.at(-1)!,
      frames: [begin, Math.min(last, begin + stretch - 1)],
      share,
      stride,
      width,
      height,
    };
    const chosen: IAutoMovieDrawMovementResult = await observeDrawActivity(
      session.observe,
      {
        stage: "measure-movement",
        frame: begin,
        budgetMilliseconds: session.timeout,
      },
      async (): Promise<IAutoMovieDrawMovementResult> => {
        await session.answered;
        return boundDrawTask(
          session.timeout,
          what,
          session.page.evaluate(
            (
              arg: IAutoMovieRenderDrawPageRequest.IMovement,
            ): Promise<IAutoMovieDrawMovementResult> => {
              const host: IAutoMovieRenderDrawFunction = globalThis[arg.name]!;
              if (host.movement === undefined)
                throw new Error("The draw page measures no movement.");
              return host.movement(arg.call);
            },
            { kind: "movement", name: DRAW_GLOBALS.draw, call },
          ),
          session.progress,
        );
      },
    );
    frames.push(...chosen.frames);
  }
  if (last > frames.at(-1)!) frames.push(last);
  return {
    kind: "at",
    seconds: withFrameGrid(fps, (grid): number[] =>
      frames.map((frame: number): number => grid.seconds(frame)),
    ),
  };
}
