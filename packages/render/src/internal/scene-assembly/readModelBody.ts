import type { IAutoMovieModel } from "@automovie/interface";

import type { IModelBody } from "./IModelBody";
import type { IModelPartTemplate } from "./IModelPartTemplate";
import type { IModelTemplate } from "./IModelTemplate";
import { readModelFits } from "./readModelFits";

/**
 * Read how the parts of a model with a rig may lie in one another while it moves.
 *
 * Parts on one link stand still to one another, and `listRigOverlaps` tells how they lie
 * as built. A part whose shape changes, by a skin, a morph or a channel, is on no link
 * here, so it is compared with every other part. What the fits state holds in each pose.
 *
 * @returns Nothing for a model without a rig, whose parts are one rigid assembly.
 */
export function readModelBody(
  model: Pick<
    IAutoMovieModel,
    "rig" | "parts" | "materials" | "fits" | "outputs"
  >,
  rest: IModelTemplate["rest"],
  templates: IModelTemplate["parts"],
): IModelBody | undefined {
  if (rest === null) return undefined;
  const drawn: readonly IModelPartTemplate[] = templates.filter(
    (one): one is IModelPartTemplate => one.geometry !== null,
  );
  const known: ReadonlySet<string> = new Set(rest.links.map(({ id }) => id));
  const changing: ReadonlySet<string> = new Set(
    (model.outputs ?? []).flatMap(({ to }) =>
      to.type === "scale" || to.type === "fill" ? [to.part] : [],
    ),
  );
  // A part that no link carries stands on the model, as the ones of no name do.
  const links: Map<string | null, string[]> = new Map();
  const linkOf: Map<string, string | null> = new Map();
  for (const { part, skin, partSkin, driven } of drawn) {
    if (
      skin !== null ||
      partSkin !== undefined ||
      driven.length !== 0 ||
      changing.has(part.id)
    )
      continue;
    const link: string | null =
      part.attachedBone !== null && known.has(part.attachedBone)
        ? part.attachedBone
        : null;
    linkOf.set(part.id, link);
    const carried: string[] | undefined = links.get(link);
    if (carried === undefined) links.set(link, [part.id]);
    else carried.push(part.id);
  }

  const depthOf: ReturnType<typeof readModelFits> = readModelFits(model);
  const parts: readonly string[] = drawn.map(({ part }) => part.id);
  const joined: [string, string][] = [];
  const depths: [string, string, number][] = [];
  const read: Map<string, Set<string>> = new Map(
    parts.map((id) => [id, new Set()]),
  );
  // A part that may lie in itself at any depth is one that nobody sees.
  for (const id of parts)
    if (depthOf(id, id) === Infinity)
      for (const other of parts) readPair(id, other);
  for (const fit of model.fits ?? [])
    fit.parts.forEach((id, at) => {
      for (const other of fit.parts.slice(at + 1)) readPair(id, other);
    });
  return {
    parts,
    links: Array.from(links.values()).filter(({ length }) => length > 1),
    joined,
    depths,
  };

  function readPair(first: string, second: string): void {
    const seen: Set<string> | undefined = read.get(first);
    const back: Set<string> | undefined = read.get(second);
    if (
      first === second ||
      seen === undefined ||
      back === undefined ||
      seen.has(second) ||
      (linkOf.has(first) &&
        linkOf.has(second) &&
        linkOf.get(first) === linkOf.get(second))
    )
      return;
    seen.add(second);
    back.add(first);
    const depth: number = depthOf(first, second);
    if (depth === Infinity) joined.push([first, second]);
    else if (depth > 0) depths.push([first, second, depth]);
  }
}
