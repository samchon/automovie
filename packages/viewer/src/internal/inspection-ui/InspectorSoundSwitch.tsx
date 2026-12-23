import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/** Turns the subject's sound on and off and says what the sound does. */
export function InspectorSoundSwitch(props: IProps): JSX.Element {
  const { state }: IProps = props;
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={state.status !== "off"}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            props.turn(event.target.checked)
          }
        />{" "}
        sound
      </label>
      {state.status === "preparing" ? (
        <span role="status">mixing the sound…</span>
      ) : null}
      {state.message === null ? null : (
        <span role="alert" style={{ whiteSpace: "pre-line" }}>
          {state.message}
        </span>
      )}
    </>
  );
}

interface IProps {
  /** What the sound does now. */
  state: IAutoMovieViewerInspectorScene.ISoundState;

  /** Turn the sound on or off. */
  turn: (on: boolean) => void;
}
