import type { IAutoMovieActionEvent } from "@automovie/interface";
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
import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";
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
  const playing: boolean = useSyncExternalStore(
    props.playhead.subscribe,
    (): boolean => props.playhead.getSnapshot().playing,
  );
  const rate: number = useSyncExternalStore(
    props.playhead.subscribe,
    (): number => props.playhead.getSnapshot().rate,
  );
  const mode: ISnapshot["mode"] = useSyncExternalStore(
    props.playhead.subscribe,
    (): ISnapshot["mode"] => props.playhead.getSnapshot().mode,
  );
  const interval: ISnapshot["interval"] = useSyncExternalStore(
    props.playhead.subscribe,
    (): ISnapshot["interval"] => props.playhead.getSnapshot().interval,
  );
  const grid: ISnapshot["grid"] = useSyncExternalStore(
    props.playhead.subscribe,
    (): ISnapshot["grid"] => props.playhead.getSnapshot().grid,
  );
  // The subject's own frame grid, to return to after continuous playback.
  const frames: RefObject<ISnapshot["grid"]> = useRef<ISnapshot["grid"]>(grid);
  if (grid !== null) frames.current = grid;
  const { durationSeconds }: typeof props = props;
  return (
    <div
      role="group"
      aria-label="Playback"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
        margin: "6px 0",
      }}
    >
      {props.commands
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
        playhead={props.playhead}
        fps={props.fps}
        ticks={
          props.fps === null || props.events.length === 0 ? null : (
            <InspectorEventTicks
              events={props.events}
              durationSeconds={props.durationSeconds}
              fps={props.fps}
              playhead={props.playhead}
              dispatch={props.dispatch}
            />
          )
        }
        dispatch={props.dispatch}
      />
      <InspectorNumberField
        label="Speed"
        value={rate}
        suggestions={props.rates}
        commit={(value: number): void => props.playhead.setRate(value)}
      />
      {durationSeconds > 0 ? (
        <>
          <InspectorNumberField
            label="from"
            name="Play from second"
            value={interval[0]}
            commit={(value: number): void =>
              props.playhead.set({ interval: [value, interval[1]] })
            }
          />
          <InspectorNumberField
            label="to"
            name="Play to second"
            value={interval[1]}
            commit={(value: number): void =>
              props.playhead.set({ interval: [interval[0], value] })
            }
          />
          {interval[0] === 0 && interval[1] === durationSeconds ? null : (
            <button
              type="button"
              onClick={(): void =>
                props.playhead.set({ interval: [0, durationSeconds] })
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
            props.playhead.set({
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
              props.playhead.set({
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

/** The command whose button says what pressing it does now. */
const TOGGLE: string = "playback.toggle";

interface IProps {
  /**
   * The playhead driven.
   */
  playhead: AutoMovieViewerInspectorPlayhead;

  /**
   * The inspector's commands; one with a symbol gets a button here.
   */
  commands: readonly AutoMovieViewerInspector.ICommand[];

  /**
   * What the commands run on.
   */
  context: AutoMovieViewerInspector.ICommandContext;

  /**
   * Speeds suggested, as multiples of real time.
   */
  rates: readonly number[];

  /**
   * The subject's frames per second, the slider's step, or null before a subject is ready.
   */
  fps: number | null;

  /**
   * The subject's action events in film order; empty before a subject is ready.
   */
  events: readonly IAutoMovieActionEvent[];

  /**
   * The subject's duration in seconds, zero before a subject is ready.
   */
  durationSeconds: number;

  /**
   * Further controls of how the subject plays, such as its sound.
   */
  children?: ReactNode;

  /**
   * Where a paused or sought second goes.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}

type ISnapshot = AutoMovieViewerInspectorPlayhead.ISnapshot;
