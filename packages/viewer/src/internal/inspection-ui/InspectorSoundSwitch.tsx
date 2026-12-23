import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { useInspectorReport } from "./useInspectorReport";

/** Turns the subject's sound on and off and says what the sound does. */
export function InspectorSoundSwitch(props: IProps): JSX.Element {
  const state: IAutoMovieViewerInspectorScene.ISoundState = useInspectorReport(
    props.reports,
    INSPECTOR_REPORTS.sound,
  );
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
        <span role="alert" className="am-message">
          {state.message}
        </span>
      )}
    </>
  );
}

interface IProps {
  /** The subject's reports, which say what the sound does. */
  reports: IAutoMovieViewerInspectorReports;

  /** Turn the sound on or off. */
  turn: (on: boolean) => void;
}
