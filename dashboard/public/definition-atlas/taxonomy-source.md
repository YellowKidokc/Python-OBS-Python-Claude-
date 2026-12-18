# Faith Through Physics Pill Category Taxonomy

Date: 2026-07-27

Purpose: define what belongs inside website pills, what each pill means, and how strict the review must be before a pill can influence claims, proofs, topbar controls, or downstream API calls.

## Core Thesis

A pill is not decoration.

A pill is a visible handle for a structured object.

Markdown stores the beacon. JSON transfers the object. HTML renders the pill. The graph decides whether the pill can propagate.

## Pill Category Overview

| Category | What It Captures | Typical Color | Can Propagate? |
|---|---|---:|---|
| Term / Definition | A named concept used by the page | gold | No, by itself |
| Claim | A sentence-level assertion | red/gold by status | Only if supported |
| Evidence | A source, observation, proof, citation, test, or data support | teal | Only through a matched claim |
| MTL / Equation | A math object plus translation | blue | Only if linked to a claim/proof |
| Physics Event | A physical process or mechanism | blue | Sometimes |
| Isomorphism | A formal cross-domain structural match | purple | Yes, if grade is strong |
| Analogy / Metaphor | A weaker comparison or teaching bridge | gray/purple | No |
| Trinity Pattern | A triadic structure requiring theological review | gold/purple | Only after orthodoxy check |
| Axiom | A root premise or canonical foundation | gold | Yes, if canonical |
| Law Mapping | Link to one of the Ten Laws or framework laws | orange | Depends on grade |
| Operator | A transformation, function, moral/physical operator | teal/blue | Depends on formal support |
| Falsification / Kill Condition | What would break the claim | red | Blocks or downgrades |
| Audit | Right / overstated / wrong review output | red/yellow/green | Controls status |
| Source Atom | Link back to the atoms repo node | teal | Metadata only |
| Media | Audio, debate, deep dive, critique | neutral | No |
| Reviewer State | AI/human/status/provenance | neutral | No |

## Category Details

### 1. Term / Definition Pill

Use when the page introduces a concept the reader must understand.

Stores:

- `id`
- `label`
- `definition`
- `plainMeaning`
- `technicalMeaning`
- `domain`
- `risk`
- `source`

HTML behavior:

- appears as a term pill
- opens a front/back card
- may link to glossary

Do not let a definition pill act as evidence. A definition explains a claim; it does not prove the claim.

### 2. Claim Pill

Use for sentence-level assertions.

Stores:

- exact sentence
- formal restatement
- status: `draft`, `partial`, `verified`, `falsified`, `deprecated`
- weight
- confidence
- risk
- proof IDs
- kill condition

HTML behavior:

- wraps the exact sentence
- opens proof/audit context
- can show green/yellow/red status

Propagation rule:

- no proof link: cannot propagate
- mismatched proof: red
- weak proof: yellow
- matched support: green

### 3. Evidence Pill

Use for anything offered as support.

Stores:

- source
- evidence type
- linked claim IDs
- summary
- evidence weight
- limitations
- citation or atom reference

Evidence types:

- formal derivation
- empirical study
- citation
- historical source
- dataset
- simulation
- theological text
- logical argument
- expert review
- contradiction / counterevidence

HTML behavior:

- appears in proof drawer or evidence panel
- connects to claim spans only after match gate

### 4. MTL / Equation Pill

Use for equations and Math Translation Layer objects.

Stores:

- equation
- word equation
- structural insight
- plain sentence
- symbol table
- influence/failure behavior
- linked claim IDs

Formats:

- `inline`: short equation, one sentence
- `box`: equation where structure matters

HTML behavior:

- renders inline MTL or full MTL box
- appears in MTL topbar/panel

Review rule:

An equation pill cannot prove a claim unless it is linked to proof/evidence and its assumptions are stated.

### 5. Physics Event Pill

Use for physical processes or mechanisms.

Examples:

- symmetry breaking
- decoherence
- entropy increase
- phase transition
- conservation
- measurement
- resonance
- feedback control
- irreversibility
- selection pressure
- tunneling

Stores:

- process name
- governing equation if known
- domain
- observable markers
- boundary conditions
- linked claims
- possible theological bridge

HTML behavior:

- visible process pill
- can feed isomorphism detection

Propagation rule:

A physics event does not propagate into theology by itself. It needs a bridge grade.

### 6. Isomorphism Pill

Use only when two domains share a formal structure, not merely a vibe.

Stores:

- source domain
- target domain
- mapped variables
- preserved structure
- broken structure
- edge grade
- proof status
- kill condition

Grades:

- `structural_identity`: same structure, strong propagation
- `structural_isomorphism`: formal mapping, propagates with caution
- `structural_analogy`: suggestive, no propagation
- `metaphorical`: illustrative only
- `mismatch`: red stop
- `contradiction`: red stop

HTML behavior:

- can draw green/yellow/red edge
- can appear as a bridge card

Strict rule:

Never call metaphor isomorphism.

### 7. Analogy / Metaphor Pill

Use for teaching comparisons.

Stores:

- analogy
- source domain
- target domain
- what maps
- what does not map
- risk

HTML behavior:

- can help readers
- should be visually weaker than isomorphism

Propagation rule:

Does not propagate. It teaches; it does not prove.

### 8. Trinity Pattern Pill

Use for triadic structures that may connect to theology.

Stores:

- triad members
- unity claim
- distinction claim
- relation claim
- orthodoxy risk
- source text
- reviewer notes

Possible checks:

- avoids modalism
- avoids tritheism
- avoids collapsing persons into functions
- avoids claiming physics proves the Trinity
- distinguishes analogy from doctrine

HTML behavior:

- opens a theological review card
- should show risk/status clearly

Propagation rule:

High risk. Default yellow or needs-human unless formally reviewed.

### 9. Axiom Pill

Use for root premises and canonical foundations.

Stores:

- axiom ID
- statement
- domain
- dependencies
- downstream claims
- falsification status

HTML behavior:

- shows source foundation
- links to atoms repo if available

Propagation rule:

Canonical axioms can propagate. Draft axioms cannot.

### 10. Law Mapping Pill

Use for mapping a section to the Ten Laws or framework laws.

Stores:

- law ID
- law label
- match score
- reason
- linked claims
- bridge grade

HTML behavior:

- topbar law/domain indicator
- section badge

Review rule:

High score is not proof. It is classification unless connected to evidence.

### 11. Operator Pill

Use for transformations and functions.

Examples:

- grace operator
- justice/mercy operator
- entropy operator
- feedback operator
- alignment operator

Stores:

- input
- output
- equation/function
- boundary behavior
- linked claim IDs
- evidence/proof IDs

Propagation rule:

Formal operators require formal proof or should remain draft/partial.

### 12. Falsification / Kill Condition Pill

Use for anything that would break a claim.

Stores:

- target claim ID
- kill condition
- test type
- severity
- current status

HTML behavior:

- red/yellow warning
- audit panel
- proof drawer warning

Propagation rule:

Open kill conditions do not block draft claims. They block verified status until resolved.

### 13. Audit Pill

Use for adversarial review.

Kinds:

- `right`
- `overstated`
- `wrong`

Stores:

- claim ID or section ID
- severity
- explanation
- suggested revision

HTML behavior:

- audit panel
- claim badges

Propagation rule:

`wrong` blocks propagation. `overstated` downgrades status. `right` can support but does not prove by itself.

### 14. Source Atom Pill

Use for traceability to the atoms repo.

Stores:

- `nodeID`
- `claimID`
- atom path
- stage
- status
- source file

HTML behavior:

- source badge
- graph link

Propagation rule:

Metadata only. It tells where truth came from; it does not itself prove truth.

### 15. Media Pill

Use for audio/media availability.

Stores:

- read-aloud URL
- debate URL
- deep dive URL
- critique URL
- transcript

HTML behavior:

- audio dock slots

Propagation rule:

Never propagates.

### 16. Reviewer State Pill

Use to track who or what reviewed the object.

Stores:

- reviewer
- model/human
- date
- status
- notes
- confidence

HTML behavior:

- review badge or hidden metadata

Propagation rule:

Reviewer confidence can guide attention, but does not prove the claim.

## Markdown Command Examples

```markdown
::physics_event{id="PHYS-E001" process="symmetry-breaking" domain="physics" weight="0.7"}
The system begins in a more symmetric state and moves into a broken state.
```

```markdown
::isomorphism{id="ISO-001" from="physics:symmetry-breaking" to="theology:fall" grade="structural_analogy" propagates="false"}
The mapping is suggestive but does not yet prove structural identity.
```

```markdown
::trinity_pattern{id="TRI-001" status="needs-human" risk="high"}
One source, three relations, no collapse into sameness.
```

```markdown
::term{id="coherence" tone="gold" domain="framework"}
Coherence means ordered integrity across a system.
```

## Pill Review Questions

For every pill, ask:

1. What kind of object is this?
2. Is it definition, claim, evidence, equation, bridge, audit, or source?
3. What sentence or source does it anchor to?
4. What claim does it support or modify?
5. What is its weight?
6. What is its risk if wrong?
7. Can it propagate downstream?
8. What would falsify it?
9. Should it be visible to readers or hidden as metadata?
10. What does HTML need to render from it?

## Golden Rule

The pill should make hidden structure visible without pretending weak structure is strong.

If the pill cannot say what it is, what it links to, and whether it propagates, it is not ready.
