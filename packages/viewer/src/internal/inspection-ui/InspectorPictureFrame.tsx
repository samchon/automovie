import type { IAutoMovieInspectionPickPoint } from "@automovie/interface";
import type { JSX } from "react";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";

/**
 * What lies over one picture of the canvas: the picked points at their fractions
 * of it and, when it stands beside others, why it could not be drawn and its
 * caption, which shows it alone.
 */
export function InspectorPictureFrame(
  props: IInspectorPictureFrameProps,
): JSX.Element {
  const { picture, caption, picks, show }: typeof props = props;
  return (
    <div
      className="am-frame"
      role="group"
      aria-label={caption}
      style={
        picture === null
          ? { inset: 0 }
          : {
              left: picture.left,
              top: picture.top,
              width: picture.width,
              height: picture.height,
            }
      }
    >
      {picture === null || picture.error === null ? null : (
        <p role="alert" className="am-refused">
          {picture.error}
        </p>
      )}
      {picks.map(
        ({ u, v }: IAutoMovieInspectionPickPoint, index: number): JSX.Element => (
          <span
            key={index}
            className="am-pick"
            role="img"
            aria-label={`Picked point ${index + 1}, u ${u}, v ${v}`}
            style={{ left: `${u * 100}%`, top: `${v * 100}%` }}
          >
            {index + 1}
          </span>
        ),
      )}
      {picture === null ? null : (
        <button
          type="button"
          className="am-caption"
          title="Show this picture alone"
          onClick={show}
        >
          {caption}
        </button>
      )}
    </div>
  );
}

interface IInspectorPictureFrameProps {
  /** Its place beside others, or null for the only picture of the canvas. */
  readonly picture: IAutoMovieViewerInspectorScene.IPicture | null;

  /** Its view and pass in words. */
  readonly caption: string;

  /** The picked points. */
  readonly picks: readonly IAutoMovieInspectionPickPoint[];

  /** Show this picture alone. */
  readonly show: () => void;
}
