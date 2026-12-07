import { SceneTrack } from "@automovie/gallery";
import type { IScenePlaybackFigure } from "./IScenePlaybackFigure";

/**
 * Decode every figure's bones at the reader's last seek into its bound pose
 * slots, and draw each pose.
 *
 * It decodes one row per bone and allocates nothing.
 *
 * @param reader The track's reader, already sought.
 * @param figures The figures.
 */
export function poseSceneFigures(
  reader: SceneTrack.IReader,
  figures: readonly IScenePlaybackFigure[],
): void {
  for (const { offset, pose, drawing } of figures) {
    const posed: SceneTrack.IPlacement[] = pose.posed;
    for (let i: number = 0; i < posed.length; i++)
      reader.read(offset + i * SceneTrack.STRIDE, posed[i]!);
    drawing.setPose(pose);
  }
}
