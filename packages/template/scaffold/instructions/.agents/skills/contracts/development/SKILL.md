---
name: contracts-development
description: Maps the development checklists onto the declarations that answer them.
---

# Development contracts

Each selected declaration answers in its own doc comment. Cite each item as `contracts/development/<file>.md#<anchor>`.

## Default engineering

| Contract | Respondent |
| --- | --- |
| [Common](common.md) | Source types and functions outside composition, and tests |
| [Design](design.md) | Exported source types, interfaces, type aliases and classes |
| [Implementation](implementation.md) | Exported source functions and public methods |
| [Testing](testing.md) | Exported functions in `test/**/test_*.ts` |

## Selected development stages

| Contract | Respondent |
| --- | --- |
| [Entities](entities.md) | Exported types, functions and methods in `src/entities/` |
| [Behaviors](behaviors.md) | Law, interaction and consequence functions and methods |
| [Catalog](catalog.md) | Exported functions and methods of the review catalog |
| [Composition](composition.md) | Screenplay scene functions and methods |
| [Films](films.md) | Exported functions and methods of screenplay film compositions |

Use `@evidence` for selected contract items, subject records, screenplay sections or instructions. Cite other documents by path and anchor in the answer text.
