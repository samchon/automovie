# Answers

Answer the body's story contracts in a [separate context](workflow/routes.md#separate-contexts) from its author. The Evidence skill owns graph configuration.

## Answer writing

Leave the body with its author. Return any unanswerable item with the passage and failed criterion.

Read the full current respondent, required parents and cited sources firsthand. Answer the [selected items in full](../contracts/items.md#item-structure), including work and language. Answer overviews first and record waived stages.

Answer only what the item asks from the current body and parents. Check exact quotations and owner addresses. Verify claimed counts, order, causes, places and states across the scope. Cite a shared cause once.

Update affected answers after repairs in an open pass. Return the body and answers to the director. Follow [closed passes](correction/repair.md#closed-passes) once its checks are accepted.

## Answer placement

<!-- @reference `@wrtnlabs/evidence` uses `EvidenceMarkdownScanner` for Markdown hosts, `EvidenceTagProgrammer` for tag reasons, and `EvidenceDetachedEvidence` for separate answer bindings. -->

For work- or language-specific questions, follow [adoption](../evidence/adoption.md) to choose the respondent.

### Construction answers

Keep unit and whole-file construction answers in their [separate locations](document-layout.md#documents). Use the respondent's production-relative path in the H1. Append `#<anchor>` for a unit.

Write `## @evidence <target>` for an answer or `## @evidenceExclude <target>` for a permitted exclusion. Put the reason in prose below its heading. When the reason starts with inline code, put it after the target on the heading line.

State the scope of an exclusion. Exclude a population only when all of it is inapplicable.

### File-level annotations

Put file-level annotations in an HTML comment before the respondent's first heading. On separate lines, write `@evidence <target> <reason>` or a permitted `@evidenceExclude <target> <reason>`.

## Grounds for retaining a candidate

For screenplay expression, apply the [decision and exception rule](../contracts/story/principles/screenplay.md#reads-as-written) to named failures. For other candidates, compare a variant that preserves information, access and pressure without the disputed form. Record the material comparison and decision in its record.

Demonstrate the form's effect in the text. Use comparisons to repair independently found failures. Preserve the function in a rewrite and send inherited defects to their [earliest owner](correction/repair.md#upstream-defects).
