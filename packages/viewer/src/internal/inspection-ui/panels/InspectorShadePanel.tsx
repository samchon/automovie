import type { IAutoMovieInspectionPass } from "@automovie/interface";
import { AutoMovieRenderPass } from "@automovie/render";
import { useState, type ChangeEvent, type JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import { messageOfInspectorError } from "../../inspection/messageOfInspectorError";
import { InspectorEntryList } from "../InspectorEntryList";
import { InspectorPassSetting } from "./InspectorPassSetting";

/**
 * Shade and surface: the passes every view is drawn in, their settings, whether
 * surfaces are drawn, and whether a paused picture has the delivery's samples.
 *
 * The passes and their settings are the subject's own descriptions, or the
 * built-in ones until a subject is ready. The page draws every pass of the
 * request, and the panel edits one of them, the first until another is chosen;
 * passes are added and removed here too. A pass the subject lacks stays listed
 * while the request names it.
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
  const [chosen, choose] = useState<number>(0);
  const index: number = Math.min(chosen, request.passes.length - 1);
  const id: string = request.passes[index]!;
  const added: IAutoMovieInspectionPass | undefined = passes.find(
    (offered: IAutoMovieInspectionPass): boolean =>
      !request.passes.includes(offered.id),
  );
  function list(value: string[]): void {
    dispatch({
      type: "edit",
      edits: [{ type: "set", field: "passes", value }],
    });
  }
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
      <InspectorEntryList
        name="shade"
        entries={request.passes.map(
          (entry: string): string =>
            passes.find(({ id: other }): boolean => other === entry)?.label ??
            entry,
        )}
        chosen={index}
        choose={choose}
        add={
          added === undefined
            ? null
            : (): void => {
                list([...request.passes, added.id]);
                choose(request.passes.length);
              }
        }
        remove={(gone: number): void =>
          list(
            request.passes.filter(
              (_: string, order: number): boolean => order !== gone,
            ),
          )
        }
      />
      <select
        aria-label="Shade"
        title={pass?.description}
        value={id}
        onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
          list(
            request.passes.map((other: string, order: number): string =>
              order === index ? event.target.value : other,
            ),
          )
        }
      >
        {passes.map(
          (offered: IAutoMovieInspectionPass): JSX.Element => (
            <option
              key={offered.id}
              value={offered.id}
              disabled={
                offered.id !== id && request.passes.includes(offered.id)
              }
            >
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
