import {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorPose,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftNamedState,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { SOFT_MAX_ANCHORS } from "../soft-body-limits/SOFT_MAX_ANCHORS";
import { SOFT_MAX_STATES } from "../soft-body-limits/SOFT_MAX_STATES";
import { validateSoftIdentity } from "../soft-body-validation/validateSoftIdentity";
import { validateSoftInteger } from "../soft-body-validation/validateSoftInteger";
import { validateSoftVector } from "../soft-body-validation/validateSoftVector";
import { validateSoftBounded } from "./validateSoftBounded";

/**
 * Validate a soft-body domain's anchors and its named states: the anchors'
 * budget, identities, particles (each held by one anchor only), static
 * positions and moving bindings, then the states' budget, identities and the
 * anchors each poses (declared and posed once). Split from
 * `validateSoftBodyDomain`, which calls it at the same place, so its findings
 * keep their order.
 * @param out The collector the domain's validation writes to.
 * @param root The domain's path.
 * @param domain The domain.
 * @param count The lattice's particle count.
 */
export function validateSoftAnchors(
  out: IAutoMovieViolationCollector,
  root: string,
  domain: Pick<IAutoMovieSoftBodyDomain, "anchors" | "states">,
  count: number,
): void {
  validateSoftBounded(
    out,
    `${root}.anchors`,
    "anchors",
    domain.anchors.length,
    SOFT_MAX_ANCHORS,
  );
  const anchorIds: string[] = domain.anchors.map(
    (anchor: IAutoMovieSoftAnchor): string => anchor.id,
  );
  domain.anchors.forEach(
    (anchor: IAutoMovieSoftAnchor, index: number): void => {
      const path: string = `${root}.anchors[${index}]`;
      const earlier: IAutoMovieSoftAnchor[] = domain.anchors.slice(0, index);
      validateSoftIdentity(
        out,
        path,
        "anchor",
        anchor.id,
        anchorIds.slice(0, index),
      );
      validateSoftInteger(
        out,
        `${path}.particle`,
        "anchor particle",
        anchor.particle,
        0,
        count - 1,
      );
      if (
        earlier.some(
          (other: IAutoMovieSoftAnchor): boolean =>
            other.particle === anchor.particle,
        )
      )
        out.push(
          "type",
          `${path}.particle`,
          `particle ${anchor.particle} is already held by another anchor`,
          anchor.particle,
        );
      if (anchor.position !== null)
        validateSoftVector(out, `${path}.position`, anchor.position);
      if (anchor.binding !== undefined) {
        if (anchor.position !== null)
          out.push(
            "type",
            `${path}.position`,
            "a moving anchor must leave its static world position null",
            anchor.position,
          );
        if (anchor.binding.kind !== "site")
          validateSoftVector(out, `${path}.binding.offset`, anchor.binding.offset);
      }
    },
  );

  validateSoftBounded(
    out,
    `${root}.states`,
    "named states",
    domain.states.length,
    SOFT_MAX_STATES,
  );
  const stateIds: string[] = domain.states.map(
    (state: IAutoMovieSoftNamedState): string => state.id,
  );
  domain.states.forEach(
    (state: IAutoMovieSoftNamedState, index: number): void => {
      const path: string = `${root}.states[${index}]`;
      validateSoftIdentity(
        out,
        path,
        "named state",
        state.id,
        stateIds.slice(0, index),
      );
      state.anchors.forEach(
        (pose: IAutoMovieSoftAnchorPose, at: number): void => {
          const posePath: string = `${path}.anchors[${at}]`;
          if (!anchorIds.includes(pose.anchor))
            out.push(
              "type",
              `${posePath}.anchor`,
              `named state cites anchor "${pose.anchor}", which the domain does not declare`,
              pose.anchor,
            );
          else if (
            state.anchors
              .slice(0, at)
              .some(
                (other: IAutoMovieSoftAnchorPose): boolean =>
                  other.anchor === pose.anchor,
              )
          )
            out.push(
              "type",
              `${posePath}.anchor`,
              `named state poses anchor "${pose.anchor}" twice`,
              pose.anchor,
            );
          validateSoftVector(out, `${posePath}.position`, pose.position);
        },
      );
    },
  );
}
