import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";
import {
  useMemo,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type JSX,
} from "react";

import type { IInspectorDiagnosticFeed } from "../../inspection/IInspectorDiagnosticFeed";
import { describeInspectorTime } from "../../inspection/describeInspectorTime";

/**
 * The coverage and findings the newest packet records for one typed path.
 *
 * The panel follows the feed only while a path is typed.
 */
export function InspectorCoveragePanel(
  props: IInspectorCoveragePanelProps,
): JSX.Element {
  const [typed, setTyped] = useState<string>("");
  const [expanded, setExpanded] = useState<boolean>(false);
  const path: string = typed.trim();
  const packet: IAutoMovieInspectionDiagnostics | null = useSyncExternalStore(
    props.feed.subscribe,
    (): IAutoMovieInspectionDiagnostics | null =>
      path === "" ? null : props.feed.getSnapshot(),
  );
  const selected: AutoMovieRenderInspectionMarks.ISelectedDiagnostics | null =
    useMemo(
      (): AutoMovieRenderInspectionMarks.ISelectedDiagnostics | null =>
        packet === null
          ? null
          : AutoMovieRenderInspectionMarks.selectDiagnostics({
              observations: AutoMovieRenderInspectionMarks.reduceEpisodes([
                packet,
              ]),
              paths: [path],
            }),
      [packet, path],
    );
  const maximum: number | undefined = expanded ? undefined : FOLDED;
  return (
    <>
      <label>
        Coverage path{" "}
        <input
          type="text"
          value={typed}
          onChange={(event: ChangeEvent<HTMLInputElement>): void =>
            setTyped(event.target.value)
          }
        />
      </label>
      {path === "" ? null : selected === null ? (
        <p>No diagnostic sample recorded.</p>
      ) : (
        <div>
          <p>
            {selected.coverage.length} of {selected.totalCoverage} coverage
            ranges, {selected.episodes.length} of {selected.totalEpisodes}{" "}
            finding episodes
          </p>
          {selected.coverage.length === 0 ? (
            <p>No coverage recorded for this path.</p>
          ) : (
            <ul>
              {selected.coverage
                .slice(0, maximum)
                .map(({ range, status }, index) => (
                  <li key={index}>
                    <code>{range.coverage.check}</code>{" "}
                    {range.coverage.paths?.join(" / ")}{" "}
                    {range.coverage.basis === undefined
                      ? ""
                      : range.coverage.basis + " "}
                    {status.replaceAll("-", " ")}
                    {" at "}
                    {describeInspectorTime(range.first)}
                    {range.samples === 1
                      ? ""
                      : " to " + describeInspectorTime(range.last)}
                    {range.coverage.success
                      ? ""
                      : " (" + range.coverage.reason + ")"}
                  </li>
                ))}
            </ul>
          )}
          {selected.episodes.slice(0, maximum).map((episode, index) => (
            <p key={index}>
              <code>{episode.worst.finding.code}</code>{" "}
              {episode.worst.finding.paths.join(" / ")}{" "}
              <button
                type="button"
                onClick={(): void => props.onShow(episode.first)}
              >
                first
              </button>{" "}
              <button
                type="button"
                onClick={(): void => props.onShow(episode.worst)}
              >
                worst
              </button>
            </p>
          ))}
          {Math.max(selected.coverage.length, selected.episodes.length) >
          FOLDED ? (
            <button type="button" onClick={(): void => setExpanded(!expanded)}>
              {expanded ? "Show fewer records" : "Show all selected records"}
            </button>
          ) : null}
        </div>
      )}
    </>
  );
}

/** Records of each list shown before the reader asks for all of them. */
const FOLDED: number = 12;

interface IInspectorCoveragePanelProps {
  /** The mounted scene's newest packet. */
  feed: IInspectorDiagnosticFeed;

  /** Show one observation's evidence on the picture. */
  onShow: (observation: IAutoMovieInspectionDiagnostics.IObservation) => void;
}
