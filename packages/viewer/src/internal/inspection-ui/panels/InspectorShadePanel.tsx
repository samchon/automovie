import type { IAutoMovieInspectionPass } from "@automovie/interface";
import { AutoMovieRenderPass } from "@automovie/render";
import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import { messageOfInspectorError } from "../../inspection/messageOfInspectorError";
import { InspectorPassSetting } from "./InspectorPassSetting";

/**
 * Shade and surface: the pass the picture is drawn in, its settings, whether
 * surfaces are drawn, and whether a paused picture has the delivery's samples.
 *
 * The passes and their settings are the subject's own descriptions, or the
 * built-in ones until a subject is ready. The page draws the request's first
 * pass, so the one shown is `passes[0]`; choosing another replaces every pass
 * with it. A pass the subject lacks stays listed while the request names it.
 */
export function InspectorShadePanel(props: IProps): JSX.Element {
  const {
    request,
    facts,
    dispatch,
    refines,
    refine,
  }: typeof props.context = props.context;
  const passes: readonly IAutoMovieInspectionPass[] =
    facts?.passes ?? AutoMovieRenderPass.describe();
  const id: string = request.passes[0]!;
  const pass: IAutoMovieInspectionPass | undefined = passes.find(
    (offered: IAutoMovieInspectionPass): boolean => offered.id === id,
  );
  const settings: Readonly<Record<string, string>> =
    request.inspection.settings;
  const read: IRead =
    pass === undefined
      ? { values: {}, error: null }
      : readSettings(pass, settings[id]);
  function change(values: IAutoMovieInspectionPass.IValues): void {
    if (pass === undefined) return;
    const written: string | null = AutoMovieRenderPass.write(pass, values);
    dispatch({
      type: "edit",
      edits: [
        {
          type: "set",
          field: "inspection.settings",
          value: Object.fromEntries([
            ...Object.entries(settings).filter(
              ([key]: [string, string]): boolean => key !== id,
            ),
            ...(written === null ? [] : [[id, written]]),
          ]) as Record<string, string>,
        },
      ],
    });
  }
  return (
    <fieldset>
      <legend>Shade</legend>
      <select
        aria-label="Shade"
        title={pass?.description}
        value={id}
        onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
          dispatch({ type: "shade", shade: event.target.value })
        }
      >
        {passes.map(
          (offered: IAutoMovieInspectionPass): JSX.Element => (
            <option key={offered.id} value={offered.id}>
              {offered.label}
            </option>
          ),
        )}
        {pass === undefined ? (
          <option value={id}>{id} (not of this subject)</option>
        ) : null}
      </select>{" "}
      <label>
        <input
          type="checkbox"
          checked={request.inspection.surface}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            dispatch({
              type: "switch",
              key: "surface",
              on: event.target.checked,
            })
          }
        />{" "}
        surface
      </label>
      <label
        className="am-line"
        title="Average the pixels, the moments of the shutter and the points of the lens the delivery averages. Playback shows one of each."
      >
        <input
          type="checkbox"
          checked={refines}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            refine(event.target.checked)
          }
        />{" "}
        draw a paused picture as delivered
      </label>
      {pass?.parameters
        .filter((parameter: IAutoMovieInspectionPass.IParameter): boolean =>
          AutoMovieRenderPass.applies(parameter, read.values),
        )
        .map(
          (parameter: IAutoMovieInspectionPass.IParameter): JSX.Element => (
            <div key={`${id}:${parameter.id}`}>
              <InspectorPassSetting
                parameter={parameter}
                value={read.values[parameter.id]!}
                change={(value: number | string | boolean): void =>
                  change({ ...read.values, [parameter.id]: value })
                }
              />
            </div>
          ),
        )}
      {read.error === null ? null : (
        <p role="alert" className="am-error">
          {read.error}
        </p>
      )}
    </fieldset>
  );
}

/** The settings in force, or the defaults with why the text could not be read. */
function readSettings(
  pass: IAutoMovieInspectionPass,
  text: string | undefined,
): IRead {
  try {
    return { values: AutoMovieRenderPass.read(pass, text), error: null };
  } catch (error: unknown) {
    return {
      values: AutoMovieRenderPass.read(pass),
      error: messageOfInspectorError(error),
    };
  }
}

interface IRead {
  /** A value for each setting. */
  readonly values: IAutoMovieInspectionPass.IValues;

  /** Why the request's text could not be read, or null. */
  readonly error: string | null;
}

interface IProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
