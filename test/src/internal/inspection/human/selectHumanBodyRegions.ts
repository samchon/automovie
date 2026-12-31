import type { IHumanInspectionRegion } from "./IHumanInspectionRegion.ts";
import type { IHumanInspectionView } from "./IHumanInspectionView.ts";

type Side = "left" | "right";
type Bounds = { left: number; top: number; right: number; bottom: number };

const WHOLE = new Set(["whole", "body", "figure", "shape"]);
const BOTH: readonly Side[] = ["left", "right"];

/** Each join keeps its adjacent fitted sections in the same picture. */
const JOINS = {
  shoulder: ["shoulder", "acromion", "deltoid", "axilla"],
  axilla: ["shoulder", "axilla", "upperArm"],
  elbow: ["upperArm", "elbow", "forearm"],
  wrist: ["forearm", "wrist", "palmWrist"],
  palm: ["wrist", "palmWrist", "knuckle", "palm"],
  hand: ["palm", "thumb.root", "index.root", "pinky.root", "middle.tip"],
  hip: ["hip", "thigh", "midThigh"],
  knee: ["lowerThigh", "knee", "lowerPatella", "tibialTuberosity"],
  ankle: ["ankleTape", "ankle", "heel"],
  foot: ["heel", "ball", "bigtoe.tip", "littletoe.tip"],
} as const;

/**
 * Locate body regions on a matched adult construction view. The caller
 * verifies the camera and subject. Coordinates are native raster pixels.
 * Each source is a markHumanShape boundary/point path, optionally prefixed
 * by its kind. Right occurrences carry .right before the two row indices.
 *
 * Front and back can show both sides. Profiles and obliques require the
 * near side only. A projected point behind the figure supplies no evidence.
 * A regional view follows HUMAN_CAPTURE_REGIONS (unprefixed paired close-ups
 * are right-sided). A full view requests every applicable region.
 *
 * The arm beside the trunk, parted thighs and spaces between digits can
 * expose background. Keep those windows separate for silhouette inspection.
 * A component at their edge alone cannot establish an opening in the mesh.
 *
 * @reference https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/geometry.cpp#L799-L807
 * The two floored pixel extrema both belong to a point-set bounding rectangle.
 * @reference https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/contours_new.cpp#L663
 * Contour extraction isolates the crop with an artificial background border.
 */
export function selectHumanBodyRegions(view: IHumanInspectionView): readonly IHumanInspectionRegion[] {
  const whole = WHOLE.has(view.region);
  const sides: readonly Side[] = view.direction === "front" || view.direction === "back" || view.direction === "belowFront" ? BOTH
    : view.direction === "left" || view.direction === "leftOblique" ? ["left"]
    : view.direction === "right" || view.direction === "rightOblique" ? ["right"] : [];
  if (!sides.length) return [];
  const bounds = new Map<string, Bounds>();
  for (const point of Object.values(view.landmarks)) {
    const { source, visible, x, y } = point;
    if (visible !== true || !Number.isFinite(x) || !Number.isFinite(y) ||
      x < 0 || x >= view.width || y < 0 || y >= view.height) continue;
    const match = /^(?:boundary\/point\/)?([a-zA-Z][a-zA-Z.]*)\/\d+\/\d+$/u.exec(source);
    if (!match) continue;
    const name = match[1]!;
    if (name.endsWith(".") || name.includes("..")) continue;
    const box = bounds.get(name);
    if (!box) bounds.set(name, { left: x, top: y, right: x, bottom: y });
    else {
      box.left = Math.min(box.left, x);
      box.top = Math.min(box.top, y);
      box.right = Math.max(box.right, x);
      box.bottom = Math.max(box.bottom, y);
    }
  }

  const regions: IHumanInspectionRegion[] = [];
  const include = (name: string, side: IHumanInspectionRegion["side"], anchors: readonly string[]): void => {
    const missing: string[] = [];
    let left = view.width;
    let top = view.height;
    let right = -1;
    let bottom = -1;
    for (const anchor of anchors) {
      const extent = bounds.get(anchor);
      if (!extent) {
        missing.push(anchor);
        continue;
      }
      left = Math.min(left, Math.floor(extent.left));
      top = Math.min(top, Math.floor(extent.top));
      right = Math.max(right, Math.floor(extent.right));
      bottom = Math.max(bottom, Math.floor(extent.bottom));
    }
    // Pixel extrema are inclusive. The crop's far edges are exclusive.
    regions.push({
      name, side, missing,
      box: missing.length ? null : [left, top, right - left + 1, bottom - top + 1],
    });
  };
  const on = (side: Side, name: string): string => side === "left" ? name : `${name}.right`;
  if (whole || view.region === "trunk" || view.region === "spine")
    include("trunk", "midline", ["neck", ...sides.flatMap((side) => [on(side, "shoulder"), on(side, "hip")])]);
  if (sides.length === 2 && (whole || view.region === "pelvis" || view.region === "groin"))
    include("thighGap", "midline", ["hip", "hip.right", "thigh", "thigh.right"]);
  for (const side of sides) {
    const selected = (name: string): boolean =>
      whole || view.region === `${side}-${name}` || (side === "right" && view.region === name);
    const paired = (name: string, anchors: readonly string[]): void =>
      include(name, side, anchors.map((anchor) => on(side, anchor)));
    for (const [name, anchors] of Object.entries(JOINS))
      if (selected(name) || (name === "palm" && selected("hand")) || (name === "hip" && view.region === "pelvis"))
        paired(name, anchors);
    if (selected("axilla")) paired("armTrunkGap", ["axilla", "upperArm"]);
    if (selected("hand")) paired("fingerGaps", ["index.web", "middle.web", "ring.web", "middle.tip"]);
    if (selected("foot")) paired("toeGaps", ["bigtoe.web", "indextoe.web", "middletoe.web", "ringtoe.web", "bigtoe.tip"]);
  }
  return regions;
}
