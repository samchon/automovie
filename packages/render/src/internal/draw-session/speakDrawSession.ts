import type { IAutoMovieDialogueMouthTrack } from "@automovie/interface";

import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import type { IDrawSession } from "./IDrawSession";
import { boundDrawTask } from "./boundDrawTask";
import { observeDrawActivity } from "./observeDrawActivity";

/**
 * Hand the page's subject the film's dialogue mouths over `track`, before the
 * first picture; it rejects when the page's call throws or does not answer
 * within the session timeout.
 */
export async function speakDrawSession(
  session: IDrawSession,
  track: IAutoMovieDialogueMouthTrack,
): Promise<void> {
  await observeDrawActivity(
    session.observe,
    { stage: "speak", budgetMilliseconds: session.timeout },
    () =>
      boundDrawTask(
        session.timeout,
        `Handing the dialogue mouths to subject "${session.subject.name}"`,
        session.page.evaluate(
          (arg: IAutoMovieRenderDrawPageRequest.ISpeak): Promise<void> =>
            globalThis[arg.name]!.speak(arg.track),
          { kind: "speak", name: DRAW_GLOBALS.draw, track },
        ),
        session.progress,
      ),
  );
}
