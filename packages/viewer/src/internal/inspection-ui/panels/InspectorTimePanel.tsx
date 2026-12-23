import {
  useRef,
  useSyncExternalStore,
  type ChangeEvent,
  type JSX,
  type ReactNode,
  type RefObject,
} from "react";

import type { AutoMovieViewerInspector } from "../../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import { InspectorCommandButton } from "../InspectorCommandButton";
import { InspectorEventTicks } from "../InspectorEventTicks";
import { InspectorNumberField } from "../InspectorNumberField";
import { InspectorTimeReadout } from "../InspectorTimeReadout";

/**
 * The transport under the canvas: one play or pause button, the scrubber and clock, and how the subject plays: its speed, the range from and to a second, whether the range repeats, and whether playback stops between the subject's frames too.
 *
 * Play, pause and these settings move only the playhead; the readout turns a stop or a seek into a `time` edit, so the request names the picture left on screen. The button and the settings read only what they show, so playing frames do not re-render them; the button's label says what pressing it does, Play or Pause, and it carries no pressed state, since a toggle's label must not change with its state.
 */
export function InspectorTimePanel(
  props: IProps,
): JSX.Element {
  const { playhead, commands, facts, fps, dispatch }: typeof props.context =
    props.context;
  const playing: boolean = usePlayhead(
    playhead,
    (snapshot: ISnapshot): boolean => snapshot.playing,
  );
  const rate: number = usePlayhead(
    playhead,
    (snapshot: ISnapshot): number => snapshot.rate,
  );
  const mode: ISnapshot["mode"] = usePlayhead(
    playhead,
    (snapshot: ISnapshot): ISnapshot["mode"] => snapshot.mode,
  );
  const interval: ISnapshot["interval"] = usePlayhead(
    playhead,
    (snapshot: ISnapshot): ISnapshot["interval"] => snapshot.interval,
  );
  const grid: ISnapshot["grid"] = usePlayhead(
    playhead,
    (snapshot: ISnapshot): ISnapshot["grid"] => snapshot.grid,
  );
  // The subject's own frame grid, to return to after continuous playback.
  const frames: RefObject<ISnapshot["grid"]> = useRef<ISnapshot["grid"]>(grid);
  if (grid !== null) frames.current = grid;
  const durationSeconds: number = facts?.durationSeconds ?? 0;
  return (
    <div role="group" aria-label="Playback" className="am-bar">
      {commands
        .filter(({ id, symbol }): boolean => id === TOGGLE || symbol !== undefined)
        .map(
          (command: AutoMovieViewerInspector.ICommand): JSX.Element => (
            <InspectorCommandButton
              key={command.id}
              command={command}
              context={props.context}
              {...(command.id === TOGGLE
                ? { text: playing ? "Pause" : "Play" }
                : {})}
            />
          ),
        )}
      <InspectorTimeReadout
        playhead={playhead}
        fps={fps}
        ticks={
          facts === null || facts.actionEvents.length === 0 ? null : (
            <InspectorEventTicks
              events={facts.actionEvents}
              durationSeconds={durationSeconds}
              fps={facts.fps}
              playhead={playhead}
              dispatch={dispatch}
            />
          )
        }
        dispatch={dispatch}
      />
      <InspectorNumberField
        label="Speed"
        value={rate}
        suggestions={props.rates}
        commit={(value: number): void => playhead.setRate(value)}
      />
      {durationSeconds > 0 ? (
        <>
          <InspectorNumberField
            label="from"
            name="Play from second"
            value={interval[0]}
            commit={(value: number): void =>
              playhead.set({ interval: [value, interval[1]] })
            }
          />
          <InspectorNumberField
            label="to"
            name="Play to second"
            value={interval[1]}
            commit={(value: number): void =>
              playhead.set({ interval: [interval[0], value] })
            }
          />
          {interval[0] === 0 && interval[1] === durationSeconds ? null : (
            <button
              type="button"
              onClick={(): void =>
                playhead.set({ interval: [0, durationSeconds] })
              }
            >
              Play all
            </button>
          )}
        </>
      ) : null}
      <label>
        <input
          type="checkbox"
          checked={mode === "loop"}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            playhead.set({
              mode: event.target.checked ? "loop" : "once",
            })
          }
        />{" "}
        repeat
      </label>
      {frames.current === null ? null : (
        <label>
          <input
            type="checkbox"
            checked={grid === null}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              playhead.set({
                grid: event.target.checked ? null : frames.current,
              })
            }
          />{" "}
          between frames
        </label>
      )}
      {props.children}
    </div>
  );
}

/** Follow one part of the playhead's snapshot. */
function usePlayhead<T>(
  playhead: AutoMovieViewerInspectorPlayhead,
  read: (snapshot: ISnapshot) => T,
): T {
  const part = (): T => read(playhead.getSnapshot());
  return useSyncExternalStore(playhead.subscribe, part, part);
}

/** The command whose button says what pressing it does now. */
const TOGGLE: string = "playback.toggle";

interface IProps {
  /**
   * The inspector's state. A command of it with a symbol gets a button here.
   */
  context: IAutoMovieViewerInspectorPanel.IContext;

  /**
   * Speeds suggested, as multiples of real time.
   */
  rates: readonly number[];


  /**
   * Further controls of how the subject plays, such as its sound.
   */
  children?: ReactNode;
}

type ISnapshot = AutoMovieViewerInspectorPlayhead.ISnapshot;
