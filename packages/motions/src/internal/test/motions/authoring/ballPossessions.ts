import type { IAutoMovieMotionHumanBallPlay } from "@automovie/interface";

/**
 * A ball play's custody chain as short labels: `hold:<subject>:<caught>`
 * for each possession and `launch:<subject>` for each launch, in film order.
 * Contacts are left out so a sport test compares who played the ball.
 *
 * @param play The ball's play from AutoMovieMotionHumanPerformance.play.
 * @returns The labels.
 */
export function ballPossessions(play: IAutoMovieMotionHumanBallPlay): string[] {
  return play.events.flatMap(
    (event: IAutoMovieMotionHumanBallPlay.IEvent): string[] =>
      event.kind === "hold"
        ? [`hold:${event.subject}:${event.caught}`]
        : event.kind === "launch"
          ? [`launch:${event.subject}`]
          : [],
  );
}
