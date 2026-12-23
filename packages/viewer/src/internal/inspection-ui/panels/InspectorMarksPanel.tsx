import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";
import {
  AutoMovieRenderInspectionPath,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderApplyInspectionProps,
} from "@automovie/render";
import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorAction } from "../../../inspector/IAutoMovieViewerInspectorAction";

/**
 * Controls for available mark kinds and x-ray, with the legend of the current picture.
 *
 * Render lists both declared and styled kinds. A kind is checked when the request holds its name as a mark pattern. Typed patterns keep their own controls. Swatches come from supplied or measured styles, and the legend counts what is drawn now.
 */
export function InspectorMarksPanel(
  props: IInspectorMarksPanelProps,
): JSX.Element {
  const marks: string[] = props.request.inspection.marks;
  const colors: ReadonlyMap<string, number | undefined> =
    AutoMovieRenderInspectionRequest.listKindOptions(
      { request: props.request.inspection, marks: props.marks },
      props.markKinds,
    );
  // A kind is a name; a typed pattern that is no kind's name keeps its own row.
  const kinds: Map<string, string> = new Map(
    [...colors.keys()].map((kind: string): [string, string] => [
      AutoMovieRenderInspectionPath.escape(kind),
      kind,
    ]),
  );
  const listed: string[] = [...new Set([...kinds.keys(), ...marks])];
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <legend
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
        }}
      >
        Marks
      </legend>
      {listed.map((pattern: string): JSX.Element => {
        const kind: string = kinds.get(pattern) ?? pattern;
        const color: number | undefined = colors.get(kind);
        return (
          <label key={pattern} style={{ display: "block" }}>
            <input
              type="checkbox"
              checked={marks.includes(pattern)}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                props.dispatch({
                  type: "edit",
                  edits: [
                    {
                      type: event.target.checked ? "add" : "remove",
                      field: "inspection.marks",
                      item: pattern,
                    },
                  ],
                })
              }
            />{" "}
            {color !== undefined ? (
              <span
                style={{
                  display: "inline-block",
                  width: 10,
                  height: 10,
                  marginRight: 4,
                  background: `#${color.toString(16).padStart(6, "0")}`,
                }}
              />
            ) : null}
            {kind}
          </label>
        );
      })}
      <label style={{ display: "block" }}>
        <input
          type="checkbox"
          checked={props.request.inspection.xray}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            props.dispatch({
              type: "switch",
              key: "xray",
              on: event.target.checked,
            })
          }
        />{" "}
        x-ray
      </label>
      <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0" }}>
        {props.legend.map(
          (entry: IAutoMovieInspectionLegendEntry): JSX.Element => (
            <li key={`${entry.label}:${entry.color}`}>
              <span
                style={{
                  display: "inline-block",
                  width: 10,
                  height: 10,
                  marginRight: 6,
                  background: `#${entry.color.toString(16).padStart(6, "0")}`,
                }}
              />
              {entry.label} x{entry.count}
            </li>
          ),
        )}
      </ul>
    </fieldset>
  );
}

interface IInspectorMarksPanelProps {
  /**
   * The request shown.
   */
  request: IAutoMovieCapturePlanRequest;

  /**
   * The marks the subject supplies, from which the kinds are listed.
   */
  marks: NonNullable<IAutoMovieRenderApplyInspectionProps["marks"]>;

  /**
   * Mark kinds declared for the subject's lifetime.
   */
  markKinds?: readonly string[];

  /**
   * The legend of the current picture.
   */
  legend: readonly IAutoMovieInspectionLegendEntry[];

  /**
   * Where edits go.
   */
  dispatch: (action: IAutoMovieViewerInspectorAction) => void;
}
