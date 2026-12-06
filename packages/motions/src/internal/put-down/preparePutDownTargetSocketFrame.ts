import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePutDownTargetRequireRigid } from "./preparePutDownTargetRequireRigid";

/**
 * The raw rigid socket frame at the prop's displayed articulation state.
 */
export function preparePutDownTargetSocketFrame(
  reader: IAutoMovieMotionHumanPropReader,
  id: string,
): (t: number) => IAutoMovieRigidTransform {
  const { prop } = reader;
  const subject: string = prop.subject;
  const rigid: (frame: IAutoMovieRigidTransform, t: number) => void =
    preparePutDownTargetRequireRigid(`${subject}.${id}`);
  // The contact's place in the prop's own list, which each posed list keeps
  // (`IAutoMovieMotionHumanProp.IPosed.affordances`).
  const place: number = (prop.affordances ?? []).findIndex(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  function framed(
    found: IAutoMovieAffordance | undefined,
    contacts: readonly IAutoMovieAffordance[],
    t: number,
  ): IAutoMovieRigidTransform {
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "onto",
        value: `${subject}.${id}`,
        feasible: {
          kind: "alternatives",
          values: contacts.map((a: IAutoMovieAffordance): string => a.id),
        },
        reason: `${subject} has no socket named ${id}`,
        fix: "name a socket the prop declares",
      });
    const frame: IAutoMovieRigidTransform = {
      position: found.frame.translation,
      rotation: found.frame.rotation,
    };
    rigid(frame, t);
    return frame;
  }
  if (prop.articulate === undefined) {
    const contacts: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
    const found: IAutoMovieAffordance | undefined = contacts[place];
    return (t: number): IAutoMovieRigidTransform => framed(found, contacts, t);
  }
  return (t: number): IAutoMovieRigidTransform => {
    const contacts: readonly IAutoMovieAffordance[] = prop.articulate!(
      reader.state?.(t) ?? {},
    ).affordances;
    return framed(contacts[place], contacts, t);
  };
}
