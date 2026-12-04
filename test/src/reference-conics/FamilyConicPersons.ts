import { AutoMovieEngineConstruction } from "@automovie/engine";
import { AutoMovieHumanF1, AutoMovieHumanF1NativeLaw } from "@automovie/human";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

/**
 * f1's connections on persons who are not f1: the native family with one group of fields scaled by 0.9 or 1.1, each limb's root merges
 * realized alone (the hand with its fingers, the foot with its toes, the arm and the ear on the trunk) and every refusal listed.
 *
 * Usage, from `test/`, on a bundle of this file: `FamilyConicPersons.cjs [<share k>/<of n>] [<pattern of the cases' names>]`; the shares
 * let several processes divide the cases.
 */
namespace FamilyConicPersons {
  type Fields = IAutoMovieHumanF1NativeLaw.IFields;
  type Region = "hand" | "leg" | "arm" | "ear";

  /** The factors a group of fields is scaled by. */
  const FACTORS: readonly number[] = [0.9, 1.1];

  /** Every number inside a record scaled in place. */
  function scale(record: object, factor: number): void {
    const fields = record as Record<string, unknown>;
    for (const [key, value] of Object.entries(fields))
      if (typeof value === "number") fields[key] = value * factor;
      else if (typeof value === "object" && value !== null) scale(value, factor);
  }

  /** The groups, the regions each moves and its edit. */
  const GROUPS: readonly { name: string; regions: Region[]; edit: (x: Fields, factor: number) => void }[] = [
    {
      name: "handLength",
      regions: ["hand"],
      edit: (x, f): void => void (x.lengths.handLength *= f),
    },
    {
      name: "handBreadth",
      regions: ["hand"],
      edit: (x, f): void => void (x.lengths.handBreadth *= f),
    },
    {
      name: "phalanges",
      regions: ["hand"],
      edit: (x, f): void => scale(x.lengths.phalanges, f),
    },
    {
      name: "handTissue",
      regions: ["hand"],
      edit: (x, f): void =>
        [x.extremities.hand, x.extremities.finger, x.arm.wrist].forEach(
          (r): void => scale(r, f),
        ),
    },
    {
      name: "footLength",
      regions: ["leg"],
      edit: (x, f): void => void (x.lengths.footLength *= f),
    },
    {
      name: "footBreadth",
      regions: ["leg"],
      edit: (x, f): void => void (x.lengths.footBreadth *= f),
    },
    {
      name: "footTissue",
      regions: ["leg"],
      edit: (x, f): void =>
        [x.extremities.foot, x.extremities.toe].forEach((r): void =>
          scale(r, f),
        ),
    },
    {
      name: "upperArm",
      regions: ["arm"],
      edit: (x, f): void => void (x.lengths.upperArm *= f),
    },
    {
      name: "armTissue",
      regions: ["arm"],
      edit: (x, f): void =>
        [x.roots.arm, x.arm.upperArm].forEach((r): void => scale(r, f)),
    },
    {
      name: "bust",
      regions: ["arm"],
      edit: (x, f): void =>
        [x.wall.bustWall, x.wall.underbustWall, x.roots.breast].forEach(
          (r): void => scale(r, f),
        ),
    },
    {
      name: "headSkin",
      regions: ["ear"],
      edit: (x, f): void => scale(x.wall.headSkin, f),
    },
    {
      name: "headHeight",
      regions: ["ear"],
      edit: (x, f): void => void (x.lengths.headHeight *= f),
    },
    {
      name: "thoraxToHead",
      regions: ["ear"],
      edit: (x, f): void => void (x.lengths.thoraxToHead *= f),
    },
  ];

  export function main(): void {
    const [share, shares]: number[] = (process.argv[2] ?? "0/1").split("/").map(
      Number,
    );
    const pattern: RegExp = new RegExp(process.argv[3] ?? ".");
    const original: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
    const prepared = AutoMovieHumanF1NativeLaw.prepare(
      original,
      AutoMovieHumanF1.constructionFrom(original).sources,
    );
    const cases = [
      { name: "base", regions: ["hand", "leg", "arm", "ear"] satisfies Region[] as Region[], edit: (): void => undefined },
      ...FACTORS.flatMap((factor) =>
        GROUPS.map((g) => ({ name: g.name + factor, regions: g.regions, edit: (x: Fields): void => g.edit(x, factor) })),
      ),
    ].filter(({ name }): boolean => pattern.test(name));
    cases.forEach(({ name, regions, edit }, k: number): void => {
      if (k % shares! !== share) return;
      const fields: Fields = structuredClone(prepared.fields);
      edit(fields);
      for (const region of regions)
        try {
          const declared = AutoMovieHumanF1.constructionFrom(AutoMovieHumanF1.nativeFrom(fields, prepared));
          const real = AutoMovieEngineConstruction.realize(
            { name: region, root: regionRoot(declared, region), fills: [] },
            { chord: 0.001, sources: declared.sources },
          );
          const refusals: string[] = real.diagnostics.map((d): string => `${d.node} ${d.contract}: ${d.detail}`);
          process.stdout.write(`${name} ${region} ${refusals.length === 0 ? "OK" : "REFUSED " + refusals.join(" | ")}\n`);
        } catch (error: unknown) {
          process.stdout.write(`${name} ${region} REFUSED ${error instanceof Error ? error.message : String(error)}\n`);
        }
    });
  }

  /** The first node of a tree a test accepts, its hosts and parts included. */
  function find(node: unknown, test: (n: IAutoMovieConstructionNode) => boolean): IAutoMovieConstructionNode | null {
    if (node === null || typeof node !== "object") return null;
    if (typeof (node as { type?: unknown }).type === "string" && test(node as IAutoMovieConstructionNode))
      return node as IAutoMovieConstructionNode;
    for (const value of Object.values(node))
      for (const item of Array.isArray(value) ? value : [value]) {
        const found: IAutoMovieConstructionNode | null = find(item, test);
        if (found !== null) return found;
      }
    return null;
  }

  /** One region's merges, or the ear's port, as a tree of their own. */
  function regionRoot(declared: IAutoMovieHumanF1.IConstruction, region: Region): IAutoMovieConstructionNode {
    const leaf = (name: string): IAutoMovieConstructionNode => ({
      type: "source",
      name,
      source: name,
    });
    if (region === "ear") {
      const port = find(
        declared.root,
        (n) => n.type === "port" && n.partFace === "auricle",
      );
      if (port === null || port.type !== "port") throw new Error("the construction has no port of the ear");
      return { ...port, host: leaf("trunk") };
    }
    const last = find(
      declared.root,
      (n) => n.type === "join" && (region === "arm" ? n.name === "root.arm" : n.seed.hostFace === region),
    );
    if (last === null || last.type !== "join") throw new Error("the construction has no merge of the " + region);
    return region === "arm"
      ? { ...last, host: leaf("trunk"), part: leaf("arm") }
      : last;
  }
}

FamilyConicPersons.main();
