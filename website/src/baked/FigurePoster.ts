import type {
  SceneTrack,
  IScene,
  ITake,
} from "@automovie/gallery";
import { Color } from "three";
import { FigureProjection } from "./FigureProjection";
import type { PropShapes } from "./PropShapes";

/**
 * Draws a take as a still in the manner of a chronophotograph: each figure's
 * most extended pose solid, a few poses around it faint behind it, and the
 * paths its hands travel as thin lines. Every line comes from the take's own
 * bone placements through `FigureProjection`, so the still shows the
 * performance the player plays without drawing it in WebGL.
 *
 * The output is SVG text with fixed colours on its own ground, because an image
 * does not read the page's theme.
 */
export namespace FigurePoster {
  /** Width of the drawing, in its own units. */
  export const WIDTH: number = 480;

  /** Height of the drawing. */
  export const HEIGHT: number = 360;

  /**
   * The colours of a still: its ground, the floor lines, each performer in
   * turn, and the paths.
   */
  export const COLOUR: {
    ground: string;
    grid: string;
    figures: readonly string[];
    path: string;
  } = {
    ground: "#e9e7e1",
    grid: "#d5d1c7",
    figures: ["#262a31", "#46597a", "#7a5a3a", "#3f6b5a"],
    path: "#d0861b",
  };

  /** What to draw and how. */
  export interface IOptions {
    /** The view the scene opens with. */
    view: IScene.ICamera["view"];

    /** Seconds before which nothing is drawn, such as a trial's opening stand. */
    from?: number;

    /** The props' meshes, in the take's prop order; none drawn when absent. */
    props?: readonly PropShapes.IShape[];
  }

  /** The joints whose paths are drawn: the hands. */
  const PATHS: readonly string[] = [
    "leftMiddleProximal",
    "rightMiddleProximal",
  ];

  /**
   * Each limb end and the joint its reach is measured from, which choose the
   * key pose.
   */
  const REACH: readonly [string, string][] = [
    ["leftMiddleProximal", "chest"],
    ["rightMiddleProximal", "chest"],
    ["leftFoot", "hips"],
    ["rightFoot", "hips"],
  ];

  /**
   * How far a point must have moved on the screen since the last drawn pose
   * before the next faint pose is drawn, as a share of what moves. A slow bow
   * and a fast spin both get poses that stand apart.
   */
  const STEP: number = 0.25;

  /**
   * Faint poses drawn at most. They are the nearest to the key pose, so a walk
   * across the floor does not scatter them.
   */
  const GHOSTS: number = 4;

  /** Points of one soft surface that are followed at most. */
  const FOLLOWED: number = 64;

  /**
   * The colours of a surface without a material of its own.
   *
   * @todo Read them from `render`, once it publishes the materials it gives a
   *   cloth and a water surface that name none. Water in a take names no
   *   material yet, so all of it is drawn in this one colour.
   */
  const PLAIN: { cloth: string; water: string } = {
    cloth: "#855b3e",
    water: "#439dc6",
  };

  /** How one soft surface is painted. */
  interface IPaint {
    /** Its colour. */
    colour: string;

    /** Triangles drawn one by one, which keep an opening between two legs; hulled when absent. */
    triangles?: readonly number[];
  }

  /** The poses drawn around the key pose and the frames they span. */
  interface ISpread {
    /** The faint poses' frames, in film order. */
    chosen: number[];

    /** The first frame looked at. */
    lo: number;

    /** The last frame looked at. */
    hi: number;
  }

  /** A box on the screen. */
  interface IBox {
    /** Left edge, screen metres. */
    x0: number;

    /** Bottom edge. */
    y0: number;

    /** Right edge. */
    x1: number;

    /** Top edge. */
    y1: number;
  }

  /**
   * Draw a take.
   *
   * @param take The take.
   * @param options The view and what to draw.
   * @returns The SVG text.
   */
  export function draw(take: ITake, options: IOptions): string {
    const from: number = Math.min(options.from ?? 0, take.duration);
    const camera: FigureProjection.ICamera = FigureProjection.camera(
      options.view,
    );

    // Sample the take at its own rate from the first drawn second.
    const sample: ReturnType<typeof FigureProjection.prepare> = FigureProjection.prepare(take, camera);
    const cloth: IPaint | undefined =
      take.cloth === undefined ? undefined : paint(take.cloth);
    const textiles: readonly IPaint[] = (take.textiles ?? []).map(paint);
    const time = (k: number): number => Math.min(take.duration, k / take.track.fps);
    let first: number = 0;
    let limit: number = take.track.frames;
    while (first < limit) {
      const mid: number = Math.floor((first + limit) / 2);
      if (time(mid) + 1e-9 >= from) limit = mid;
      else first = mid + 1;
    }
    const count: number = Math.max(1, take.track.frames - first);
    const read = (index: number): FigureProjection.IFrame =>
      sample(first === take.track.frames ? from : time(first + index));
    // Only limb extrema and paths require the whole span. An actorless study
    // already knows its midpoint and needs only the displayed silhouettes.
    const frames: FigureProjection.IFrame[] = take.figures.length === 0
      ? []
      : Array.from({ length: count }, (_, index) => read(index));

    // The key frame is where the limbs reach farthest from the trunk; the
    // ghosts and paths cover the frames around it.
    const key: number = take.figures.length === 0 ? Math.floor(count / 2) : extreme(frames);
    const shapes: readonly PropShapes.IShape[] = options.props ?? [];
    const witnesses: readonly (readonly number[])[] = shapes.map(corners);
    const { chosen, lo, hi }: ISpread = spread(
      count,
      key,
      (index: number): number[] =>
        follow((frames[index] ??= read(index)), witnesses, camera),
    );
    const span: FigureProjection.IFrame[] =
      take.figures.length === 0 ? [] : frames.slice(lo, hi + 1);

    // Fit every drawn point.
    const box: IBox = {
      x0: Infinity,
      y0: Infinity,
      x1: -Infinity,
      y1: -Infinity,
    };
    const drawn: Map<number, IOutline[]> = new Map();
    for (const index of new Set([...chosen, key])) {
      frames[index] ??= read(index);
      for (const figure of frames[index]!.figures)
        for (const point of Object.values(figure)) grow(box, point);
      const geometry: IOutline[] = outlines(frames[index]!, shapes, camera, cloth, textiles);
      drawn.set(index, geometry);
      for (const polygon of geometry)
        for (const point of polygon.points) grow(box, point);
    }
    for (const frame of span)
      for (const figure of frame.figures)
        for (const bone of PATHS)
          if (figure[bone] !== undefined) grow(box, figure[bone]!);
    const margin: number = 0.25;
    const scale: number =
      Math.min(
        WIDTH / (box.x1 - box.x0 + margin * 2),
        HEIGHT / (box.y1 - box.y0 + margin * 2),
      ) * 0.92;
    const cx: number = (box.x0 + box.x1) / 2;
    const cy: number = (box.y0 + box.y1) / 2;
    function px(p: FigureProjection.IPoint): [string, string] {
      return [
        round(WIDTH / 2 + (p.x - cx) * scale),
        round(HEIGHT / 2 - (p.y - cy) * scale),
      ];
    }
    function pxPair(p: FigureProjection.IPoint): string {
      return `${round(WIDTH / 2 + (p.x - cx) * scale)} ${round(HEIGHT / 2 - (p.y - cy) * scale)}`;
    }

    const out: string[] = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">`,
      `<rect width="${WIDTH}" height="${HEIGHT}" fill="${COLOUR.ground}"/>`,
      grid(frames[key]!, camera, pxPair),
    ];

    // Ghosts, faintest first, then the paths, then the key pose on top.
    for (let order: number = 0; order < chosen.length; ++order) {
      const index: number = chosen[order]!;
      const opacity: number = 0.1 + (0.14 * (order + 1)) / chosen.length;
      out.push(
        `<g opacity="${round(opacity, 2)}">${scene(frames[index]!, drawn.get(index)!, px, pxPair, scale)}</g>`,
      );
    }
    out.push(paths(span, pxPair));
    out.push(scene(frames[key]!, drawn.get(key)!, px, pxPair, scale));
    out.push("</svg>");
    return out.join("");
  }

  /**
   * The frame whose hands and feet reach farthest from the trunk on the screen,
   * summed over the figures.
   */
  function extreme(frames: FigureProjection.IFrame[]): number {
    let best: number = 0;
    let most: number = -1;
    for (let k: number = 0; k < frames.length; ++k) {
      const frame: FigureProjection.IFrame = frames[k]!;
      let sum: number = 0;
      for (let f: number = 0; f < frame.figures.length; ++f) {
        const figure: FigureProjection.IFigure = frame.figures[f]!;
        for (let r: number = 0; r < REACH.length; ++r) {
          const pair = REACH[r]!;
          const a: FigureProjection.IPoint | undefined = figure[pair[0]];
          const b: FigureProjection.IPoint | undefined = figure[pair[1]];
          if (a !== undefined && b !== undefined)
            sum += Math.hypot(a.x - b.x, a.y - b.y);
        }
      }
      if (sum > most) {
        most = sum;
        best = k;
      }
    }
    return best;
  }

  /** The colour and the triangles a soft surface of a take is drawn with. */
  function paint(surface: ITake.ICloth): IPaint {
    const colour = surface.material?.baseColor;
    const indices: readonly number[] | null = surface.topology.indices;
    return {
      colour:
        colour === undefined
          ? PLAIN.cloth
          : `#${new Color(colour.r, colour.g, colour.b).getHexString()}`,
      ...(surface.topology.physicalVertices !== undefined && indices !== null
        ? { triangles: indices }
        : {}),
    };
  }

  /**
   * Walk away from the key frame to both sides at once and take a frame when
   * what is followed has moved a `STEP` of its own size since the last frame
   * taken on that side, until `GHOSTS` are taken or the take ends.
   *
   * @param count The frames that may be drawn.
   * @param key The key frame.
   * @param at The followed points of a frame, screen metres in pairs.
   * @returns The frames taken and the span walked.
   */
  function spread(
    count: number,
    key: number,
    at: (index: number) => number[],
  ): ISpread {
    const from: number[] = at(key);
    const step: number = STEP * extent(from);
    const chosen: number[] = [];
    let lo: number = key;
    let hi: number = key;
    if (step > 0) {
      let before: number[] = from;
      let after: number[] = from;
      while (chosen.length < GHOSTS && (lo > 0 || hi < count - 1)) {
        if (lo > 0) {
          const points: number[] = at(--lo);
          if (moved(before, points) >= step) {
            before = points;
            chosen.push(lo);
          }
        }
        if (hi < count - 1 && chosen.length < GHOSTS) {
          const points: number[] = at(++hi);
          if (moved(after, points) >= step) {
            after = points;
            chosen.push(hi);
          }
        }
      }
    }
    chosen.sort((a: number, b: number): number => a - b);
    return { chosen, lo, hi };
  }

  /** The larger side of the box around points given in pairs; 0 for none. */
  function extent(points: readonly number[]): number {
    let x0: number = Infinity;
    let y0: number = Infinity;
    let x1: number = -Infinity;
    let y1: number = -Infinity;
    for (let i: number = 0; i < points.length; i += 2) {
      x0 = Math.min(x0, points[i]!);
      x1 = Math.max(x1, points[i]!);
      y0 = Math.min(y0, points[i + 1]!);
      y1 = Math.max(y1, points[i + 1]!);
    }
    return points.length === 0 ? 0 : Math.max(x1 - x0, y1 - y0);
  }

  /** The longest way of one point between two readings of the same points. */
  function moved(a: readonly number[], b: readonly number[]): number {
    const length: number = Math.min(a.length, b.length);
    let most: number = 0;
    for (let i: number = 0; i < length; i += 2)
      most = Math.max(most, Math.hypot(b[i]! - a[i]!, b[i + 1]! - a[i + 1]!));
    return most;
  }

  /**
   * The points of a frame whose way is followed: every joint of its figures,
   * or, in a take without a figure, the corners of its props and some points
   * of its cloth. A prop in a hand moves with the figure, and a thrown ball
   * would leave a pose at every frame, so props are not followed beside a
   * figure.
   */
  function follow(
    frame: FigureProjection.IFrame,
    props: readonly (readonly number[])[],
    camera: FigureProjection.ICamera,
  ): number[] {
    const out: number[] = [];
    for (const figure of frame.figures)
      for (const point of Object.values(figure)) out.push(point.x, point.y);
    if (frame.figures.length !== 0) return out;
    function add(point: readonly [number, number, number]): void {
      const { x, y }: FigureProjection.IPoint = FigureProjection.project(point, camera);
      out.push(x, y);
    }
    for (let i: number = 0; i < props.length; ++i) {
      const group: SceneTrack.IPlacement[] | undefined = frame.props[i];
      const placed: SceneTrack.IPlacement | undefined = group?.[0];
      if (placed === undefined) continue;
      const points: readonly number[] = props[i]!;
      for (let k: number = 0; k < points.length; k += 4) {
        const own: [number, number, number] = [points[k + 1]!, points[k + 2]!, points[k + 3]!];
        const entry: number = points[k]!;
        const part: SceneTrack.IPlacement | undefined =
          entry === 0 ? undefined : group?.[entry];
        add(
          FigureProjection.place(
            part === undefined ? own : FigureProjection.place(own, part),
            placed,
          ),
        );
      }
    }
    const surfaces: (readonly number[])[] =
      frame.cloth === undefined ? [...frame.textiles] : [frame.cloth, ...frame.textiles];
    for (const positions of surfaces) {
      const count: number = Math.floor(positions.length / 3);
      const stride: number = Math.max(1, Math.ceil(count / FOLLOWED));
      for (let i: number = 0; i < count; i += stride)
        add([positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!]);
    }
    return out;
  }

  /**
   * The outermost points of each part of a prop along the axes of the part, as
   * runs of the part's track entry and the point: 0 for a part that moves with
   * the prop's own frame.
   */
  function corners(shape: PropShapes.IShape): number[] {
    const out: number[] = [];
    for (const { points, entry } of shape.parts)
      for (let axis: number = 0; axis < 3; ++axis) {
        let least: number = axis;
        let most: number = axis;
        for (let i: number = axis; i < points.length; i += 3) {
          if (points[i]! < points[least]!) least = i;
          if (points[i]! > points[most]!) most = i;
        }
        if (points.length < 3) continue;
        for (const found of [least, most]) {
          const start: number = found - axis;
          out.push(entry ?? 0, points[start]!, points[start + 1]!, points[start + 2]!);
        }
      }
    return out;
  }

  /**
   * One drawn piece of a frame, a prop's mesh or a whole figure, with its depth
   * toward the viewer.
   */
  interface IDrawn {
    /** Metres toward the viewer; larger is drawn later. */
    depth: number;

    /** Its SVG text. */
    text: string;
  }

  /** One outlined mesh of a prop on the screen. */
  interface IOutline {
    /** Its colour. */
    colour: string;

    /** Its opacity. */
    opacity: number;

    /** The hull of a prop or the projected vertices of a sewn surface. */
    points: FigureProjection.IPoint[];

    /** Projected triangles preserve openings between the legs. */
    triangles?: readonly number[];

    /** Its mean depth toward the viewer. */
    depth: number;
  }

  /** Every prop mesh of a frame, outlined by the hull of its projected points. */
  function outlines(
    frame: FigureProjection.IFrame,
    shapes: readonly PropShapes.IShape[],
    camera: FigureProjection.ICamera,
    cloth: IPaint | undefined,
    textiles: readonly IPaint[],
  ): IOutline[] {
    const out: IOutline[] = [];
    const rx: number = camera.right[0], ry: number = camera.right[1], rz: number = camera.right[2];
    const ux: number = camera.up[0], uy: number = camera.up[1], uz: number = camera.up[2];
    const txCam: number = camera.toward[0], tyCam: number = camera.toward[1], tzCam: number = camera.toward[2];
    for (let i: number = 0; i < shapes.length; ++i) {
      const shape: PropShapes.IShape = shapes[i]!;
      const group: SceneTrack.IPlacement[] | undefined = frame.props[i];
      const placed: SceneTrack.IPlacement | undefined = group?.[0];
      if (placed === undefined) continue;
      const pqx: number = placed.rotation.x, pqy: number = placed.rotation.y;
      const pqz: number = placed.rotation.z, pqw: number = placed.rotation.w;
      const ppx: number = placed.position.x, ppy: number = placed.position.y, ppz: number = placed.position.z;
      for (const part of shape.parts) {
        if (part.fracture !== undefined &&
            (frame.seconds >= part.fracture.from) !== part.fracture.begins)
          continue;
        const pts: readonly number[] = part.points;
        const count: number = Math.floor(pts.length / 3);
        if (count < 2) continue;
        const projected: FigureProjection.IPoint[] = new Array<FigureProjection.IPoint>(count);
        const local: SceneTrack.IPlacement | undefined =
          part.entry === undefined ? undefined : group?.[part.entry];
        let depthSum: number = 0;
        if (local === undefined) {
          for (let k: number = 0, idx: number = 0; idx < count; k += 3, ++idx) {
            const x: number = pts[k]!, y: number = pts[k + 1]!, z: number = pts[k + 2]!;
            const tx: number = 2 * (pqy * z - pqz * y);
            const ty: number = 2 * (pqz * x - pqx * z);
            const tz: number = 2 * (pqx * y - pqy * x);
            const wx: number = x + pqw * tx + (pqy * tz - pqz * ty) + ppx;
            const wy: number = y + pqw * ty + (pqz * tx - pqx * tz) + ppy;
            const wz: number = z + pqw * tz + (pqx * ty - pqy * tx) + ppz;
            const depth: number = wx * txCam + wy * tyCam + wz * tzCam;
            depthSum += depth;
            projected[idx] = {
              x: wx * rx + wy * ry + wz * rz,
              y: wx * ux + wy * uy + wz * uz,
              depth,
            };
          }
        } else {
          const lqx: number = local.rotation.x, lqy: number = local.rotation.y;
          const lqz: number = local.rotation.z, lqw: number = local.rotation.w;
          const lpx: number = local.position.x, lpy: number = local.position.y, lpz: number = local.position.z;
          for (let k: number = 0, idx: number = 0; idx < count; k += 3, ++idx) {
            const sx: number = pts[k]!, sy: number = pts[k + 1]!, sz: number = pts[k + 2]!;
            const ltx: number = 2 * (lqy * sz - lqz * sy);
            const lty: number = 2 * (lqz * sx - lqx * sz);
            const ltz: number = 2 * (lqx * sy - lqy * sx);
            const x: number = sx + lqw * ltx + (lqy * ltz - lqz * lty) + lpx;
            const y: number = sy + lqw * lty + (lqz * ltx - lqx * ltz) + lpy;
            const z: number = sz + lqw * ltz + (lqx * lty - lqy * ltx) + lpz;
            const tx: number = 2 * (pqy * z - pqz * y);
            const ty: number = 2 * (pqz * x - pqx * z);
            const tz: number = 2 * (pqx * y - pqy * x);
            const wx: number = x + pqw * tx + (pqy * tz - pqz * ty) + ppx;
            const wy: number = y + pqw * ty + (pqz * tx - pqx * tz) + ppy;
            const wz: number = z + pqw * tz + (pqx * ty - pqy * tx) + ppz;
            const depth: number = wx * txCam + wy * tyCam + wz * tzCam;
            depthSum += depth;
            projected[idx] = {
              x: wx * rx + wy * ry + wz * rz,
              y: wx * ux + wy * uy + wz * uz,
              depth,
            };
          }
        }
        out.push({
          colour: part.colour,
          opacity: part.opacity,
          points: hull(projected),
          depth: depthSum / count,
        });
      }
    }
    const surfaces: { positions: readonly number[]; colour: string; opacity: number; triangles?: readonly number[] }[] =
      frame.water.map((positions) => ({ positions, colour: PLAIN.water, opacity: 0.42 }));
    if (frame.cloth !== undefined && cloth !== undefined)
      surfaces.push({ positions: frame.cloth, opacity: 1, ...cloth });
    for (let i: number = 0; i < frame.textiles.length; ++i)
      surfaces.push({ positions: frame.textiles[i]!, opacity: 1, ...textiles[i]! });
    for (const { positions, colour, opacity, triangles } of surfaces) {
      const count: number = Math.ceil(positions.length / 3);
      if (count === 0) continue;
      const projected: FigureProjection.IPoint[] = new Array<FigureProjection.IPoint>(count);
      let depthSum: number = 0;
      for (let i: number = 0, idx: number = 0; i < positions.length; i += 3, ++idx) {
        const wx: number = positions[i]!, wy: number = positions[i + 1]!, wz: number = positions[i + 2]!;
        const depth: number = wx * txCam + wy * tyCam + wz * tzCam;
        depthSum += depth;
        projected[idx] = {
          x: wx * rx + wy * ry + wz * rz,
          y: wx * ux + wy * uy + wz * uz,
          depth,
        };
      }
      out.push({
        colour,
        opacity,
        ...(triangles ? { points: projected, triangles } : { points: hull(projected) }),
        depth: depthSum / count,
      });
    }
    for (const { position, size } of frame.spray) {
      const point: FigureProjection.IPoint = FigureProjection.project(
        [position.x, position.y, position.z], camera,
      );
      const half: number = size / 2;
      out.push({
        colour: PLAIN.water,
        opacity: 0.7,
        points: [
          { ...point, x: point.x - half, y: point.y - half },
          { ...point, x: point.x + half, y: point.y - half },
          { ...point, x: point.x + half, y: point.y + half },
          { ...point, x: point.x - half, y: point.y + half },
        ],
        depth: point.depth,
      });
    }
    return out;
  }

  /** The convex hull of points on the screen, by the monotone chain. */
  function hull(points: FigureProjection.IPoint[]): FigureProjection.IPoint[] {
    const sorted: FigureProjection.IPoint[] = [...points].sort(
      (a: FigureProjection.IPoint, b: FigureProjection.IPoint): number =>
        a.x - b.x || a.y - b.y,
    );
    const lower: FigureProjection.IPoint[] = [];
    for (let i: number = 0; i < sorted.length; ++i) {
      const p: FigureProjection.IPoint = sorted[i]!;
      while (lower.length >= 2) {
        const o: FigureProjection.IPoint = lower[lower.length - 2]!;
        const a: FigureProjection.IPoint = lower[lower.length - 1]!;
        if ((a.x - o.x) * (p.y - o.y) - (a.y - o.y) * (p.x - o.x) <= 0) lower.pop();
        else break;
      }
      lower.push(p);
    }
    const upper: FigureProjection.IPoint[] = [];
    for (let i: number = sorted.length - 1; i >= 0; --i) {
      const p: FigureProjection.IPoint = sorted[i]!;
      while (upper.length >= 2) {
        const o: FigureProjection.IPoint = upper[upper.length - 2]!;
        const a: FigureProjection.IPoint = upper[upper.length - 1]!;
        if ((a.x - o.x) * (p.y - o.y) - (a.y - o.y) * (p.x - o.x) <= 0) upper.pop();
        else break;
      }
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    for (let i: number = 0; i < upper.length; ++i) lower.push(upper[i]!);
    return lower;
  }

  /** Wind all triangles alike so overlapping panels add under SVG's nonzero fill rule. */
  function path(
    { points, triangles }: IOutline,
    pxPair: (p: FigureProjection.IPoint) => string,
  ): string {
    const screen: string[] = new Array<string>(points.length);
    for (let i: number = 0; i < points.length; ++i) screen[i] = pxPair(points[i]!);
    if (!triangles) return `M${screen.join("L")}Z`;
    const faces: string[] = new Array<string>(Math.floor(triangles.length / 3));
    for (let i: number = 0, f: number = 0; i < triangles.length; i += 3, ++f) {
      const a = triangles[i]!, b = triangles[i + 1]!, c = triangles[i + 2]!;
      const p = points[a]!, q = points[b]!, r = points[c]!;
      const positive = (q.x - p.x) * (r.y - p.y) >= (q.y - p.y) * (r.x - p.x);
      faces[f] = `M${screen[a]}L${screen[positive ? b : c]}L${screen[positive ? c : b]}Z`;
    }
    return faces.join("");
  }

  /** A frame's props and figures in painter's order: whatever is farther first. */
  function scene(
    frame: FigureProjection.IFrame,
    outlines: readonly IOutline[],
    px: (p: FigureProjection.IPoint) => [string, string],
    pxPair: (p: FigureProjection.IPoint) => string,
    scale: number,
  ): string {
    const drawn: IDrawn[] = new Array<IDrawn>(outlines.length + frame.figures.length);
    let cursor: number = 0;
    for (let i: number = 0; i < outlines.length; ++i) {
      const outline: IOutline = outlines[i]!;
      drawn[cursor++] = {
        depth: outline.depth,
        text: `<path d="${path(outline, pxPair)}" fill="${outline.colour}" stroke="${outline.colour}" stroke-width="1.5" stroke-linejoin="round"${outline.opacity < 1 ? ` opacity="${round(outline.opacity, 2)}"` : ""}/>`,
      };
    }
    const figureTexts: string[] = figures(frame, px, scale);
    for (let f: number = 0; f < figureTexts.length; ++f)
      drawn[cursor++] = {
        depth: frame.figures[f]?.["hips"]?.depth ?? 0,
        text: figureTexts[f]!,
      };
    drawn.sort((a: IDrawn, b: IDrawn): number => a.depth - b.depth);
    const out: string[] = new Array<string>(drawn.length);
    for (let i: number = 0; i < drawn.length; ++i) out[i] = drawn[i]!.text;
    return out.join("");
  }

  /** Every figure of a frame, each in its colour, farther capsules lighter. */
  function figures(
    frame: FigureProjection.IFrame,
    px: (p: FigureProjection.IPoint) => [string, string],
    scale: number,
  ): string[] {
    const out: string[] = new Array<string>(frame.figures.length);
    for (let index: number = 0; index < frame.figures.length; ++index) {
      const figure: FigureProjection.IFigure = frame.figures[index]!;
      const colour: string = COLOUR.figures[index % COLOUR.figures.length]!;
      const capsules: FigureProjection.ICapsule[] = FigureProjection.capsules(figure);
      const parts: string[] = new Array<string>(capsules.length);
      for (let i: number = 0; i < capsules.length; ++i) {
        const capsule: FigureProjection.ICapsule = capsules[i]!;
        const [ax, ay]: [string, string] = px(capsule.a);
        const [bx, by]: [string, string] = px(capsule.b);
        const shape: string =
          capsule.a === capsule.b
            ? `<circle cx="${ax}" cy="${ay}" r="${round(capsule.radius * scale)}" fill="${colour}" stroke="none"/>`
            : `<path d="M${ax} ${ay}L${bx} ${by}" stroke-width="${round(capsule.radius * 2 * scale)}"/>`;
        parts[i] = capsule.nearness >= 0.5
          ? shape
          : `<g opacity="${round(0.72 + 0.56 * capsule.nearness, 2)}">${shape}</g>`;
      }
      out[index] = `<g stroke="${colour}" stroke-linecap="round" fill="none">${parts.join("")}</g>`;
    }
    return out;
  }

  /** The paths of every figure's hands over a span. */
  function paths(
    span: FigureProjection.IFrame[],
    pxPair: (p: FigureProjection.IPoint) => string,
  ): string {
    const out: string[] = [];
    const count: number = span[0]?.figures.length ?? 0;
    for (let f: number = 0; f < count; f++)
      for (let b: number = 0; b < PATHS.length; ++b) {
        const bone: string = PATHS[b]!;
        const points: string[] = [];
        for (let i: number = 0; i < span.length; ++i) {
          const point: FigureProjection.IPoint | undefined = span[i]!.figures[f]?.[bone];
          if (point !== undefined) points.push(pxPair(point));
        }
        if (points.length > 1) out.push(`<path d="M${points.join("L")}"/>`);
      }
    return `<g stroke="${COLOUR.path}" stroke-width="1.4" fill="none" stroke-linejoin="round" opacity="0.75">${out.join("")}</g>`;
  }

  /** Floor lines a metre apart around the key frame's figures. */
  function grid(
    frame: FigureProjection.IFrame,
    camera: FigureProjection.ICamera,
    pxPair: (p: FigureProjection.IPoint) => string,
  ): string {
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < frame.hips.length; ++i) {
      const hip = frame.hips[i]!;
      if (hip[0] < minX) minX = hip[0];
      if (hip[0] > maxX) maxX = hip[0];
      if (hip[2] < minZ) minZ = hip[2];
      if (hip[2] > maxZ) maxZ = hip[2];
    }
    const x0: number = Math.floor(minX) - 2;
    const x1: number = Math.ceil(maxX) + 2;
    const z0: number = Math.floor(minZ) - 2;
    const z1: number = Math.ceil(maxZ) + 2;
    function at(x: number, z: number): string {
      return pxPair(FigureProjection.project([x, 0, z], camera));
    }
    const lines: string[] = [];
    for (let x: number = x0; x <= x1; x++)
      lines.push(`M${at(x, z0)}L${at(x, z1)}`);
    for (let z: number = z0; z <= z1; z++)
      lines.push(`M${at(x0, z)}L${at(x1, z)}`);
    return `<path d="${lines.join("")}" stroke="${COLOUR.grid}" stroke-width="1" fill="none"/>`;
  }

  /** Widen a box to hold a point. */
  function grow(box: IBox, p: FigureProjection.IPoint): void {
    box.x0 = Math.min(box.x0, p.x);
    box.y0 = Math.min(box.y0, p.y);
    box.x1 = Math.max(box.x1, p.x);
    box.y1 = Math.max(box.y1, p.y);
  }

  /** A number with few decimals, so the text stays short. */
  function round(value: number, digits: number = 1): string {
    return Number(value.toFixed(digits)).toString();
  }
}
