import { SceneTrack } from "@automovie/gallery/page";
import type { IScene, ITake } from "@automovie/gallery";
import type { IAutoMovieFluidSprayParticle } from "@automovie/interface";
import type { AutoMovieRenderFrameGrid } from "@automovie/render";

/**
 * A take's figures seen orthographically from a named view, as flat capsules:
 * the trunk, the limbs, the hands, the feet and the head of the polygon man,
 * each from one joint's placement to another's. The still a card shows and
 * the drawing the landing page animates both come from here, so they draw
 * the same body from the same take.
 */
export namespace FigureProjection {
  /** The screen axes of a view: right, up, and toward the viewer. */
  export interface ICamera {
    /** Screen right, a world unit vector. */
    right: [number, number, number];

    /** Screen up, a world unit vector. */
    up: [number, number, number];

    /** Toward the viewer, a world unit vector; larger depth is nearer. */
    toward: [number, number, number];
  }

  /** A projected joint: screen metres and depth toward the viewer. */
  export interface IPoint {
    /** Metres right of the world origin on the screen. */
    x: number;

    /** Metres up on the screen. */
    y: number;

    /** Metres toward the viewer. */
    depth: number;
  }

  /** One figure at one instant: each drawn joint by bone name, projected, plus `crown` for the head. */
  export type IFigure = Record<string, IPoint>;

  /** Every figure at one instant, with each figure's hip in the world for the floor, and every prop's frame. */
  export interface IFrame {
    /** The sample's film second, used by timed prop appearances. */
    seconds: number;

    /** The figures, in the take's order. */
    figures: IFigure[];

    /** Each figure's hip, world metres. */
    hips: [number, number, number][];

    /** Each prop's world frame followed by its model-local part frames. */
    props: SceneTrack.IPlacement[][];

    /** World-space triples of each drawn water surface at this second. */
    water: readonly number[][];

    /** Each live fountain particle at this second. */
    spray: readonly IAutoMovieFluidSprayParticle[];

    /** World-space triples of the projected cloth, when one was baked. */
    cloth?: readonly number[];

    /** World-space triples of each soft prop, in the take's order; empty for one without a sample here. */
    textiles: readonly (readonly number[])[];
  }

  /** One capsule ready to draw. */
  export interface ICapsule {
    /** Where it starts on the screen. */
    a: IPoint;

    /** Where it ends; equal to `a` for the head. */
    b: IPoint;

    /** Half its thickness, metres. */
    radius: number;

    /** 0 for the farthest capsule of the figure, 1 for the nearest. */
    nearness: number;
  }

  /** One drawn capsule of a body: from one bone's joint to another's. */
  interface ISegment {
    /** Bone the capsule starts at. */
    from: string;

    /** Bone it ends at. */
    to: string;

    /** Half its thickness, metres. */
    radius: number;
  }

  /** The capsules of the polygon man that are drawn. */
  const SEGMENTS: readonly ISegment[] = [
    { from: "hips", to: "spine", radius: 0.12 },
    { from: "spine", to: "chest", radius: 0.11 },
    { from: "chest", to: "neck", radius: 0.12 },
    { from: "neck", to: "atlas", radius: 0.05 },
    ...(["left", "right"] as const).flatMap(
      (side: "left" | "right"): ISegment[] => [
        { from: "hips", to: `${side}UpperLeg`, radius: 0.085 },
        { from: `${side}UpperLeg`, to: `${side}LowerLeg`, radius: 0.075 },
        { from: `${side}LowerLeg`, to: `${side}Foot`, radius: 0.055 },
        { from: `${side}Foot`, to: `${side}Midfoot`, radius: 0.034 },
        { from: `${side}Midfoot`, to: `${side}HalluxProximal`, radius: 0.028 },
        { from: "chest", to: `${side}UpperArm`, radius: 0.05 },
        { from: `${side}UpperArm`, to: `${side}LowerArm`, radius: 0.046 },
        { from: `${side}LowerArm`, to: `${side}Hand`, radius: 0.038 },
        { from: `${side}Hand`, to: `${side}MiddleProximal`, radius: 0.034 },
      ],
    ),
  ];

  /** Radius of the head, metres. */
  const HEAD: number = 0.1;

  /** The direction each named view looks from, as the 3D player's views do. */
  const VIEWS: Readonly<
    Record<IScene.ICamera["view"], [number, number, number]>
  > = {
    "three-quarter": [0.62, 0.42, 0.66],
    front: [0, 0.28, 1],
    side: [1, 0.28, 0],
    top: [0, 1, 0.02],
  };

  /**
   * The camera of a named view.
   *
   * @param view The view.
   * @returns Its screen axes.
   */
  export function camera(view: IScene.ICamera["view"]): ICamera {
    const toward: [number, number, number] = normalize(VIEWS[view]);

    // A view from straight above keeps world -Z as its up.
    const worldUp: [number, number, number] =
      Math.abs(toward[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0];
    const right: [number, number, number] = normalize(cross(worldUp, toward));
    const up: [number, number, number] = cross(toward, right);
    return { right, up, toward };
  }

  /**
   * Bind the skeleton and camera once for all stills and playback seeks.
   *
   * @param take The take.
   * @param view The camera.
   * @param grid The film clock that names the frame of a soft surface at a
   *   second. Without it, water, cloth and textiles are left out, so a drawing
   *   of figures alone does not load the packages behind the clock.
   */
  export function prepare(
    take: ITake,
    view: ICamera,
    grid?: typeof AutoMovieRenderFrameGrid,
  ): (seconds: number) => IFrame {
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(take.track);
    return (seconds: number): IFrame =>
      projectFrame(
        take,
        view,
        seconds,
        reader.sample(seconds),
        grid?.nearest(seconds, take.duration, take.track.fps, take.track.frames - 1),
      );
  }

  function projectFrame(
    take: ITake,
    view: ICamera,
    seconds: number,
    groups: SceneTrack.IPlacement[][],
    frame: number | undefined,
  ): IFrame {
    const m: number[] = take.reflection;
    const m0: number = m[0]!;
    const m1: number = m[1]!;
    const m2: number = m[2]!;
    const m4: number = m[4]!;
    const m5: number = m[5]!;
    const m6: number = m[6]!;
    const m8: number = m[8]!;
    const m9: number = m[9]!;
    const m10: number = m[10]!;
    const m12: number = m[12]!;
    const m13: number = m[13]!;
    const m14: number = m[14]!;
    const [rx, ry, rz] = view.right;
    const [ux, uy, uz] = view.up;
    const [tx, ty, tz] = view.toward;
    const hips: [number, number, number][] = [];
    const figureCount: number = take.figures.length;
    const figures: IFigure[] = new Array<IFigure>(figureCount);
    for (let f: number = 0; f < figureCount; ++f) {
      const out: IFigure = {};
      const group: SceneTrack.IPlacement[] = groups[f]!;
      for (let i: number = 0; i < group.length; ++i) {
        const placed: SceneTrack.IPlacement = group[i]!;
        const { x, y, z } = placed.position;

        // Human's own frame to the world, by the column-major reflection.
        const px: number = m0 * x + m4 * y + m8 * z + m12;
        const py: number = m1 * x + m5 * y + m9 * z + m13;
        const pz: number = m2 * x + m6 * y + m10 * z + m14;
        if (placed.bone === "hips") hips.push([px, py, pz]);
        out[placed.bone] = {
          x: px * rx + py * ry + pz * rz,
          y: px * ux + py * uy + pz * uz,
          depth: px * tx + py * ty + pz * tz,
        };
      }

      // The head's centre, a head's radius past the atlas along the neck.
      const atlas: IPoint | undefined = out["atlas"];
      const neck: IPoint | undefined = out["neck"];
      if (atlas !== undefined && neck !== undefined) {
        const dx: number = atlas.x - neck.x;
        const dy: number = atlas.y - neck.y;
        const length: number = Math.hypot(dx, dy) || 1;
        const reach: number = HEAD * Math.min(1, length / 0.08);
        out["crown"] = {
          x: atlas.x + (dx / length) * reach,
          y: atlas.y + (dy / length) * reach,
          depth: atlas.depth,
        };
      }
      figures[f] = out;
    }
    const props: SceneTrack.IPlacement[][] = groups.slice(figureCount);
    if (frame === undefined)
      return { seconds, figures, hips, props, water: [], spray: [], textiles: [] };
    const surfaces: ITake.IWater[] = take.water ?? [];
    const water: number[][] = new Array<number[]>(surfaces.length);
    const spray: IAutoMovieFluidSprayParticle[] = [];
    for (let i: number = 0; i < surfaces.length; ++i) {
      const entry: ITake.IWater = surfaces[i]!;
      water[i] = entry.surfaces[entry.surfaces.length === 1 ? 0 : frame]!.mesh.positions;
      const particles = entry.spray?.[frame]?.particles;
      if (particles !== undefined)
        for (let j: number = 0; j < particles.length; ++j) spray.push(particles[j]!);
    }
    const textiles: (readonly number[])[] = [];
    if (take.textiles !== undefined)
      for (let i: number = 0; i < take.textiles.length; ++i) {
        textiles.push(take.textiles[i]!.frames[frame]?.mesh.positions ?? []);
      }
    return {
      seconds, figures, hips, props, water, spray,
      cloth: take.cloth?.frames[frame]?.mesh.positions,
      textiles,
    };
  }

  /**
   * A point of a prop's own frame in the world, by the prop's placement.
   *
   * @param point The point, prop metres.
   * @param frame The prop's world placement.
   * @returns World metres.
   */
  export function place(
    point: readonly [number, number, number],
    frame: SceneTrack.IPlacement,
  ): [number, number, number] {
    const [x, y, z]: readonly [number, number, number] = point;
    const { x: qx, y: qy, z: qz, w: qw } = frame.rotation;

    // Rotate by the unit quaternion, then translate.
    const tx: number = 2 * (qy * z - qz * y);
    const ty: number = 2 * (qz * x - qx * z);
    const tz: number = 2 * (qx * y - qy * x);
    return [
      x + qw * tx + (qy * tz - qz * ty) + frame.position.x,
      y + qw * ty + (qz * tx - qx * tz) + frame.position.y,
      z + qw * tz + (qx * ty - qy * tx) + frame.position.z,
    ];
  }

  /**
   * One figure's capsules in painter's order, farthest first.
   *
   * @param figure The figure.
   * @returns Its capsules.
   */
  export function capsules(figure: IFigure): ICapsule[] {
    const entries: { a: IPoint; b: IPoint; radius: number; depth: number }[] = [];
    for (let i: number = 0; i < SEGMENTS.length; ++i) {
      const segment: ISegment = SEGMENTS[i]!;
      const a: IPoint | undefined = figure[segment.from];
      const b: IPoint | undefined = figure[segment.to];
      if (a === undefined || b === undefined) continue;
      entries.push({
        a,
        b,
        radius: segment.radius,
        depth: (a.depth + b.depth) / 2,
      });
    }
    const crown: IPoint | undefined = figure["crown"];
    if (crown !== undefined)
      entries.push({
        a: crown,
        b: crown,
        radius: HEAD,
        depth: crown.depth,
      });
    entries.sort((l, r): number => l.depth - r.depth);
    const count: number = entries.length;
    const near: number = count > 0 ? entries[count - 1]!.depth : 0;
    const far: number = count > 0 ? entries[0]!.depth : 0;
    const out: ICapsule[] = new Array<ICapsule>(count);
    for (let i: number = 0; i < count; ++i) {
      const entry = entries[i]!;
      out[i] = {
        a: entry.a,
        b: entry.b,
        radius: entry.radius,
        nearness: near === far ? 1 : (entry.depth - far) / (near - far),
      };
    }
    return out;
  }

  /**
   * A world point on the screen of a camera.
   *
   * @param p World metres.
   * @param view The camera.
   * @returns The projected point.
   */
  export function project(
    p: readonly [number, number, number],
    view: ICamera,
  ): IPoint {
    return {
      x: dot(p, view.right),
      y: dot(p, view.up),
      depth: dot(p, view.toward),
    };
  }

  /** The dot product of two 3-vectors. */
  function dot(a: readonly number[], b: readonly number[]): number {
    return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  }

  /** The cross product of two 3-vectors. */
  function cross(
    a: [number, number, number],
    b: [number, number, number],
  ): [number, number, number] {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  /** A 3-vector scaled to unit length; a zero vector stays zero. */
  function normalize(v: [number, number, number]): [number, number, number] {
    const length: number = Math.hypot(...v) || 1;
    return [v[0] / length, v[1] / length, v[2] / length];
  }
}
