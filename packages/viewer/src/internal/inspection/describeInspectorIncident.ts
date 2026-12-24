import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { describeInspectorFinding } from "./describeInspectorFinding";
import { describeInspectorTime } from "./describeInspectorTime";

/** One confirmed error as one line of the console. */
export function describeInspectorIncident(
  incident: IAutoMovieViewerInspectorScene.IIncident,
  fps: number | null,
): string {
  if (incident.kind === "first")
    return describeInspectorFinding(incident.observation, fps);
  const { episode, basis, firstSample }: typeof incident = incident;
  const joined: string =
    basis === "frames"
      ? "on consecutive frames"
      : "in painted playback samples, unchecked between them,";
  const measured: string = basis === "frames" ? "measured" : "observed";
  return `${episode.first.finding.paths.join(" / ")} ${joined} from ${describeInspectorTime(firstSample, fps)} to ${describeInspectorTime(episode.last, fps)}. Worst ${measured} at ${describeInspectorFinding(episode.worst, fps)}`;
}
