import type { JSX } from "react";

import type { describeInspectorPicks } from "../../inspection/describeInspectorPicks";

/*
 * List each point the request picks, by the number its marker shows on the
 * picture, with the surfaces under it nearest first and the meshes the pick
 * could not read. A point no pick answers yet, as while playing, says so.
 */
export function InspectorPickPanel(
  props: IInspectorPickPanelProps,
): JSX.Element {
  return (
    <section aria-label="Picked points">
      <ol style={{ paddingLeft: 20, margin: 0 }}>
        {props.entries.map(
          (entry: describeInspectorPicks.IEntry): JSX.Element => (
            <li key={entry.label}>
              <strong>{entry.point}</strong>
              {entry.hits === null ? (
                <div style={{ color: "#666" }}>
                  Pause to read what lies here
                </div>
              ) : entry.hits.length === 0 ? (
                <div>Nothing drawn</div>
              ) : (
                <ol style={{ paddingLeft: 18, margin: "2px 0" }}>
                  {entry.hits.map(
                    (hit: string, order: number): JSX.Element => (
                      <li
                        key={order}
                        style={{ fontFamily: "monospace", fontSize: 12 }}
                      >
                        {hit}
                      </li>
                    ),
                  )}
                </ol>
              )}
              {entry.skipped.length === 0 ? null : (
                <div style={{ color: "#a60" }}>
                  Not read on the CPU: {entry.skipped.join(", ")}
                </div>
              )}
            </li>
          ),
        )}
      </ol>
    </section>
  );
}

interface IInspectorPickPanelProps {
  /*
   * The described points, in the request's order.
   */
  readonly entries: readonly describeInspectorPicks.IEntry[];
}
