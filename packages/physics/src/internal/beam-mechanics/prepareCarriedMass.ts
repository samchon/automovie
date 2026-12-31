import type { IAutoMovieRigMass } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { createFinding } from "../findings/createFinding";
import { isRigidInertia } from "../rigid-inertia/isRigidInertia";
import type { ICarriedMass } from "./ICarriedMass";
import { joinRigidMass } from "./joinRigidMass";
import { placeRigidMass } from "./placeRigidMass";

/**
 * Index a rig once and compose what its links carry from the leaves up.
 *
 * In a tree, each composed subtree serves every link above it. Where a link has
 * several parents or carries itself, keep each link's admission but compose
 * it on the first path from the requested root. A complete mass for that
 * root can be reused there, never as the child of a different walk.
 *
 * @returns What a link carries, in its own frame.
 */
export function prepareCarriedMass(
  producer: string,
  joints: readonly AutoMoviePhysicsBeamMechanics.IJointEdge[],
  links: readonly AutoMoviePhysicsBeamMechanics.ILinkMass[],
  shared: boolean = false,
): (link: string) => ICarriedMass {
  const children: Map<string, AutoMoviePhysicsBeamMechanics.IJointEdge[]> = new Map();
  const placed: Set<string> | undefined = shared ? new Set() : undefined;
  for (const joint of joints) {
    placed?.add(joint.child);
    const own: AutoMoviePhysicsBeamMechanics.IJointEdge[] | undefined =
      children.get(joint.parent);
    if (own === undefined) children.set(joint.parent, [joint]);
    else own.push(joint);
  }
  const single: boolean = placed?.size === joints.length;
  const stated: Map<string, AutoMoviePhysicsBeamMechanics.ILinkMass> = new Map();
  for (const link of links) stated.set(link.id, link);
  const composed: Map<string, ICarriedMass> | undefined = single ? new Map() : undefined;
  let admitted: Map<string, ICarriedMass> | undefined;
  let roots: Map<string, ICarriedMass> | undefined;

  return (root) => {
    const known: ICarriedMass | undefined = composed?.get(root) ?? roots?.get(root);
    if (known !== undefined) return known;
    const order: string[] = [root];
    /** The joints that reach the links after the root, in the same order. */
    const ways: AutoMoviePhysicsBeamMechanics.IJointEdge[] = [];
    /** Where the children of each link end in the order. They begin where those of the link before it end. */
    const ends: number[] = [];
    const seen: Set<string> = new Set(order);
    let tree: boolean = single;
    for (let head: number = 0; head < order.length; ++head) {
      const link: string = order[head]!;
      if (!composed?.has(link))
        for (const joint of children.get(link) ?? []) {
          if (seen.has(joint.child)) {
            tree = false;
            continue;
          }
          seen.add(joint.child);
          order.push(joint.child);
          ways.push(joint);
        }
      ends.push(order.length);
    }
    if (shared && !tree) admitted ??= new Map();
    const carried: ICarriedMass[] = order.map((link) => {
      const found: ICarriedMass | undefined = composed?.get(link) ?? admitted?.get(link);
      if (found) return found;
      const own: ICarriedMass = weigh(producer, link, stated.get(link)?.mass ?? null);
      if (!tree) admitted?.set(link, own);
      return own;
    });
    for (let at: number = order.length - 1; at >= 0; --at) {
      const first: number = at === 0 ? 1 : ends[at - 1]!;
      // A link without children of its own in this walk is a leaf or already composed.
      if (first === ends[at]!) continue;
      const { fault }: ICarriedMass = carried[at]!;
      let { mass }: ICarriedMass = carried[at]!;
      const faulty: ICarriedMass[] = [];
      for (let child: number = first; child < ends[at]!; ++child) {
        const below: ICarriedMass = carried[child]!;
        if (below.mass === null) faulty.push(below);
        mass = mass === null || below.mass === null
          ? null
          : joinRigidMass(mass, placeRigidMass(ways[child - 1]!.frame, below.mass));
      }
      carried[at] = { mass, fault, faulty };
    }
    if (tree && composed) {
      for (let at: number = 0; at < order.length; ++at) composed.set(order[at]!, carried[at]!);
    } else if (shared && carried[0]!.mass !== null) {
      // A failed composition can retain a different fault tree per root.
      // Only the admitted links are shared in that case.
      roots ??= new Map();
      roots.set(root, carried[0]!);
    }
    return carried[0]!;
  };
}

/** Admit the stated mass of one link. */
function weigh(
  producer: string,
  id: string,
  mass: IAutoMovieRigMass | null,
): ICarriedMass {
  if (mass === null)
    return {
      mass,
      fault: createFinding(
        producer, "missing", null, "a mass for every carried link",
        `Link "${id}" has no mass record, so the carried inertia is unknown.`,
        "State the missing mass or specify the hinge damping directly.",
      ),
      faulty: [],
    };
  const { moments, products } = mass;
  if (
    mass.mass >= 0 &&
    isRigidInertia(moments.x, moments.y, moments.z, products.x, products.y, products.z)
  )
    return { mass, fault: null, faulty: [] };
  return {
    mass: null,
    fault: createFinding(
      producer, "range", null,
      "a mass of 0 or more and the inertia tensor of a rigid body",
      `Link "${id}" has a negative mass or an invalid inertia tensor.`,
      "Check the link mass and inertia tensor.",
    ),
    faulty: [],
  };
}
