import { markSites } from "./markSites.ts";

/** Expose the fixture only to this in-memory bundle. Count actual blends and loft reuse only with stacks. */
export function constructionSources(profile: boolean) {
  return (file: string, source: string): string => {
    if (file === "packages/human/src/index.ts")
      return source + '\nexport { profileHumanConstruction } from "./executable/profileHumanConstruction";\n'
        + 'export { inspectHumanStageMesh } from "./internal/test/stage-witness/inspectHumanStageMesh";\n';
    if (!profile || file !== "packages/geometry/src/internal/loft-solid/composeLoftNodes.ts")
      return source;
    const code = markSites(source);
    const before = (site: string, statement: string): void => {
      code.replace(site, statement + " " + site, "Missing or ambiguous loft site " + site);
    };
    before("const solids:", "const counts = { union: 0, difference: 0, parts: 0, placements: 0 };");
    before("const cells:", "++counts[type];");
    before("return stands.map(", "++counts.parts; counts.placements += stands.length;");
    code.replace("return join(compose(tree)).tree;", `
      const result = join(compose(tree)).tree;
      console.log(JSON.stringify({ stage: "lofts", ...counts, built: solids.size }));
      return result;`, "Missing loft result");
    return code.finish();
  };
}
