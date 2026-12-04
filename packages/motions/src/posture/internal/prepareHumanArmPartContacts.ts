import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../internal/arm-shape/HumanArmSegment";
import type { IHumanArmPartContact } from "../../internal/arm-trajectory/clearance/IHumanArmPartContact";
import type { IHumanArmPartOwner as IArmPart } from "../../internal/arm-trajectory/clearance/IHumanArmPartOwner";
import { prepareHumanPartContacts } from "./prepareHumanPartContacts";

/** Bind the arm's own-body solid constraints to the body's fixed geometry. */
export function prepareHumanArmPartContacts(
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
  sides: readonly AutoMovieHumanSide[],
): readonly (readonly (readonly IHumanArmPartContact[])[])[] {
  const bind: ReturnType<typeof prepareHumanPartContacts> =
    prepareHumanPartContacts(model);
  const fixed: readonly boolean[] = model.parts.map(
    (part, i): boolean =>
      part.shapes.length !== 0 && sides.every((side) => !model.arms[side][i]),
  );
  return sides.map((side) => {
    const moving: readonly IArmPart[] = model.parts.flatMap((part, index) => {
      if (!model.arms[side][index] || part.shapes.length === 0) return [];
      const owner: HumanArmSegment =
        part.bone === `${side}UpperArm`
          ? "upper"
          : part.bone === `${side}LowerArm`
            ? "lower"
            : "hand";
      return [{ part: index, owner }];
    });
    return fixed.map((obstacle, other): IHumanArmPartContact[] =>
      obstacle
        ? moving.flatMap(({ part, owner }): IHumanArmPartContact[] => {
            if (model.related[other]![part]!) return [];
            const fixedFirst: boolean = other < part;
            const { read, reference } = bind(
              Math.min(other, part),
              Math.max(other, part),
            );
            return reference === Infinity
              ? []
              : [{ part, owner, fixedFirst, read, reference }];
          })
        : [],
    );
  });
}
