import type { IAutoMoviePlayback } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";
import { AutoMovieViewerInspector } from "@automovie/viewer";
import { type ReactElement, useState } from "react";

import type { IInspection } from "../runtime/draw";
import styles from "./showcase.module.css";

/** Launch the checked-out CLI with the website as its production root. */
export const capture = [
  "./node_modules/.bin/ttsx.ps1", "--no-plugins", "-P", "../packages/cli/tsconfig.json",
  "../packages/cli/src/bin.ts", "capture", "--module", "src/showcase/subjects/index.ts",
] as const;

interface IProps {
  readonly id: string;
  readonly playback: IAutoMoviePlayback;
  readonly inspection: IInspection;
}

/** Keep the lead-in, transfer and release on the native grid, including three frames on each side. */
export function reviewTimes({ playback, inspection }: IProps): readonly number[][] {
  const fps = playback.frameRate;
  const last = Math.max(0, Math.ceil(playback.duration * fps) - 1);
  const decisive = (start: number, end: number): readonly [number, number] => [
    Math.max(0, Math.floor(start * fps) - 3),
    Math.min(last, Math.ceil(end * fps) + 3),
  ];
  const ranges = inspection.relations.map(({ interval }) => decisive(interval.start, interval.end));
  if (inspection.events.length)
    ranges.push(decisive(inspection.events[0]!.seconds, inspection.events.at(-1)!.seconds));
  const plan = AutoMovieRenderCapture.planReviewFrames({
    frameRate: [fps, 1], frames: [0, last], decisive: ranges, largestGap: [1, 10],
  });
  if (plan.type !== "planned") throw new Error("The native frame rate cannot cover this review.");
  const windows: number[][] = [];
  for (const frame of plan.frames) {
    const seconds = frame / fps;
    const current = windows.at(-1);
    if (!current || seconds - current[0]! >= 10) windows.push([seconds]);
    else current.push(seconds);
  }
  return windows;
}

/** Use the inspector's own request parser and quoting for portable, named rounds. */
function command(id: string, times: number[], round: string, marked: boolean): string {
  const query = new URLSearchParams({
    subject: id, at: times.join(","), round, passes: "beauty,clay",
    views: "film;front@ortho;right@ortho",
    collisions: marked ? "motion" : "required",
  });
  if (marked) query.set("marks", "joint,bone,contact,force");
  const request = AutoMovieRenderCapture.parsePlanAddress(query.toString());
  return AutoMovieViewerInspector.formatCommand(request, {
    command: capture, shell: "powershell",
  }).text;
}

export function Stills(props: IProps): ReactElement {
  const [commands, setCommands] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  function plan(mode: "current" | "review"): void {
    try {
      props.playback.pause();
      const windows = mode === "current" ? [[props.playback.currentTime]] : reviewTimes(props);
      setCommands(windows.flatMap((times, index) => [
        command(props.id, times, mode + "-clean-" + index, false),
        command(props.id, times, mode + "-marked-" + index, true),
      ]));
      setError(undefined);
    } catch (error) {
      setCommands([]);
      setError(error instanceof Error ? error.message : String(error));
    }
  }
  return (
    <details>
      <summary>Capture stills</summary>
      <p>Run these PowerShell commands from the website directory of a Windows checkout with workspace dependencies installed.</p>
      <p>Each round uses the delivery camera and two orthographic views.</p>
      <div className={styles.beats}>
        <button type="button" onClick={() => plan("current")}>Use this frame</button>
        <button type="button" onClick={() => plan("review")}>Plan the full review</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {commands.map((text) => <pre className={styles.command} key={text}>{text}</pre>)}
    </details>
  );
}
