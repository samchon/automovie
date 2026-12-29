# Load SDK packages

On first load, include only packages the [bundle check](../../../scripts/bundles.ts) allows for that route. Never widen the list to pass the check.

Load a card's package with `import()` when the card nears the viewport or the reader opens it.
