import type { IAutoMovieVector3 } from "@automovie/interface";
import type { JSX } from "react";

import type { IAutoMovieViewerInspectorPanel } from "../../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorReports } from "../../../inspector/IAutoMovieViewerInspectorReports";
import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import { useInspectorReport } from "../useInspectorReport";

/** Read the selected trail at the exact second of the painted picture. */
export function InspectorMotionTrailPanel(
  props: IInspectorMotionTrailPanelProps,
): JSX.Element | null {
  const drawn: IAutoMovieViewerInspectorReports.ITrails | null =
    useInspectorReport(props.context.reports, INSPECTOR_REPORTS.trails);
  const rows: JSX.Element[] = [];
  for (const trail of drawn?.trails ?? []) {
    const at: number = trail.times.indexOf(drawn!.seconds);
    const sample = trail.motion?.samples[at];
    if (sample === undefined) continue;
    const route = trail.motion?.route;
    const { time, entry, baseline, phase, forward, projection, support } =
      sample;
    const origin = {
      x: trail.positions[at * 3]!,
      y: trail.positions[at * 3 + 1]!,
      z: trail.positions[at * 3 + 2]!,
    };
    const heading: number | undefined =
      forward === undefined || (forward.x === 0 && forward.z === 0)
        ? undefined
        : (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
    rows.push(
      <li key={trail.path}>
        <strong>{trail.path || "Scene root"}</strong>
        <div>
          Film {time.filmTime} s
          {time.outputFrame === undefined ? "" : `, frame ${time.outputFrame}`}
          {time.shot === undefined
            ? ""
            : ` · ${time.shot.path} at ${time.shot.time} s`}
          {entry === null ? "" : `, entry ${entry}`}
        </div>
        <div>
          World origin {vector(origin)} m ·{" "}
          {trail.stationary ? "sampled stationary" : "moved across samples"}
        </div>
        {route === undefined ? null : (
          <div>
            Route {route.id} · requested {number(route.requestedSpeed)} m/s ·
            effective {number(route.effectiveSpeed)} m/s
          </div>
        )}
        {baseline === undefined ? null : (
          <div>
            World route baseline {vector(baseline.position)} m · heading{" "}
            {number(baseline.yawDeg)}°
          </div>
        )}
        {forward === undefined ? null : (
          <div>
            World forward {vector(forward)}
            {heading === undefined ? "" : ` · heading ${number(heading)}°`}
          </div>
        )}
        {phase === undefined ? null : (
          <div>Gait phase {number(phase)} cycles</div>
        )}
        <div>
          Delivery projection {projection.status}
          {projection.status === "in-frame" ||
          projection.status === "outside" ||
          projection.status === "depth-clipped"
            ? ` · NDC ${vector(projection.ndc)}` : ""}
        </div>
        <div>
          {support === undefined
            ? "No support binding supplied"
            : !support.success
              ? "Selected support unavailable"
              : `Support ${support.path || "scene root"} · local ${vector(support.local)} m · gap ${number(support.gap)} m · slip ${number(support.slip)} m`}
        </div>
      </li>,
    );
  }
  return rows.length === 0 ? null : (
    <section aria-label="Motion trail samples">
      <ul className="am-plain">{rows}</ul>
    </section>
  );
}

const DISPLAY_NUMBER: Intl.NumberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 6,
  useGrouping: false,
});

function number(value: number): string {
  return DISPLAY_NUMBER.format(value);
}

function vector(value: IAutoMovieVector3): string {
  return `(${number(value.x)}, ${number(value.y)}, ${number(value.z)})`;
}

interface IInspectorMotionTrailPanelProps {
  /** The inspector's state. */
  readonly context: IAutoMovieViewerInspectorPanel.IContext;
}
