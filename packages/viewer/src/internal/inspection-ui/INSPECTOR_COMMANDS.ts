import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { readInspectorGrid } from "./readInspectorGrid";
import { stepInspectorFrame } from "./stepInspectorFrame";

/**
 * The inspector's own commands. The keys, the buttons and the picture's help
 * text all read this list, so a changed key changes everywhere.
 */
export const INSPECTOR_COMMANDS: readonly AutoMovieViewerInspector.ICommand[] =
  [
    {
      id: "playback.toggle",
      label: "Play or pause",
      keys: [{ key: " " }, { key: "k" }],
      run: ({ playhead }: IContext): void => {
        if (playhead.getSnapshot().playing) playhead.pause();
        else playhead.play();
      },
    },
    jump("playback.back", "One second back", "j", -1),
    jump("playback.on", "One second on", "l", 1),
    frame("frame.back", "One frame back", ",", "◂|", -1),
    frame("frame.on", "One frame on", ".", "|▸", 1),
    {
      id: "playback.start",
      label: "Go to the start",
      keys: [{ key: "Home" }],
      run: (context: IContext): void => seek(context, 0),
    },
    {
      id: "playback.end",
      label: "Go to the end",
      keys: [{ key: "End" }],
      run: (context: IContext): void =>
        seek(context, context.playhead.getSnapshot().durationSeconds),
    },
    {
      id: "view.frame",
      label: "Frame the selection",
      keys: [{ key: "f" }],
      refusal: ({ cameras }: IContext): string | null =>
        cameras === undefined ? "No subject is loaded." : null,
      run: ({ cameras, dispatch, request, view = 0 }: IContext): void => {
        const views: readonly string[] = request?.views ?? [];
        const framed: IAutoMovieViewerInspectorScene.IViewResult | undefined =
          cameras?.frameView(views[view]);
        if (framed === undefined) return;
        dispatch(
          framed.success
            ? {
                type: "edit",
                edits: [
                  {
                    type: "set",
                    field: "views",
                    value:
                      views.length === 0
                        ? [framed.view]
                        : views.map((text: string, index: number): string =>
                            index === view ? framed.view : text,
                          ),
                  },
                ],
              }
            : { type: "refuse", error: framed.reason },
        );
      },
    },
  ];

/** Show a second and ask for its picture. */
function seek(context: IContext, seconds: number): void {
  context.playhead.seek(seconds);
  context.dispatch({
    type: "time",
    seconds: context.playhead.getSnapshot().seconds,
  });
}

/** A command that moves by whole seconds. */
function jump(
  id: string,
  label: string,
  key: string,
  seconds: number,
): AutoMovieViewerInspector.ICommand {
  return {
    ...{ id, label },
    keys: [{ key }],
    run: (context: IContext): void =>
      seek(context, context.playhead.getSnapshot().seconds + seconds),
  };
}

/** A command that pauses on the neighbouring frame of the subject. */
function frame(
  id: string,
  label: string,
  key: string,
  symbol: string,
  direction: -1 | 1,
): AutoMovieViewerInspector.ICommand {
  return {
    ...{ id, label, symbol },
    keys: [{ key }],
    refusal: (context: IContext): string | null =>
      context.fps === null
        ? "No subject is loaded."
        : readInspectorGrid(context) === null
          ? "The subject has no frame rate the film clock can count."
          : null,
    run: (context: IContext): void => {
      const grid: IAutoMovieCompilerFilm.IGrid = readInspectorGrid(context)!;
      context.playhead.pause();
      seek(
        context,
        stepInspectorFrame(
          grid,
          context.playhead.getSnapshot().seconds,
          direction,
        ),
      );
    },
  };
}

type IContext = AutoMovieViewerInspector.ICommandContext;
