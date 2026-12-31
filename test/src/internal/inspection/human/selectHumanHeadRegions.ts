import type { IHumanInspectionRegion } from "./IHumanInspectionRegion.ts";
import type { IHumanInspectionView } from "./IHumanInspectionView.ts";

type Side = IHumanInspectionRegion["side"];
type Point = IHumanInspectionView["landmarks"][string];
type Span = readonly [first: number, last: number];
interface IGroup {
  readonly path: string;
  readonly span?: Span;
}

/**
 * Select native pixel crops for the matched construction views. A direction
 * names the subject's side. Projection, depth visibility and provenance must
 * already be established by the adapter for this cell. Never mirror a point
 * from the other side or estimate a feature from the dimensions of the raster.
 *
 * `markHumanShape` publishes boundary/point paths as name/index/vertex.
 * `buildHeadManifold` orders each open lip sheet from the left commissure
 * through the midline to the right. The 64 jaw and throat columns run from
 * the nape over the left side to the chin and back over the right. Keep the
 * two lips, the opening in each wing and each concha distinct. Crops locate
 * the evidence without closing a contour or filling a hole.
 *
 * The auricle's outer contour uses visible sketch/point samples of ear.
 * Named points use landmark/<name> from the projected Human landmarks.
 * Paired right parts carry the same .right suffix as in the capture.
 * The pixel bounds follow OpenCV's inclusive extrema, including the
 * last occupied pixel of the final row (imgproc/test/test_boundingrect.cpp).
 * https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/geometry.cpp
 * https://github.com/opencv/opencv/blob/4.x/modules/imgproc/test/test_boundingrect.cpp
 */
export function selectHumanHeadRegions(view: IHumanInspectionView): readonly IHumanInspectionRegion[] {
  const result: IHumanInspectionRegion[] = [];
  const { direction, region, width, height } = view;
  const all = region === "whole" || region === "head" || region === "face" ||
    region === "shape" || region === "figure" || region === "body";
  if (!all && region !== "eyes" && region !== "nose" && region !== "mouth" &&
    region !== "ear" && region !== "jaw" && region !== "neck") return result;
  const front = direction === "front";
  const below = direction === "belowFront";
  const back = direction === "back";
  const sides: readonly ("left" | "right")[] = front || below || back ? ["left", "right"]
    : direction === "left" || direction === "leftOblique" ? ["left"]
    : direction === "right" || direction === "rightOblique" ? ["right"] : [];
  if (!sides.length) return result;
  const rows = new Map<string, { index: number; point: Point }[]>();
  const landmarks = new Map<string, Point>();
  for (const point of Object.values(view.landmarks)) {
    const source = point.source;
    const named = /^(?:landmark\/)?(nasion|pronasale|labraleSuperius|labraleInferius|(?:supraorbitale|subpupil|cheekbone)(?:\.right)?)$/u.exec(source);
    if (named) landmarks.set(named[1]!, point);
    const match = /^(?:(boundary|sketch)\/point\/)?((?:lid\.(?:front|crease)|alar|nostril|concha|ear)(?:\.right)?|lip\.(?:upper|lower)|jaw|throat)\/(\d+)\/(\d+)$/u.exec(source);
    if (!match) continue;
    const name = match[2]!;
    const ear = name === "ear" || name === "ear.right";
    if (match[1] && match[1] !== (ear ? "sketch" : "boundary")) continue;
    const row = rows.get(name) ?? [];
    row.push({ index: Number(match[ear ? 4 : 3]), point });
    rows.set(name, row);
  }

  const crop = (name: string, side: Side, required: readonly (IGroup | string)[]): void => {
    const missing: string[] = [];
    let x0 = width;
    let y0 = height;
    let x1 = -1;
    let y1 = -1;
    const include = (point: Point | undefined): boolean => {
      if (!point?.visible || !point.source.trim()) return false;
      const x = Math.floor(point.x);
      const y = Math.floor(point.y);
      if (!(x >= 0 && x < width && y >= 0 && y < height)) return false;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
      return true;
    };
    for (const group of required) {
      if (typeof group === "string") {
        if (!include(landmarks.get(group))) missing.push(group);
        continue;
      }
      const { path, span } = group;
      // A single visible station cannot establish a margin, even where
      // two sheets touch at the same pixel.
      const visible = new Set<number>();
      for (const { index, point } of rows.get(path) ?? []) {
        if (span && (index < span[0] || index > span[1])) continue;
        if (include(point)) visible.add(index);
      }
      if (visible.size < 2) missing.push(path);
    }
    // OpenCV's integer boundingRect includes both extrema. Use the native
    // top-left coordinates, including the last pixel on either image edge.
    if (!missing.length && (x0 === x1 || y0 === y1)) missing.push("collapsed projection");
    result.push({
      name, side, missing,
      box: missing.length ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1],
    });
  };

  if ((all || region === "nose") && !back && !below)
    crop("bridge", "midline", [
      "nasion", "pronasale", ...sides.map((side) => ({ path: side === "left" ? "alar" : "alar.right" })),
    ]);
  for (const side of sides) {
    const left = side === "left";
    const suffix = left ? "" : ".right";
    const paired = (name: string): IGroup => ({ path: name + suffix });
    if ((all || region === "eyes") && !back && !below) {
      crop("eyelid", side, [paired("lid.front"), paired("lid.crease")]);
      if (front || direction === "leftOblique" || direction === "rightOblique")
        crop("brow and cheek", side, [
          "supraorbitale" + suffix, "subpupil" + suffix, "cheekbone" + suffix, paired("lid.front"),
        ]);
    }
    if ((all || region === "nose") && !back) {
      crop("wing", side, [paired("alar")]);
      // Only the basal view is required to show the inside of both rims.
      if (below) crop("nostril", side, [paired("nostril")]);
    }
    if ((all || region === "mouth") && !back && !below) {
      const span: Span = left ? [0, 10] : [10, 20];
      crop("lip", side, [
        { path: "lip.upper", span }, { path: "lip.lower", span },
        "labraleSuperius", "labraleInferius",
      ]);
    }
    if ((all || region === "ear") && !below && !front) {
      if (back) crop("ear root", side, [paired("ear")]);
      else crop("ear", side, [paired("concha"), paired("ear")]);
    }
    if (all || region === "jaw" || region === "neck") {
      const span: Span = back ? (left ? [0, 16] : [48, 63]) : left ? [16, 32] : [32, 48];
      crop(back ? "nape" : "jaw", side, [{ path: "jaw", span }, { path: "throat", span }]);
    }
  }
  return result;
}
