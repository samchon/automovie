import type { JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IInspectorPickEntry } from "../../inspection/IInspectorPickEntry";
import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import { describeInspectorPicks } from "../../inspection/describeInspectorPicks";
import { useInspectorReport } from "../useInspectorReport";

/**
 * List each point the request picks, by the number its marker shows on the
 * picture, with the surfaces under it nearest first, everything told of each,
 * and the meshes the pick could not read. A point no pick answers yet, as while
 * playing, says so.
 */
export function InspectorPickPanel(
  props: IInspectorPickPanelProps,
): JSX.Element {
  const { request, reports }: IAutoMovieViewerInspectorPanel.IContext =
    props.context;
  const entries: IInspectorPickEntry[] = describeInspectorPicks(
    request.inspection.pick,
    useInspectorReport(reports, INSPECTOR_REPORTS.picks),
  );
  return (
    <section aria-label="Picked points">
      <ol className="am-ordered">
        {entries.map(
          (entry: IInspectorPickEntry): JSX.Element => (
            <li key={entry.label}>
              <strong>{entry.point}</strong>
              {entry.hits === null ? (
                <div className="am-muted">Pause to read what lies here</div>
              ) : entry.hits.length === 0 ? (
                <div>Nothing drawn</div>
              ) : (
                <ol className="am-ordered am-entry">
                  {entry.hits.map(
                    (
                      {
                        path,
                        rows,
                      }: NonNullable<IInspectorPickEntry["hits"]>[number],
                      order: number,
                    ): JSX.Element => (
                      <li key={order} className="am-mono">
                        {path}
                        {rows.map(
                          (row: string, line: number): JSX.Element => (
                            <div key={line}>{row}</div>
                          ),
                        )}
                      </li>
                    ),
                  )}
                </ol>
              )}
              {entry.skipped.length === 0 ? null : (
                <div className="am-warning">
                  Not read on the CPU: {entry.skipped.join(", ")}
                </div>
              )}
              {entry.failures.map(
                (failure: string, order: number): JSX.Element => (
                  <div key={order} className="am-warning">
                    {failure}
                  </div>
                ),
              )}
            </li>
          ),
        )}
      </ol>
    </section>
  );
}

interface IInspectorPickPanelProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
