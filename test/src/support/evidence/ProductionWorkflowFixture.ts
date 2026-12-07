import {
  EvidenceChecker,
  createEvidenceConfigPlan,
  type IEvidenceCheckAnalysis,
  type IEvidenceClaim,
  type IEvidenceConfig,
  type IEvidenceDeclaration,
  type IEvidenceGraphClaim,
  type IEvidenceHost,
  type IEvidenceReference,
  type IEvidenceSourceFile,
} from "@wrtnlabs/evidence";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import type { IProductionConfigProps } from "../../../../packages/evidence/src/internal/configuration/IProductionConfigProps";
import { createGraphConfig } from "../../../../packages/evidence/src/internal/configuration/createGraphConfig";

/** Temporary authored documents for portable production graph tests. */
export class ProductionWorkflowFixture {
  /** Creates an isolated package root which the caller removes in finally. */
  public static create(): string {
    return fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-production-")),
    );
  }

  /** Writes one UTF-8 input without changing any other fixture document. */
  public static write(root: string, file: string, text: string): void {
    const target: string = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text, "utf8");
  }

  /** Creates a directory relative to a fixture root. */
  public static mkdir(root: string, relative: string): void {
    fs.mkdirSync(path.join(root, relative), { recursive: true });
  }

  /** Resolves segments relative to a fixture root. */
  public static join(root: string, ...segments: string[]): string {
    return path.join(root, ...segments);
  }

  /** Removes a temporary fixture root created by `create`. */
  public static remove(root: string): void {
    fs.rmSync(root, { recursive: true, force: true });
  }

  /** Runs a synchronous callback against a temporary fixture root and removes it afterwards. */
  public static withRoot<T>(fn: (root: string) => T): T {
    const root: string = ProductionWorkflowFixture.create();
    try {
      return fn(root);
    } finally {
      ProductionWorkflowFixture.remove(root);
    }
  }

  /** Returns disabled narrative options; tests explicitly open their own stages. */
  public static props(
    root: string,
    mode: "long" | "short" | "asset" = "long",
  ): IProductionConfigProps {
    return {
      mode,
      location: root,
      narrativeScope: { mode: "complete-work" },
      construction: {
        settings: "disabled",
        treatments: "disabled",
        scripts: "disabled",
        screenplay: "disabled",
      },
      claims: [],
    };
  }

  /**
   * Names the one screenplay scene file, relative to `docs/body/screenplay`.
   *
   * A short keeps it in its film folder; long work keeps it in the episode
   * folder that takes the place of the script episode `001-part/001-scene.md`.
   */
  public static scene(mode: "long" | "short"): string {
    return mode === "long"
      ? "001-part/001-scene/001-arrival.md"
      : "arrival/001-door.md";
  }

  /** Supplies real canon and narrative units plus one question per contract. */
  public static populate(root: string, mode: "long" | "short" = "long"): void {
    for (const layer of ["settings", "treatments", "scripts", "screenplay"]) {
      const file: string =
        layer === "settings" || layer === "treatments"
          ? `${layer}/001-event.md`
          : layer === "scripts"
            ? `${layer}/001-part/001-scene.md`
            : `${layer}/${ProductionWorkflowFixture.scene(mode)}`;
      ProductionWorkflowFixture.write(
        root,
        `docs/body/${file}`,
        "# Arrival record\n\n## Arrival {#arrival}\n\nThe guest opens the door.\n",
      );
      if (layer === "scripts")
        ProductionWorkflowFixture.write(
          root,
          `docs/body/${layer}/001-part/index.md`,
          "# First part\n\n1. [Arrival record](001-scene.md)\n",
        );
      for (const family of ["principles", "obligations", "discovery"])
        ProductionWorkflowFixture.write(
          root,
          `.agents/skills/contracts/story/${family}/${layer}.md`,
          "# Contract\n\n## Scope {#scope}\n\nAccount for the selected work.\n",
        );
      if (layer !== "settings")
        ProductionWorkflowFixture.write(
          root,
          `.agents/skills/contracts/story/upstream/${layer}.md`,
          "# Upstream\n\n## Repair {#repair}\n\nIdentify inherited defects.\n",
        );
    }
    // The short route's brief canon, in the settings domain layout.
    ProductionWorkflowFixture.write(
      root,
      "docs/body/brief/world/arrival.md",
      "# Arrival record\n\n## Arrival {#arrival}\n\nThe guest opens the door.\n",
    );
    for (const family of ["principles", "obligations", "discovery"])
      ProductionWorkflowFixture.write(
        root,
        `.agents/skills/contracts/story/${family}/brief.md`,
        "# Contract\n\n## Scope {#scope}\n\nAccount for the selected work.\n",
      );
    for (const family of ["principles", "obligations", "discovery"])
      for (const group of ["common", "narratives"])
        ProductionWorkflowFixture.write(
          root,
          `.agents/skills/contracts/story/${family}/${group}.md`,
          "# Contract\n\n## Scope {#scope}\n\nAccount for the selected work.\n",
        );
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/work/discovery/results.md",
      "# Discovery\n\nNo extra requirement was adopted.\n",
    );
  }

  /** Evaluates factory relationships through the actual Markdown adapter. */
  public static async evaluate(
    root: string,
    claims: IEvidenceClaim[],
  ): Promise<IEvidenceCheckAnalysis> {
    return EvidenceChecker.evaluate(
      createEvidenceConfigPlan(
        { claims },
        path.join(root, "evidence.config.ts"),
      ),
    );
  }

  /** Builds an explicit one-scene graph whose contracts make no literary claim. */
  public static complete(
    root: string,
    mode: "long" | "short",
  ): IProductionConfigProps {
    ProductionWorkflowFixture.populate(root, mode);
    const props: IProductionConfigProps = ProductionWorkflowFixture.props(
      root,
      mode,
    );
    const layers: (
      | "settings"
      | "brief"
      | "treatments"
      | "scripts"
      | "screenplay"
    )[] =
      mode === "long"
        ? ["settings", "treatments", "scripts", "screenplay"]
        : ["brief", "screenplay"];
    const discovery: Set<string> = new Set<string>();
    for (const family of ["principles", "obligations"])
      ProductionWorkflowFixture.write(
        root,
        `.agents/skills/contracts/story/${family}/review.md`,
        "# Review\n\n## Scope {#scope}\n\nCompare the complete fixture.\n",
      );
    ProductionWorkflowFixture.write(
      root,
      "docs/instructions/001-brief.md",
      "# Brief\n\n## Door {#door}\n\nThe guest opens the door.\n",
    );
    if (mode === "long") {
      props.construction.index = "evidence";
      for (const family of ["principles", "obligations"])
        ProductionWorkflowFixture.write(
          root,
          `.agents/skills/contracts/story/${family}/index.md`,
          "# Outline\n\n## Scope {#scope}\n\nGuide the reader to every canon file.\n",
        );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Settings outline\n\n## Canon {#canon}\n\nThe scene's starting facts.\n\n### Arrival record {#001-event}\n\nThe guest's starting action.\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/evidence/construction/units/settings/outline/index.md",
        "# docs/body/settings/outline/index.md#canon\n\n## @evidence principles/index.md#scope\n\nThe canon part guides the reader to the arrival record.\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/evidence/construction/files/settings/outline/index.md",
        "# docs/body/settings/outline/index.md\n\n## @evidence obligations/index.md#scope\n\nThe only canon file has one matching ordered entry.\n",
      );
    }
    for (const layer of layers) {
      props.construction[layer] = "evidence";
      const file: string =
        layer === "brief"
          ? "world/arrival.md"
          : layer === "settings" || layer === "treatments"
            ? "001-event.md"
            : layer === "scripts"
              ? "001-part/001-scene.md"
              : ProductionWorkflowFixture.scene(mode);
      const groups: string[] =
        layer === "settings" || layer === "brief"
          ? ["common", layer]
          : ["common", "narratives", layer];
      const units: string[] = groups.map(
        (group: string): string => `principles/${group}.md#scope`,
      );
      const files: string[] = groups.map(
        (group: string): string => `obligations/${group}.md#scope`,
      );

      // Settings adopts each instruction, and treatments or a short's
      // screenplay realizes it; a short's brief owes no citation.
      if (
        layer === "settings" ||
        layer === "treatments" ||
        (mode === "short" && layer === "screenplay")
      )
        units.push("instructions/001-brief.md#door");
      if (layer === "settings" && mode === "long")
        files.push("settings/outline/index.md#001-event");
      for (const group of groups) discovery.add(`discovery/${group}.md#scope`);
      if (layer !== "settings" && layer !== "brief")
        units.push(`upstream/${layer}.md#repair`);
      if (mode === "short" && layer === "screenplay")
        units.push("brief/world/arrival.md#arrival");
      if (layer === "treatments") units.push("settings/001-event.md#arrival");
      if (mode === "long" && (layer === "scripts" || layer === "screenplay")) {
        units.push("treatments/001-event.md#arrival");
        files.push("docs/body/treatments/001-event.md");
      }

      // A long screenplay scene file realizes exactly one script scene.
      if (mode === "long" && layer === "screenplay")
        files.push("scripts/001-part/001-scene.md#arrival");
      ProductionWorkflowFixture.write(
        root,
        `docs/evidence/construction/units/${layer}/${file}`,
        `# docs/body/${layer}/${file}#arrival\n\n${units.map((target: string): string => `## @evidence ${target}\n\nThe complete fixture scene carries this requirement.\n`).join("\n")}`,
      );
      ProductionWorkflowFixture.write(
        root,
        `docs/evidence/construction/files/${layer}/${file}`,
        `# docs/body/${layer}/${file}\n\n${files.map((target: string): string => `## @evidence ${target}\n\nThis file owns the fixture duty.\n`).join("\n")}`,
      );
      ProductionWorkflowFixture.write(
        root,
        `docs/review/draft/${layer}/round-1/${file}`,
        `# Arrival record\n\n## Arrival {#arrival}\n<!--\n@evidence ${file}#arrival Read the fixture scene.\n@evidence principles/review.md#scope Compared the complete fixture.\n-->\nThe fixture review is structural only.\n`,
      );
      ProductionWorkflowFixture.write(
        root,
        `docs/review/draft/${layer}/round-1/verdict/index.md`,
        "<!--\n@evidence obligations/review.md#scope Read every selected fixture unit.\n-->\n# Verdict\n\nNo structural finding remains.\n",
      );
    }
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/work/discovery/results.md",
      `<!--\n${[...discovery].map((target: string): string => `@evidenceExclude ${target} The fixture needs no additional rule.`).join("\n")}\n-->\n# Discovery\n\nThe fixed scene introduces no work-specific rule.\n`,
    );
    return props;
  }

  /**
   * Records active review tokens from production options or an ordinary native
   * config.
   */
  public static async certify(
    root: string,
    input: IProductionConfigProps | IEvidenceConfig,
  ): Promise<void> {
    const config: IEvidenceConfig =
      "construction" in input ? createGraphConfig(input) : input;
    const analysis: IEvidenceCheckAnalysis =
      await ProductionWorkflowFixture.evaluate(root, config.claims);
    for (const [index, claim] of config.claims.entries()) {
      const references: IEvidenceReference[] = Array.isArray(claim.reference)
        ? claim.reference
        : [claim.reference];
      if (
        claim.disabled === true ||
        !references.some(
          (reference: IEvidenceReference): boolean =>
            reference.requireReview === true,
        )
      )
        continue;
      const result:
        | IEvidenceCheckAnalysis["graph"]["claims"][number]
        | undefined = analysis.graph.claims.find(
        (
          candidate: IEvidenceCheckAnalysis["graph"]["claims"][number],
        ): boolean => candidate.claim === index,
      );
      if ((result?.obligations[0]?.edges.length ?? 0) === 0)
        throw new Error(
          `Fixture review has no captured fingerprint: ${index}\n${JSON.stringify(analysis.report.diagnostics)}`,
        );
      const input: IEvidenceGraphClaim = analysis.graphInput.claims.find(
        (claim: IEvidenceGraphClaim): boolean => claim.index === index,
      )!;
      const updated: Map<string, string> = new Map();
      for (const edge of result!.obligations[0].edges) {
        const declaration: IEvidenceDeclaration =
          input.inventory.declarations.find(
            (candidate: IEvidenceDeclaration): boolean =>
              candidate.id === edge.declarationId,
          )!;
        const host: IEvidenceHost = input.inventory.hosts.find(
          (candidate: IEvidenceHost): boolean => candidate.id === edge.hostId,
        )!;
        const source: IEvidenceSourceFile = input.inventory.sources.find(
          (candidate: IEvidenceSourceFile): boolean =>
            candidate.physicalPath === host.file,
        )!;
        const current: string =
          updated.get(host.file) ??
          source.content.replace(/^@evidenceReview .*\n/gmu, "");
        const range: NonNullable<IEvidenceDeclaration["location"]["range"]> =
          declaration.location.range!;
        const original: string = source.content.slice(
          range.start.offset,
          range.end.offset,
        );
        updated.set(
          host.file,
          current.replace(
            original,
            `${original}\n@evidenceReview ${declaration.target} #${edge.fingerprint} Compared the captured fixture scene.`,
          ),
        );
      }
      for (const [target, content] of updated)
        fs.writeFileSync(target, content, "utf8");
    }
  }
}
