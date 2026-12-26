import type { ReactElement } from "react";

/**
 * The archetypes' heading, shown by the exported page before the browser reads
 * its address and by the catalogue itself.
 *
 * @returns The heading.
 */
export function ObjectsHead(): ReactElement {
  return (
    <header className="am-catalogue-head">
      <h1>Archetypes</h1>
      <p>
        Choose a model to inspect its dimensions, joints and contact sites.
        Change the seed to compare forms. Use the named sites to place a hand
        on a grip or a person on a seat.
      </p>
    </header>
  );
}
