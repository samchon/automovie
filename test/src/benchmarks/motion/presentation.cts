import type { Page } from "playwright";

/** Browser presentation trace measurement and parser helpers. */
export type presentation = {
  /** Trace a Playwright page playback and summarize compositor presentations. */
  measurePresentation: typeof measurePresentation;
  /** Pair Chromium compositor pipeline reports with Viz display timestamps. */
  reportedPresentation: typeof reportedPresentation;
};
const prefix = "automovie.stagedCrowd.";

const displayEvent = "Display::FrameDisplayed";

interface IFrameReport {
  layer_tree_host_id?: number;
  state?: string;
  display_trace_id?: number | string;
}

interface ITraceEvent {
  name: string;
  pid: number;
  tid: number;
  ts: number;
  ph?: string;
  id?: number | string;
  id2?: { global?: string; local?: string };
  args?: { frame_reporter?: IFrameReport; chrome_frame_reporter?: IFrameReport };
}

interface ICompositorFrame {
  report: IFrameReport;
  started: number;
  ended: number | undefined;
}

interface IPresentationSummary {
  completePresentations: number;
  partialReports: number;
  droppedReports: number;
  unpairedReports: number;
  duplicatePresentationTimestamps: number;
  presentationIntervalsMs: { p50Ms: number; p95Ms: number; p99Ms: number } | null;
}

async function measurePresentation<Playback>(
  page: Page,
  play: () => Promise<Playback>,
) {
  const client = await page.context().newCDPSession(page);
  const events: ITraceEvent[] = [];
  client.on("Tracing.dataCollected", ({ value }) => {
    for (const event of value)
      if (isTraceEvent(event) &&
          (event.name === "PipelineReporter" || event.name === displayEvent || event.name.startsWith(prefix)))
        events.push(event);
  });
  const finished = new Promise<{ dataLossOccurred: boolean }>((resolve) => {
    client.once("Tracing.tracingComplete", resolve);
  });
  try {
    await client.send("Tracing.start", {
      transferMode: "ReportEvents",
      traceConfig: {
        includedCategories: [
          "blink.user_timing",
          "cc",
          "benchmark",
          "viz",
          "disabled-by-default-display.framedisplayed",
        ],
      },
    });
    let playback: Playback;
    try {
      playback = await play();
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                resolve(undefined);
              });
            });
          }),
      );
    } finally {
      await client.send("Tracing.end");
      const { dataLossOccurred } = await finished;
      if (dataLossOccurred) events.length = 0;
    }
    return { playback, ...reportedPresentation(events) };
  } finally {
    await client.detach();
  }
}

function isTraceEvent(event: unknown): event is ITraceEvent {
  return typeof event === "object" && event !== null &&
    "name" in event && typeof event.name === "string" &&
    "pid" in event && typeof event.pid === "number" &&
    "tid" in event && typeof event.tid === "number" &&
    "ts" in event && typeof event.ts === "number";
}

/** Pair Chromium compositor reports and read unique Viz presentations. */
function reportedPresentation(events: readonly ITraceEvent[]) {
  const start = events.filter(({ name }) => name === prefix + "begin");
  const end = events.filter(
    ({ name, pid }) => name === prefix + "end" && pid === start[0]?.pid,
  );
  if (start.length !== 1 || end.length !== 1)
    return { available: false, reason: "missing or ambiguous shot marks" };
  const [from] = start;
  const [until] = end;
  const boundaries = events.filter(({ name, pid, ts }) =>
    name.startsWith(prefix + "phase.") && pid === from.pid && from.ts <= ts && ts < until.ts,
  ).sort((a, b) => a.ts - b.ts);
  const pipeline = events.filter(
    ({ name, pid }) => name === "PipelineReporter" && pid === from.pid,
  );
  const endings = new Map(
    pipeline.flatMap((event) => {
      const id = track(event);
      return id === undefined || event.ph !== "e" ? [] : [[id, event.ts]];
    }),
  );
  const frames = pipeline.flatMap((event) => {
    if (event.ph !== "b" || event.ts < from.ts || event.ts >= until.ts)
      return [];
    const report = event.args?.frame_reporter ?? event.args?.chrome_frame_reporter;
    if (report?.layer_tree_host_id === undefined) return [];
    const id = track(event);
    return [
      {
        report,
        started: event.ts,
        ended: id === undefined ? undefined : endings.get(id),
      },
    ];
  });
  const trees = new Set(frames.map(({ report }) => report.layer_tree_host_id));
  if (trees.size !== 1)
    return { available: false, reason: "missing or ambiguous compositor layer tree" };
  const result = summarize(frames);
  const last = Math.max(
    until.ts,
    ...frames.map(({ ended }) => ended ?? until.ts),
  );
  const displayed = events.filter(
    ({ name, ts }) => name === displayEvent && from.ts <= ts && ts <= last,
  );
  const displayTracks = new Set(
    displayed.map(({ pid, tid }) => `${pid}:${tid}`),
  );
  const displayTimes = new Set(displayed.map(({ ts }) => ts));
  const completeTimes = frames.flatMap(({ report, ended }) =>
    report.state === "STATE_PRESENTED_ALL" && report.display_trace_id !== undefined && ended !== undefined && Number.isFinite(ended)
      ? [ended]
      : [],
  );
  const matchedDisplayTimestamps = new Set(
    completeTimes.filter((time) => displayTimes.has(time)),
  ).size;
  const evidence = {
    layerTree: [...trees][0],
    observedVizDisplayTimestamps: displayTimes.size,
    matchedDisplayTimestamps,
    ...result,
  };
  // Chrome traces the Viz driver's feedback timestamp on Display::FrameDisplayed.
  // A renderer reporter on its own can have duplicate or incomplete feedback.
  if (displayTracks.size !== 1 || result.duplicatePresentationTimestamps !== 0 ||
      matchedDisplayTimestamps < 2 || matchedDisplayTimestamps !== result.completePresentations)
    return {
      ...evidence, available: false, presentationIntervalsMs: null,
      reason: "no uniquely matched renderer and Viz presentation timeline",
    };
  return {
    ...evidence,
    available: true,
    phases: boundaries.map(({ name, ts }, i) => ({
      phase: Number(name.slice((prefix + "phase.").length)),
      ...summarize(frames.filter(({ started }) => ts <= started && started < (boundaries[i + 1]?.ts ?? until.ts))),
    })),
  };
}

function track(event: ITraceEvent): string | undefined {
  if (event.id2?.global !== undefined) return `global:${event.id2.global}`;
  const local = event.id2?.local ?? event.id;
  return local === undefined ? undefined : `${event.pid}:${local}`;
}

function summarize(frames: readonly ICompositorFrame[]): IPresentationSummary {
  const complete = new Map<number | string, number>();
  let partial = 0;
  let dropped = 0;
  let unpaired = 0;
  for (const { report, ended } of frames) {
    if (!Number.isFinite(ended)) ++unpaired;
    if (report.state === "STATE_PRESENTED_PARTIAL") ++partial;
    if (report.state === "STATE_DROPPED") ++dropped;
    if (
      report.state !== "STATE_PRESENTED_ALL" ||
      report.display_trace_id === undefined ||
      ended === undefined ||
      !Number.isFinite(ended)
    )
      continue;
    const earlier = complete.get(report.display_trace_id) ?? Infinity;
    complete.set(report.display_trace_id, Math.min(earlier, ended));
  }
  const times = [...complete.values()].sort((a, b) => a - b);
  const intervals = times.slice(1).map((time, i) => (time - times[i]) / 1000).sort(
    (a, b) => a - b,
  );
  return {
    completePresentations: times.length,
    partialReports: partial,
    droppedReports: dropped,
    unpairedReports: unpaired,
    duplicatePresentationTimestamps: times.length - new Set(times).size,
    presentationIntervalsMs: intervals.length === 0
      ? null
      : {
          p50Ms: intervals[Math.ceil(intervals.length * 0.5) - 1],
          p95Ms: intervals[Math.ceil(intervals.length * 0.95) - 1],
          p99Ms: intervals[Math.ceil(intervals.length * 0.99) - 1],
        },
  };
}

module.exports = { measurePresentation, reportedPresentation };
