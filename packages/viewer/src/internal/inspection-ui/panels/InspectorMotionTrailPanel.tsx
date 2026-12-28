import type {
  IAutoMovieInspectionTrailChannel,
  IAutoMovieVector3,
} from "@automovie/interface";
import { useMemo, type JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorReports } from "../../../inspector/IAutoMovieViewerInspectorReports";
import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import { describeInspectorTime } from "../../inspection/describeInspectorTime";
import { describeTrailChannel } from "../../inspection/describeTrailChannel";
import { prepareInspectorSecond } from "../../inspection/prepareInspectorSecond";
import { prepareQuantityFormat } from "../../inspection/prepareQuantityFormat";
import { prepareQuantitySeries } from "../../inspection/prepareQuantitySeries";
import { useInspectorReport } from "../useInspectorReport";

/**
 * Read the selected trails at the exact second of the painted picture: where
 * each object is, and one row for each quantity an owner reads of it.
 */
export function InspectorMotionTrailPanel(
  props: IInspectorMotionTrailPanelProps,
): JSX.Element | null {
  const { reports, fps }: typeof props.context = props.context;
  const drawn: IAutoMovieViewerInspectorReports.ITrails | null =
    useInspectorReport(reports, INSPECTOR_REPORTS.trails);
  const formatSecond: (seconds: number) => string = useMemo(
    (): ((seconds: number) => string) => prepareInspectorSecond(fps),
    [fps],
  );
  const formatMeters: (value: number) => string = useMemo(
    (): ((value: number) => string) => prepareQuantityFormat({ unit: "m" }),
    [],
  );
  const formatUnitless: (value: number) => string = useMemo(
    (): ((value: number) => string) => prepareQuantityFormat({ unit: "" }),
    [],
  );
  const series: ReturnType<typeof prepareQuantitySeries> = useMemo(prepareQuantitySeries, []);
  const rows: JSX.Element[] = [];
  for (const trail of drawn?.trails ?? []) {
    const at: number = trail.times.indexOf(drawn!.seconds);
    const sample = trail.samples?.[at];
    if (sample === undefined) continue;
    const { time, entry, projection } = sample;
    const origin: IAutoMovieVector3 = {
      x: trail.positions[at * 3]!,
      y: trail.positions[at * 3 + 1]!,
      z: trail.positions[at * 3 + 2]!,
    };
    rows.push(
      <li key={trail.path}>
        <strong>{trail.path || "Scene root"}</strong>
        <div>
          Film {describeInspectorTime(time, fps, formatSecond)}
          {time.shot === undefined
            ? ""
            : ` · ${time.shot.path} at ${formatSecond(time.shot.time)} s`}
          {entry === null ? "" : `, entry ${entry}`}
        </div>
        <div>
          World origin {formatVector(origin, formatMeters)} ·{" "}
          {trail.stationary ? "sampled stationary" : "moved across samples"}
        </div>
        <div>
          Delivery projection {projection.status}
          {"ndc" in projection
            ? ` · NDC ${formatVector(projection.ndc, formatUnitless)}`
            : ""}
        </div>
        {trail.channels.map(
          (channel: IAutoMovieInspectionTrailChannel): JSX.Element => (
            <div key={channel.id}>
              {channel.label} {describeTrailChannel(channel, at, series)}
            </div>
          ),
        )}
      </li>,
    );
  }
  return rows.length === 0 ? null : (
    <section aria-label="Motion trail samples">
      <ul className="am-plain">{rows}</ul>
    </section>
  );
}

function formatVector(
  { x, y, z }: IAutoMovieVector3,
  format: (value: number) => string,
): string {
  return `(${format(x)}, ${format(y)}, ${format(z)})`;
}

interface IInspectorMotionTrailPanelProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
