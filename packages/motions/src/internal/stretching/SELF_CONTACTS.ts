import { compileSelfContact } from "./compileSelfContact";
import type { SelfContactPlan } from "./SelfContactPlan";

/**
 * Each pose's support, then the quadriceps pose's closed hand on its calf.
 * A single-leg pose is cut only once settled back on both feet.
 */
export const SELF_CONTACTS: Readonly<Record<"crossBody" | "quadriceps" | "tree", SelfContactPlan>> = {
  crossBody: compileSelfContact("crossBody"),
  quadriceps: compileSelfContact("quadriceps"),
  tree: compileSelfContact("tree"),
};
