# Unified Click-Down Atlas

**Status:** preserved prototype set for review and future canonization  
**Authority:** none of these HTML files may admit claims, proofs, bridges, or
documents to canon  
**Source handling:** every numbered HTML file is a copied prototype; its
original source remains untouched

## The result

This folder presents one continuous research-navigation system. A reader starts
with the whole conceptual field and keeps clicking downward until reaching the
complete dossier for one atom.

```text
01 Global Concept Graph
        ↓ select a concept or relationship
02 Worldview Comparison
        ↓ select an interpretation or argument
03 Paper / Series Spine
        ↓ select a load-bearing step
04 Atom Ledger
        ↓ select a claim, evidence item, proof, Lean object, or audit
05 Atom Evidence Neighborhood
        ↓ inspect premises, support, proof, objections, and receipts
06 Atom Dossier
        ↓ exact atom record and authoritative ruling links
```

The levels are projections of one future governed graph. They must not become
six independent databases.

## Files and responsibilities

### `00_START_HERE.html`

Local launch page for the six levels. It explains the zoom sequence and opens
each retained prototype.

### `01_GLOBAL_CONCEPT_GRAPH.html`

**Question answered:** What concepts, sources, people, papers, and domains may
be related?

Use this level for discovery and broad navigation. A graph relationship is a
candidate connection, not proof, identity, or canon standing.

### `02_WORLDVIEW_COMPARISON.html`

**Question answered:** How do rival worldviews interpret the same evidence?

Retain the parallel columns, shared evidence layer, bridge highlighting,
column toggles, and knockout cascade. Bridge knockout is a visual diagnostic;
it does not replace a registered negative-control result.

### `03_PAPER_SERIES_SPINE.html`

**Question answered:** What is the actual order of this paper or series, and
where does it break?

Retain the compact vertical chain, stages, breakpoints, detail drawer, and
spread control. Replace page-local labels such as `LOCKED`, `DERIVED`, and
`LEAN-PROVEN` with API-controlled state fields and linked receipts.

For a series, connect each paper's `question_out` to the next paper's
`question_in`. For a paper, show the path from premises through claims,
evidence, bridges, objections, and conclusion.

### `04_ATOM_LEDGER.html`

**Question answered:** What governed objects belong to the selected paper or
series?

Retain the claims, proofs, evidence, Lean, and audit lanes; paper/corpus scope;
filtering; source-order table; and click-to-select behavior.

Do not retain the present mixed status axis. Separate:

- atom kind;
- truth predicate;
- epistemic role;
- derivation state;
- verification state;
- eligibility;
- canon standing;
- human ruling receipt.

### `05_ATOM_EVIDENCE_NEIGHBORHOOD.html`

**Question answered:** Why does this atom currently have its standing?

Show only the selected atom's local neighborhood: premises, sources, evidence,
proof steps, countermodels, kill conditions, receipts, and immediate dependent
objects. This is a local explanation view, not the full corpus graph.

### `06_ATOM_DOSSIER.html`

**Question answered:** What exactly is this atom, what has been tested, and
what remains open?

Retain the reconciled 12-cell contract, graph metrics, receipts, series
statistics, filters, tabs, and bottom spreadsheet interaction. Replace its six
MIM-00 demonstration records with API data only after the data contract is
implemented. Demonstration values are not rulings.

## Shared identity and navigation contract

Every level must pass the same selection context forward:

```json
{
  "document_id": "immutable document identifier",
  "document_address": "SERIES.POSITION.SLUG",
  "paper_version_id": "immutable paper version",
  "atom_id": "immutable atom identifier or null",
  "view": "global | comparison | spine | ledger | neighborhood | dossier",
  "focus_edge_id": "optional typed relationship",
  "return_context": "prior level and filter state"
}
```

Back navigation must restore the previous selection, filters, comparison set,
scroll position, and graph focus.

## Shared authority rules

1. The API/registry owns identity, versions, typed edges, verification receipts,
   eligibility, and canon standing.
2. These HTML pages render that data; they do not independently decide it.
3. One atom contains one independently adjudicable assertion and one primary
   truth predicate. Mixed predicates return `SPLIT_REQUIRED`.
4. Lean receipts apply only to the exact encoded theorem, imports, hypotheses,
   assumptions, and axioms. They do not verify an empirical or theological
   bridge.
5. A bridge needs its own atom/edge, rival, structured negative control, and
   receipt.
6. A failed atom blocks a paper only through an explicit `LOAD_BEARING` edge.
7. Only David's authenticated append-only ruling may assign
   `ADMITTED_TO_CANON`.
8. UI labels such as Canon, Admitted, Verified, Floor, or Locked have no
   authority without the referenced ruling or method receipt.

## Changes needed before treating this as one application

### Navigation

- Add a persistent breadcrumb and level switcher to every page.
- Wire node clicks to the next level using stable IDs rather than filenames.
- Add an explicit Back to Previous View action that restores context.
- Open the dossier from ledger rows and neighborhood nodes.
- Open the parallel comparison at the selected bridge/worldview rather than at
  an unfiltered default.

### Data

- Define one `ATLAS_DATA` response shared by all six projections.
- Normalize object kinds, predicates, edges, verification states, and canon
  states.
- Replace embedded sample claims and statuses with API reads.
- Keep source hashes, exact anchors, version lineage, and ruling references.
- Compute graph measures from the same versioned graph snapshot and record the
  computation receipt.

### Accuracy

- Audit every existing `CANONICAL`, `LOCKED`, `VERIFIED`, `LEAN-PROVEN`, and
  `FLOOR` label before migration.
- Replace "no countermodel exists" with the bounded statement actually
  supported by the tested search domain.
- Distinguish a compiled Lean project, a checked theorem, an axiom/sorry audit,
  a physical interpretation, and a canon ruling.
- Preserve objections, failed controls, unresolved bridges, and reviewer
  disagreement.

### Presentation

- Keep the dark visual family, gold orientation cues, compact cards, and
  readable type colors.
- Repair narrow-screen overlap in the current spine map.
- Virtualize large ledger and graph collections.
- Make keyboard navigation and accessible labels part of the component
  contract.
- Use progressive disclosure: overview first, evidence only when requested.

## Recommended implementation order

1. Freeze `ATLAS_DATA_v1` and the shared identity/edge vocabularies.
2. Build a common shell with breadcrumbs, context preservation, and API client.
3. Wire one real paper through levels 03–06.
4. Run atomicity, negative-control, Lean-boundary, and forged-admission
   conformance tests.
5. Add the comparison projection at level 02.
6. Add the global discovery projection at level 01.
7. Only after the vertical slice passes, scale to the corpus.

## First acceptance test

Starting from one concept in level 01, a reviewer must be able to:

1. compare its interpretation across selected worldviews;
2. select one paper/series argument;
3. see its ordered, load-bearing spine;
4. open its governed atom ledger;
5. inspect why one selected atom has its standing;
6. open the complete atom dossier;
7. follow every status to a receipt or human ruling;
8. return to the top without losing the original selection.

The test fails if any page invents a new identity, silently changes a status,
loses the selection context, or presents a bridge as verified because an
adjacent formal theorem compiled.

