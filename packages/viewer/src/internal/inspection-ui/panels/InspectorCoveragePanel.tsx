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
import { InspectorRows } from "../InspectorRows";

/**
 * The coverage and findings the newest packet records for one typed path.
 *
 * The panel follows the feed only while a path is typed.
 */
export function InspectorCoveragePanel(
  props: IInspectorCoveragePanelProps,
): JSX.Element {
  const [typed, setTyped] = useState<string>("");
  const path: string = typed.trim();
  const packet: IAutoMovieInspectionDiagnostics | null = useSyncExternalStore(
    props.feed.subscribe,
    (): IAutoMovieInspectionDiagnostics | null =>
      path === "" ? null : props.feed.getSnapshot(),
  );
  const selected: ISelected | null = useMemo(
    (): ISelected | null =>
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
            <InspectorRows
              label="Coverage ranges"
              rows={selected.coverage}
              id={(_: ICoverage, index: number): string => String(index)}
            >
              {({ range, status }: ICoverage): JSX.Element => (
                <div style={{ paddingBottom: 4 }}>
                  <code>{range.coverage.check}</code>{" "}
                  {range.coverage.paths?.join(" / ")}{" "}
                  {range.coverage.basis === undefined
                    ? ""
                    : range.coverage.basis + " "}
                  {status.replaceAll("-", " ")}
                  {" at "}
                  {describeInspectorTime(range.first, props.fps)}
                  {range.samples === 1
                    ? ""
                    : " to " + describeInspectorTime(range.last, props.fps)}
                  {range.coverage.success
                    ? ""
                    : " (" + range.coverage.reason + ")"}
                </div>
              )}
            </InspectorRows>
          )}
          {selected.episodes.length === 0 ? null : (
            <InspectorRows
              label="Finding episodes"
              rows={selected.episodes}
              id={(_: IEpisode, index: number): string => String(index)}
            >
              {(episode: IEpisode): JSX.Element => (
                <div style={{ paddingBottom: 4 }}>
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
                </div>
              )}
            </InspectorRows>
          )}
        </div>
      )}
    </>
  );
}

type ISelected = AutoMovieRenderInspectionMarks.ISelectedDiagnostics;

type ICoverage = ISelected["coverage"][number];

type IEpisode = ISelected["episodes"][number];

interface IInspectorCoveragePanelProps {
  /** The mounted scene's newest packet. */
  feed: IInspectorDiagnosticFeed;

  /** The subject's frames per second, or null before a subject is ready. */
  fps: number | null;

  /** Show one observation's evidence on the picture. */
  onShow: (observation: IAutoMovieInspectionDiagnostics.IObservation) => void;
}
