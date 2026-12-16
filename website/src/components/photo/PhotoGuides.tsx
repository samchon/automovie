import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import type { IPhotoDetection } from "../../recovery/structures/IPhotoDetection";
import type { IPhotoSilhouette } from "../../recovery/structures/IPhotoSilhouette";
import { FRONT, LEVELS, SIDE } from "./photoMarks";
import type { IEdges, IMarks, Site } from "./photoMarks";

interface IGuides {
  width: number;
  height: number;
  marks: IMarks;
  selected: Site;
  detection: IPhotoDetection | null;
}

/** A transparent probability map, aligned to the edges of the oriented photo. */
function Mask({ mask }: { mask: IPhotoSilhouette }): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context: CanvasRenderingContext2D | null | undefined = canvas.current?.getContext("2d");
    if (!context) return;
    const image: ImageData = context.createImageData(mask.width, mask.height);
    context.fillStyle = getComputedStyle(context.canvas).getPropertyValue("--am-viewport-lit").trim();
    context.fillRect(0, 0, 1, 1);
    const tint: Uint8ClampedArray = context.getImageData(0, 0, 1, 1).data;
    for (let i: number = 0; i < mask.probabilities.length; ++i) {
      image.data[i * 4] = tint[0]!;
      image.data[i * 4 + 1] = tint[1]!;
      image.data[i * 4 + 2] = tint[2]!;
      image.data[i * 4 + 3] = mask.probabilities[i]! * 96;
    }
    context.putImageData(image, 0, 0);
  }, [mask]);
  return <canvas ref={canvas} width={mask.width} height={mask.height} aria-hidden="true" />;
}

/** The first pixel's centre is (0, 0) and the first corner is (-0.5, -0.5). */
export function PhotoGuides({ width, height, marks, selected, detection }: IGuides): ReactElement {
  const radius: number = Math.min(width, height) / 110;
  return <>
    {detection?.person && <Mask mask={detection.person.silhouette} />}
    <svg aria-hidden="true" viewBox={`-0.5 -0.5 ${width} ${height}`} preserveAspectRatio="none">
      {detection?.person?.pose.sites.map(({ name, x, y, visibility }) =>
        <circle key={name} cx={x} cy={y} r={radius} opacity={visibility} />)}
      {detection?.face?.points.map(({ x, y }, i) =>
        <circle key={i} cx={x} cy={y} r={radius / 5} />)}
      {LEVELS.map((site) => {
        const y: number | undefined = marks.levels[site];
        return y === undefined ? null :
          <line key={site} x1={0} x2={width} y1={y} y2={y} data-active={site === selected} />;
      })}
      {[...FRONT, ...SIDE].map((site) => {
        const span: IEdges | undefined = marks.spans[site];
        if (span?.y === undefined) return null;
        return <g key={site} data-active={site === selected}>
          <line x1={span.left ?? 0} x2={span.right ?? width} y1={span.y} y2={span.y} />
          {span.left !== undefined && <circle cx={span.left} cy={span.y} r={radius} />}
          {span.right !== undefined && <circle cx={span.right} cy={span.y} r={radius} />}
        </g>;
      })}
    </svg>
  </>;
}
