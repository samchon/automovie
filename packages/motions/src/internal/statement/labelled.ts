import type { IAutoMovieInstantNamed } from "@automovie/interface";

import type { ILabelled } from "./ILabelled";
import type { IOwnNames } from "./IOwnNames";
import { act } from "./act";
import { at } from "./at";
import { borne } from "./borne";
import { edge } from "./edge";
import { keeping } from "./keeping";
import { lasts } from "./lasts";
import { leading } from "./leading";
import { meets } from "./meets";
import { shareOf } from "./shareOf";
import { touchesOf } from "./touchesOf";
import { wound } from "./wound";

/**
 * The statement helpers of one module, whose names mean what its builders state themselves.
 *
 * What an author hands to a builder names moments and statements outside it, and these names may
 * be the same as those inside, such as `begin`. So a builder labels its group and writes each name
 * of its own with the label. A plain name then always means what the author meant, however deep it
 * stands.
 *
 * @param label Name of the module. A builder that stands in one with the same label would find its
 *   own names where the outer one means those of the outer, so builders of one module never call
 *   each other within an act.
 */
export function labelled(label: string): ILabelled {
  const own: IOwnNames = {
    at: ((id: string, offset?: IAutoMovieInstantNamed["offset"]) =>
      at(`@${label}/${id}`, offset)) as typeof at,
    edge: (statement, side, later) =>
      edge(`@${label}/${statement}`, side, later),
  };
  return {
    ...own,
    label,
    act: (props, write) => act(props, write, label),
    borne: (stance, end) => borne(stance, end, own),
    keeping: (name, stays, end) => keeping(name, stays, end, own),
    lasts: (after, when) => lasts(after, when, own),
    leading: (name, arrives, end) => leading(name, arrives, end, own),
    meets: (name, arrives, stays) => meets(name, arrives, stays, own),
    shareOf: (cycle, share, passed, of) =>
      shareOf(cycle, share, passed, of, own),
    touchesOf: (tag, touches) => touchesOf(tag, touches, own),
    wound: (joints, through) => wound(joints, through, own),
  };
}
