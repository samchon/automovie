import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

/** Declare surface and root-relative targets without sampling a performer. */
export namespace AutoMovieMotionHumanFrame {
  /** A directed target keeps its surface normal unless entry axes are requested. */
  export function of(props: {
    target: IAutoMovieMotionTarget;
    facing?: "entry";
  }): IAutoMovieMotionFrameTarget {
    const { target, facing } = props;
    if (target.kind === "self") return { type: "site", site: target.region };
    if (target.kind === "prop")
      return { type: "site", entity: target.subject, site: target.point };
    if (target.kind === "person" && target.tangent === undefined)
      return { type: "site", entity: target.subject, site: target.region };
    if (
      target.kind === "point" &&
      target.normal === undefined &&
      facing !== "entry"
    ) {
      const { at, frame } = target;
      if (frame === "stature")
        return {
          type: "proportional", of: { type: "root" },
          x: { shares: { stature: at.x } },
          y: { shares: { stature: at.y } },
          z: { shares: { stature: at.z } },
        };
      const transform = { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      return frame === "world"
        ? { type: "world", transform }
        : { type: "offset", of: { type: "root" }, transform };
    }
    const patch = surfacePatch({
      of: target,
      placement: { type: "offset", up: 0, out: 0 },
    });
    return target.kind === "point" && facing === "entry"
      ? { type: "between", a: patch, b: patch, axes: "root" }
      : patch;
  }

  /** Keep actor-relative coordinates symbolic until the pose is known. */
  export function relativePoint(
    performer: string,
    target: IAutoMovieMotionTarget,
  ): IAutoMovieMotionFrameTarget {
    if (
      target.kind === "person" &&
      target.subject === performer &&
      target.tangent === undefined
    )
      return { type: "site", site: target.region };
    if (
      target.kind === "none" &&
      target.line === undefined &&
      target.range === undefined
    )
      return { type: "place", name: "ahead" };
    return of({ target });
  }

  /** Place the contact within the tangent plane of the declared surface. */
  export function surfacePatch(
    props: Omit<Extract<IAutoMovieMotionFrameTarget, { type: "surfacePatch" }>, "type">,
  ): IAutoMovieMotionFrameTargetSurfacePatch<
    IAutoMovieMotionFrameTarget,
    IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
  > {
    return { type: "surfacePatch", ...props };
  }
}
