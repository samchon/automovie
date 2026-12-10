import { AutoMovieEngineViolationCollector } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieConstraintViolation,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a forest of initial rigid prop mounts before reading their frames.
 *
 * Every declared carrier must exist and the mount relation must have no cycle.
 * A known mount with an incompatible authority, socket or offset can fall
 * back to the prop's independent placement when a recorder is provided.
 */
export function validateInitialPropMounts(
  props: readonly IAutoMovieMotionHumanProp[],
  record?: (error: AutoMovieMotionHumanRefusal) => void,
): readonly IAutoMovieMotionHumanProp[] {
  if (!props.some(({ mounted }): boolean => mounted !== undefined)) return props;
  const index: Map<string, number> = new Map(
    props.map(({ subject }, i): [string, number] => [subject, i]),
  );
  const parents: readonly number[] = props.map(({ subject, mounted }): number => {
    if (mounted === undefined) return -1;
    const parent: number | undefined = index.get(mounted.prop);
    if (parent !== undefined) return parent;
    throw new AutoMovieMotionHumanRefusal({
      structural: true,
      kind: "participant",
      axis: `props.${subject}.mounted.prop`,
      value: mounted.prop,
      reason: `no prop is named ${mounted.prop}`,
      fix: "name a prop declared in this performance",
    });
  });
  // One marks the current traversal, and two marks a chain already admitted.
  const traced: Uint8Array = new Uint8Array(props.length);
  for (let first: number = 0; first < props.length; ++first) {
    const path: number[] = [];
    let place: number = first;
    while (place >= 0 && traced[place] !== 2) {
      const prop: IAutoMovieMotionHumanProp = props[place]!;
      if (traced[place] === 1)
        throw new AutoMovieMotionHumanRefusal({
          structural: true,
          kind: "parameter",
          axis: `props.${prop.subject}.mounted`,
          value: [...path, place].map(
            (i: number): string => props[i]!.subject,
          ),
          reason: `initial mounts return to ${prop.subject}`,
          fix: "break the chain at a prop with an independent placement",
        });
      traced[place] = 1;
      path.push(place);
      place = parents[place]!;
    }
    for (const slot of path) traced[slot] = 2;
  }

  return props.map((prop, i): IAutoMovieMotionHumanProp => {
    const mount: IAutoMovieMotionHumanProp.IMounted | undefined = prop.mounted;
    if (mount === undefined) return prop;
    try {
      admit(prop, mount, props[parents[i]!]!);
      return prop;
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) || record === undefined)
        throw error;
      record(error);
      const { mounted: omitted, ...placed } = prop;
      return placed;
    }
  });

  function admit(
    prop: IAutoMovieMotionHumanProp,
    mount: IAutoMovieMotionHumanProp.IMounted,
    parent: IAutoMovieMotionHumanProp,
  ): void {
    const axis: string = `props.${prop.subject}.mounted`;
    if (
      prop.worn !== undefined ||
      prop.motion !== undefined ||
      prop.fixed === true ||
      prop.soft !== undefined
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: mount,
        reason: `${prop.subject} must be rigid and have one initial placement authority`,
        fix: "use either the socket mount or the conflicting prop declaration",
      });

    if (
      !parent.affordances?.some(
        (point: IAutoMovieAffordance): boolean => point.id === mount.point,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `${axis}.point`,
        value: mount.point,
        reason: `${parent.subject} does not declare an affordance named ${mount.point}`,
        fix: "name a declared affordance on the supporting prop",
      });

    const frame: IAutoMovieRigidTransform = mount.offset;
    const admission: AutoMovieEngineViolationCollector =
      new AutoMovieEngineViolationCollector();
    admission.unitQuaternion(
      `${axis}.offset.rotation`,
      frame.rotation,
      "rotation",
    );
    if (admission.items.length !== 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${axis}.offset`,
        value: frame,
        reason: admission.items
          .map((item: IAutoMovieConstraintViolation): string => item.expected)
          .join(", "),
        fix: "give an offset position and a unit rotation",
      });
  }
}
