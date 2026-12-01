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
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariationDraw } from "../../compose/internal/AutoMovieMotionHumanVariationDraw";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Fix a site for one plan.
 * Parameter context: The action's context, whose `site` series a drawn place is
 * read from.
 * Parameter site: The site.
 * Returns: A function that moves a region's frame to the site, given the
 * touching arm's shoulder in the world; the normal is kept.
 * When a radius is negative.
 */
function fixSite(
  context: Pick<IAutoMovieMotionHumanActionContext, "series">,
  site: IAutoMovieMotionHumanTouchSiteSite,
): (
  frame: IAutoMovieMotionHumanTouchSite.IFrame,
  shoulder: IAutoMovieVector3,
) => IAutoMovieMotionHumanTouchSite.IFrame {
  let polar: readonly [number, number] | undefined;
  if (site.type === "draw") {
    AutoMovieMotionHumanRefusal.Bound.least("site.draw", site.draw, 0, "m");
    const drawn: readonly number[] = AutoMovieMotionHumanVariationDraw.uniforms(
      context.series("site"),
      2,
    );
    const radius: number = site.draw * Math.sqrt(drawn[0]!);
    const angle: number = 2 * Math.PI * drawn[1]!;
    polar = [radius * Math.cos(angle), radius * Math.sin(angle)];
  } else if (site.type === "reach")
    AutoMovieMotionHumanRefusal.Bound.least("site.within", site.within, 0, "m");
  return (
    frame: IAutoMovieMotionHumanTouchSite.IFrame,
    shoulder: IAutoMovieVector3,
  ): IAutoMovieMotionHumanTouchSite.IFrame => {
    const n: IAutoMovieVector3 = frame.normal;
    function lay(v: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(v, n)),
      );
    }
    let offset: IAutoMovieVector3;
    if (site.type === "along") offset = { x: 0, y: 0, z: 0 };
    else if (site.type === "reach") {
      const toward: IAutoMovieVector3 = lay(
        AutoMovieEngineVector3.subtract(shoulder, frame.point),
      );
      const length: number = AutoMovieEngineVector3.length(toward);
      offset = AutoMovieEngineVector3.scale(
        toward,
        length > site.within ? site.within / length : 1,
      );
    } else {
      const raised: IAutoMovieVector3 = lay({ x: 0, y: 1, z: 0 });
      const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.length(raised) > 1e-6
          ? raised
          : lay({ x: 0, y: 0, z: 1 }),
      );
      const out: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, n);
      offset =
        site.type === "draw"
          ? AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(up, polar![0]),
              AutoMovieEngineVector3.scale(out, polar![1]),
            )
          : AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(up, site.up ?? 0),
              AutoMovieEngineVector3.scale(out, site.out ?? 0),
            );
    }
    return {
      point: AutoMovieEngineVector3.add(frame.point, offset),
      normal: n,
    };
  };
}

/*
 * Where on a region a touch lands: a region is a patch of skin, not one point,
 * so a touch names a place on it. The place is stated by the author, drawn by
 * the seed, or chosen by a rule; on a prop's contact that has a length, it is a
 * share along that length (`along`, `span`).
 *
 * A place is an offset in the region's own surface: `up` along the surface
 * toward the head (the world's up laid into the surface) and `out` to the right
 * of someone facing the surface. On a level surface, where the world's up has
 * no direction in it, `up` is the world's forward.
 */
export namespace touchSite {
  /* Fix a site for one plan (`fixSite`). */
  export const fix: typeof fixSite = fixSite;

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
   * The displacement of a site along a prop's contact, at a film second.
   * Parameter context: The action's context, which reads the prop.
   * Parameter subject: The prop's subject id.
   * Parameter id: The contact's id, one of the prop's affordances.
   * Parameter share: How far along the contact from its middle, a share of its
   * length in [-0.5, 0.5].
   * Returns: For a film second, the displacement from the contact's middle,
   * world metres.
   * When the share lies outside [-0.5, 0.5], or the prop
   * declares no such contact or no length for it.
   */
  export function span(
    context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
    subject: string,
    id: string,
    share: number,
  ): (seconds: number) => IAutoMovieVector3 {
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
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      found.frame.rotation,
      { x: share * found.length, y: 0, z: 0 },
    );
    return (seconds: number): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        read.frame(seconds).rotation,
        local,
      );
  }
}
