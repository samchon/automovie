import {
  AutoMovieGeometrySurfaceLineOperations,
  AutoMovieGeometryFrameRuleOperations,
} from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameRule } from "./IFrameRule";

/**
 * Prepare the rule by which a frame is placed from others, for links and for ends of holds alike.
 *
 * @param rule The rule, absent for the weighted mean.
 * @param weights The weight of each member that is stated.
 */
export function prepareFrameRule(
  rule: AutoMoviePhysicsInfluencePreparing.IFrameMade.Rule | undefined,
  weights: readonly number[],
): IFrameRule {
  const all: readonly number[] = [...weights.keys()];
  if (rule?.type === "carried")
    return {
      members: all,
      axes: "always",
      place: ([carried, from, to]) => AutoMovieGeometryFrameRuleOperations.placeCarried(carried, from, to),
    };
  if (rule?.type === "aligned")
    return {
      members: all,
      axes: "second",
      place: ([place, attitude]) => AutoMovieGeometryFrameRuleOperations.placeAligned(place, attitude),
    };
  if (rule?.type === "aimed")
    return {
      members: all,
      axes: "first",
      place: ([from, toward]) =>
        AutoMovieGeometryFrameRuleOperations.placeAimed(from, toward, rule.axis, rule.upright),
    };
  if (rule?.type === "projected") {
    const surfaces: readonly (readonly [member: number, surface: Omit<AutoMovieGeometryFrameRuleOperations.IFrameSurface, "link">])[] = rule.onto.flatMap(
      (own, index) => {
        const solid: AutoMovieGeometrySurfaceLineOperations.ISurfaceLineBody | null =
          AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(own).value;
        return solid
          ? [[1 + index, { solid, inWorld: own.kind === "terrain" }] as const]
          : [];
      },
    );
    return {
      members: [0, ...surfaces.map(([member]) => member)],
      axes: "first",
      place: ([from, ...links]) =>
        AutoMovieGeometryFrameRuleOperations.placeProjected(
          from,
          surfaces.map(([, own], index) => ({ ...own, link: links[index] })),
          rule.along,
          rule.sunk,
        ),
    };
  }
  const members: readonly number[] = all.filter((one) => weights[one] > 0);
  const counted: readonly number[] = members.map((one) => weights[one]);
  return rule
    ? {
        members,
        axes: "none",
        place: (places) => AutoMovieGeometryFrameRuleOperations.placeMass(places, counted),
      }
    : {
        members,
        axes: "all",
        place: (places) => AutoMovieGeometryFrameRuleOperations.placeBetween(places, counted),
      };
}
