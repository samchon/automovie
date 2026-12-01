import { AutoMovieEngineViolationCollector } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieConstraintViolation,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Admit initial rigid prop mounts before the performance needs any prop frames.
 * Parameter props: The performance's props.
 * An authority conflict, missing carrier or socket,
 * invalid offset or mount cycle.
 */
export function validateInitialPropMounts(
  props: readonly IAutoMovieMotionHumanProp[],
): void {
  // The prop each one is mounted on, by its place in the list.
  const parents: readonly number[] = props.map(
    ({ mounted }: IAutoMovieMotionHumanProp): number =>
      mounted === undefined
        ? -1
        : props.findIndex(
            ({ subject }: IAutoMovieMotionHumanProp): boolean =>
              subject === mounted.prop,
          ),
  );
  const verified: boolean[] = props.map((): boolean => false);
  for (let first: number = 0; first < props.length; ++first) {
    const path: string[] = [];
    const visited: boolean[] = props.map((): boolean => false);
    let place: number = first;
    while (!verified[place]!) {
      const prop: IAutoMovieMotionHumanProp = props[place]!;
      const mount: IAutoMovieMotionHumanProp.IMounted | undefined =
        prop.mounted;
      if (mount === undefined) break;
      const axis: string = `props.${prop.subject}.mounted`;
      if (visited[place]!)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value: [...path, prop.subject],
          reason: `initial mounts return to ${prop.subject}`,
          fix: "break the chain at a prop with an independent placement",
        });
      path.push(prop.subject);
      visited[place] = true;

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

      const parent: IAutoMovieMotionHumanProp | undefined =
        props[parents[place]!];
      if (parent === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: `${axis}.prop`,
          value: mount.prop,
          reason: `no prop is named ${mount.prop}`,
          fix: "name a prop declared in this performance",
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
      place = parents[place]!;
    }
    visited.forEach((seen: boolean, i: number): void => {
      if (seen) verified[i] = true;
    });
  }
}
