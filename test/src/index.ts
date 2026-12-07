import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { discoverScenarioInventory } from "./discoverScenarioInventory";
import { runScenarioEntries } from "./runScenarioEntries";
import {
  parseScenarioSelection,
  selectScenarioNames,
} from "./scenarioSelection";

/** Select from the common inventory before importing any source test. */
async function main(): Promise<void> {
  const selection = parseScenarioSelection(process.argv.slice(2));
  const repository: string = path.resolve(__dirname, "../..");
  const inventory = await discoverScenarioInventory(repository, selection);
  const selected = selectScenarioNames(selection, [...inventory.keys()]);
  const code: number = await runScenarioEntries(
    [...selected].map((id) => inventory.get(id)!),
    async (entry): Promise<unknown> => {
      const file: string = path.join(repository, entry.file);
      return typeof module === "object" && typeof require === "function"
        ? require(file)
        : import(pathToFileURL(file).href);
    },
  );
  process.exit(code);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exit(1);
});
