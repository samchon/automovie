import type { ILooseCase } from "./ILooseCase";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseSpan } from "./ILooseSpan";
import { coordinatesOfTie } from "./coordinatesOfTie";
import { leavesOf } from "./leavesOf";

/**
 * Classify independent leaves once per span. A prescribed support supplies
 * motion without accepting changes of speed. Every potential contact stays
 * in the coupled group when any body still needs the implicit system.
 */
export function prepareJointLeaves(
  one: ILooseCase,
  span: ILooseSpan,
): NonNullable<ILooseKnown["independent"]> {
  const { joints, rigids, solids, props } = one;
  const { start, end } = span;
  const contacts: Set<number> = new Set();
  if (
    !joints.length || one.cords.length || one.guides.length || one.clamps.length || one.unlinks.length ||
    one.laws.length || one.pushes.length || rigids.some(({ watch }) => watch) ||
    props.changes.length || one.matters.some(({ declared }) => declared.breaks !== undefined || declared.weaker !== undefined) ||
    one.holds.some(({ breaks }) => breaks !== null) || joints.some(({ breaks }) => breaks !== null) ||
    props.laws.some(({ type }) => type !== "impulse")
  ) return { span, leaves: [], contacts };
  const blocked: Set<number> = new Set();
  for (const { parent, off } of joints) if (!off && parent >= 0) blocked.add(parent);
  for (const [number, reader] of span.outside.entries())
    if (reader?.limits.length) blocked.add(number);
  for (const { rigid } of one.shifts) blocked.add(rigid);
  for (const { a, b, over, during } of one.holds) {
    if (during.end <= start || during.start >= end) continue;
    for (const endOf of [a, b, ...(over ?? [])])
      for (const { rigid, site } of leavesOf(endOf)) {
        blocked.add(rigid);
        if (site) blocked.add(site.root.rigid);
      }
  }
  if (span.meshes)
    for (const { solid } of span.meshes.walls.values()) blocked.add(solids[solid].rigid);
  const tied: Set<number> = new Set();
  for (const { number, during } of [...one.locks, ...one.drives])
    if (during.start < end && during.end > start) tied.add(number);
  for (const { rig, numbers } of one.poses) {
    for (const { by } of rig.coordinates) if (by) tied.add(numbers[by.coordinate]);
    for (const coupling of rig.couplings) {
      for (const own of coordinatesOfTie(coupling)) tied.add(numbers[own]);
      if (coupling.type === "latch") tied.add(numbers[coupling.by]);
      else if (coupling.type !== "loop")
        for (const { coordinate } of coupling.while ?? []) tied.add(numbers[coordinate]);
    }
  }
  for (const { pose, coordinates } of one.relations)
    for (const coordinate of coordinates) tied.add(one.poses[pose].numbers[coordinate]);
  for (const { a, b } of span.meets) {
    contacts.add(solids[a].rigid);
    contacts.add(solids[b].rigid);
  }
  const leaves = joints.filter(({ parent, child, mover, first, off, freedoms, motion }) =>
    parent < 0 && !off && mover >= 0 && !blocked.has(child) && !tied.has(first) &&
    freedoms.length === 1 && motion.type === "axes" && motion.axes.length === 1 && rigids[child].shape.firm,
  );
  return { span, leaves, contacts };
}
