import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTouchSite,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { drawHumanVariationDisc } from "../../compose/internal/humanVariationDrawUniforms";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Lay a vector into the surface whose normal is given.
 */
function lay(v: IAutoMovieVector3, n: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    v,
    AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(v, n)),
  );
}

/*
 * The surface's world-up and its right, laid into the surface of the normal.
 */
function layAxes(n: IAutoMovieVector3): {
  up: IAutoMovieVector3;
  out: IAutoMovieVector3;
} {
  const raised: IAutoMovieVector3 = lay({ x: 0, y: 1, z: 0 }, n);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.length(raised) > 1e-6
      ? raised
      : lay({ x: 0, y: 0, z: 1 }, n),
  );
  return { up, out: AutoMovieEngineVector3.cross(up, n) };
}

/*
 * Where on a region a touch lands: a region is a patch of skin, not one point,
 * so a touch names a place on it. The place is stated by the author, drawn by
 * the seed, or chosen by a rule; on a prop's contact that has a length, it is a
 * share along that length (`along`, `prepareSpan`).
 *
 * A place is an offset in the region's own surface: `up` along the surface
 * toward the head (the world's up laid into the surface) and `out` to the right
 * of someone facing the surface. On a level surface, where the world's up has
 * no direction in it, `up` is the world's forward.
 */
export namespace touchSite {
  /*
   * Fix a site for one plan.
   * Parameter context: The action's context, whose `site` series a drawn place
   * is read from.
   * Parameter site: The site.
   * Returns: A function that moves a region's frame to the site, given the
   * touching arm's shoulder in the world; the normal is kept.
   * When a radius is negative.
   */
  export function prepareFix(
    context: Pick<IAutoMovieMotionHumanActionContext, "series">,
    site: IAutoMovieMotionHumanTouchSiteSite,
  ): (
    frame: IAutoMovieMotionHumanTouchSite.IFrame,
    shoulder: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanTouchSite.IFrame {
    const place = (
      frame: IAutoMovieMotionHumanTouchSite.IFrame,
      offset: IAutoMovieVector3,
    ): IAutoMovieMotionHumanTouchSite.IFrame => ({
      point: AutoMovieEngineVector3.add(frame.point, offset),
      normal: frame.normal,
    });
    if (site.type === "along")
      return (frame: IAutoMovieMotionHumanTouchSite.IFrame) =>
        place(frame, { x: 0, y: 0, z: 0 });
    if (site.type === "reach") {
      AutoMovieMotionHumanRefusal.Bound.least(
        "site.within",
        site.within,
        0,
        "m",
      );
      return (
        frame: IAutoMovieMotionHumanTouchSite.IFrame,
        shoulder: IAutoMovieVector3,
      ): IAutoMovieMotionHumanTouchSite.IFrame => {
        const toward: IAutoMovieVector3 = lay(
          AutoMovieEngineVector3.subtract(shoulder, frame.point),
          frame.normal,
        );
        const length: number = AutoMovieEngineVector3.length(toward);
        return place(
          frame,
          AutoMovieEngineVector3.scale(
            toward,
            length > site.within ? site.within / length : 1,
          ),
        );
      };
    }
    if (site.type === "draw") {
      AutoMovieMotionHumanRefusal.Bound.least("site.draw", site.draw, 0, "m");
      const polar: readonly [number, number] = drawHumanVariationDisc(
        context.series("site"),
        site.draw,
      );
      return (frame: IAutoMovieMotionHumanTouchSite.IFrame) => {
        const { up, out } = layAxes(frame.normal);
        return place(
          frame,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(up, polar[0]),
            AutoMovieEngineVector3.scale(out, polar[1]),
          ),
        );
      };
    }
    return (frame: IAutoMovieMotionHumanTouchSite.IFrame) => {
      const { up, out } = layAxes(frame.normal);
      return place(
        frame,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(up, site.up ?? 0),
          AutoMovieEngineVector3.scale(out, site.out ?? 0),
        ),
      );
    };
  }

  /*
   * The tagged mode of a site. Untagged sites predate the tag and declare no
   * exclusions, so the field each mode alone has tells them apart; an offset
   * has none of those fields.
   */
  export function admit(
    input: IAutoMovieMotionHumanTouchSite.ISite,
  ): IAutoMovieMotionHumanTouchSiteSite {
    if (input.type !== undefined) return input;
    if ("draw" in input) return { type: "draw", draw: input.draw };
    if ("within" in input) return { type: "reach", within: input.within };
    if ("along" in input) return { type: "along", along: input.along };
    return {
      type: "offset",
      ...(input.up === undefined ? {} : { up: input.up }),
      ...(input.out === undefined ? {} : { out: input.out }),
    };
  }
  /*
   * The displacement of a site along a prop's contact, at a time.
   * Parameter context: The action's context, which reads the prop.
   * Parameter subject: The prop's subject id.
   * Parameter id: The contact's id, one of the prop's affordances.
   * Parameter share: How far along the contact from its middle, a share of its
   * length in [-0.5, 0.5].
   * Returns: For a time, the displacement from the contact's middle,
   * world metres.
   * When the share lies outside [-0.5, 0.5], or the prop
   * declares no such contact or no length for it.
   */
  export function prepareSpan(
    context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
    subject: string,
    id: string,
    share: number,
  ): (t: number) => IAutoMovieVector3 {
    const { read, found, distance }: ISpan = span(context, subject, id, share);
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      found.frame.rotation,
      { x: distance, y: 0, z: 0 },
    );
    return (t: number): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(read.frame(t).rotation, local);
  }

  /** Resolve an authored share into metres along the contact frame's +X. */
  export function along(
    context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
    target: IAutoMovieMotionTarget,
    share: number,
  ): number {
    const placed = propTarget(target);
    return span(context, placed.subject, placed.point, share).distance;
  }

  /* An along site requires a prop contact, before the share is read. */
  export function propTarget(
    target: IAutoMovieMotionTarget,
  ): Extract<IAutoMovieMotionTarget, { kind: "prop" }> {
    if (target.kind === "prop") return target;
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "site",
      value: target.kind,
      feasible: { kind: "alternatives", values: ["prop"] },
      reason: "a site along a contact is stated on a prop's contact",
      fix: "aim the touch at a prop's contact, or state the site as an offset",
    });
  }

  function span(
    context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
    subject: string,
    id: string,
    share: number,
  ): ISpan {
    AutoMovieMotionHumanRefusal.Bound.within("site.along", share, -0.5, 0.5);
    const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const found: IAutoMovieAffordance | undefined = (
      read.prop.affordances ?? []
    ).find((affordance: IAutoMovieAffordance): boolean => affordance.id === id);
    if (found === undefined || found.length === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "site",
        value: `${subject}.${id}`,
        feasible: {
          kind: "alternatives",
          values: (read.prop.affordances ?? [])
            .filter(
              (affordance: IAutoMovieAffordance): boolean =>
                affordance.length !== undefined,
            )
            .map((affordance: IAutoMovieAffordance): string => affordance.id),
        },
        reason: `${subject} declares no contact named ${id} with a length to lie along`,
        fix: "name a contact of the prop that has a length, or state the site as an offset",
      });
    return { read, found, distance: share * found.length };
  }

  interface ISpan {
    read: IAutoMovieMotionHumanPropReader;
    found: IAutoMovieAffordance;
    distance: number;
  }
}
