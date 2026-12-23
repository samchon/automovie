import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";
import {
  AutoMovieRenderInspectionPath,
  AutoMovieRenderInspectionRequest,
} from "@automovie/render";
import type { ChangeEvent, JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import { formatInspectorColor } from "../formatInspectorColor";
import { useInspectorReport } from "../useInspectorReport";

/**
 * Controls for available mark kinds and x-ray, with the legend of the current picture.
 *
 * Render lists both declared and styled kinds. A kind is checked when the request holds its name as a mark pattern. Typed patterns keep their own controls. Swatches come from supplied or measured styles, and the legend counts what is drawn now.
 */
export function InspectorMarksPanel(
  props: IInspectorMarksPanelProps,
): JSX.Element {
  const { request, facts, reports, dispatch }: typeof props.context =
    props.context;
  const legend: readonly IAutoMovieInspectionLegendEntry[] = useInspectorReport(
    reports,
    INSPECTOR_REPORTS.legend,
  );
  const marks: string[] = request.inspection.marks;
  const colors: ReadonlyMap<string, number | undefined> =
    AutoMovieRenderInspectionRequest.listKindOptions(
      { request: request.inspection, marks: facts?.marks ?? [] },
      facts?.markKinds,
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
    <fieldset>
      <legend>Marks</legend>
      {listed.map((pattern: string): JSX.Element => {
        const kind: string = kinds.get(pattern) ?? pattern;
        const color: number | undefined = colors.get(kind);
        return (
          <label key={pattern} className="am-line">
            <input
              type="checkbox"
              checked={marks.includes(pattern)}
              onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                dispatch({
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
                className="am-color"
                style={{ background: formatInspectorColor(color) }}
              />
            ) : null}
            {kind}
          </label>
        );
      })}
      <label className="am-line">
        <input
          type="checkbox"
          checked={request.inspection.xray}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            dispatch({
              type: "switch",
              key: "xray",
              on: event.target.checked,
            })
          }
        />{" "}
        x-ray
      </label>
      <ul className="am-plain">
        {legend.map(
          (entry: IAutoMovieInspectionLegendEntry): JSX.Element => (
            <li key={`${entry.label}:${entry.color}`}>
              <span
                className="am-color"
                style={{ background: formatInspectorColor(entry.color) }}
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
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
