;(()=>{const module={exports:{}};
const types = [
  "Term/Definition",
  "Operator",
  "Claim",
  "Evidence",
  "MTL/Equation",
  "Physics Event",
  "Isomorphism",
  "Analogy/Metaphor",
  "Trinity Pattern",
  "Axiom",
  "Law Mapping",
  "Falsification/Kill Condition",
  "Audit",
  "Source Atom",
  "Media",
  "Reviewer State",
  "Convergence (CON)",
  "Series",
];
const fields = [
  "",
  "symbol inputs outputs",
  "premises",
  "method",
  "equation units",
  "event_date",
  "mapping",
  "limits",
  "pattern",
  "assumptions",
  "laws",
  "kill_condition",
  "verdict",
  "locator",
  "media_url",
  "reviewer review_date verdict",
  "converging_domains what_converges independence_evidence witnesses grade kill_condition linked_isomorphisms",
  "scope papers support mappings fractures consilience definitions round_trip",
];
const language = " { lemma: null, strongs: null, translit: null, gloss: null }";
function template(type, id, label) {
  const extra =
    type === types[0]
      ? "def-type: atomic\ntags: []\ngreek:" + language + "\nhebrew:" + language + "\nlxx_bridge:\n"
      : (fields[types.indexOf(type)] || "")
          .split(" ")
          .filter(Boolean)
          .map((k) => k + ":\n")
          .join("");
  return (
    "---\nid: " +
    JSON.stringify(id) +
    "\ntype: " +
    JSON.stringify(type) +
    "\nlabel: " +
    JSON.stringify(label) +
    "\naliases: []\ncontext_needed: []\ndefinition:\nplain_meaning:\ntechnical_meaning:\ndomain:\nrisk:\nsource:\nstatus: draft\n" +
    extra +
    "---\n\n# " +
    label +
    "\n"
  );
}
const list = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const norm = (x) => String(x).normalize().trim().toLowerCase();
function names(m) {
  return [
    ...new Set(
      [m.label, ...list(m.aliases), m.greek?.lemma, m.hebrew?.lemma]
        .filter((x) => typeof x === "string" && x.trim())
        .map(norm),
    ),
  ];
}
function resolveTerm(objects, key) {
  const found = objects.filter((o) => names(o.m).includes(norm(key)));
  const terms = found.filter((o) =>
    ["term/definition", "definition", "term"].includes(norm(o.m.type)),
  );
  const matches = terms.length ? terms : found;
  const exact = matches.filter((o) => norm(o.m.label) === norm(key));
  return exact.length === 1
    ? exact[0]
    : matches.length === 1
      ? matches[0]
      : null;
}
const books =
  "Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation".split(
    "|",
  );
const series = (m) =>
  m.series ||
  (String(m.id || m.document_id || "").split(".")[1] &&
    String(m.id || m.document_id).split(".")[0]);
function inside(o, scope, paper) {
  switch (scope) {
    case "Paper":
      return o.path === paper.path;
    case "Series":
      return !!series(paper.m) && series(o.m) === series(paper.m);
    case "Scripture":
      return (
        !!o.m.book ||
        o.m.type === "Scripture" ||
        o.path.startsWith("Scripture/")
      );
    default:
      return true;
  }
}
function rank(arr, key) {
  let i = arr.map(norm).indexOf(norm(key));
  return i < 0 ? undefined : i;
}
function orderBy(mode) {
  function keys({ o: { m, path, file } }) {
    switch (mode) {
      case "Scripture":
        return [rank(books, m.book), m.chapter, m.verse, path];
      case "Chronological":
        return [
          m.date ||
            m.created ||
            (file?.stat?.ctime
              ? new Date(file.stat.ctime).toISOString()
              : null),
          path,
        ];
      case "Role":
        return [
          rank(
            ["term/definition", "claim", "evidence", "objection"],
            String(m.role || m.type).replace(
              /^definition$/i,
              "Term/Definition",
            ),
          ),
          path,
        ];
      default:
        return [
          series(m),
          m.position ?? String(m.id || m.document_id || "").split(".")[1],
          path,
        ];
    }
  }
  return (a, b) => {
    const right = keys(b);
    for (const [i, x] of keys(a).entries()) {
      const y = right[i];
      const c =
        x == null || y == null
          ? Number(x == null) - Number(y == null)
          : String(x).localeCompare(String(y), "en", { numeric: true });
      if (c) return c;
    }
    return a.line - b.line;
  };
}
function scanner(term, window) {
  const flagged = list(term.context_needed).map(norm);
  const patterns = names(term).map((name) => [
    new RegExp(
      "(?<![\\p{L}\\p{N}\\p{M}_])" +
        name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
        "(?![\\p{L}\\p{N}\\p{M}_])",
      "iu",
    ),
    flagged.includes(name),
  ]);
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  return (o, text) => {
    const rows = [];
    const start = text.match(/^---\r?\n[\s\S]*?^---[ \t]*(?:\r?\n|$)/m);
    const cursor = start?.index === 0 ? start[0].length : 0;
    let line = text.slice(0, cursor).split("\n").length;
    for (const p of text.slice(cursor).split(/(\r?\n[ \t]*\r?\n)/)) {
      const parts =
        window === "Paragraph"
          ? [{ segment: p, index: 0 }]
          : Array.from(segmenter.segment(p));
      const n = Number(window) || 0;
      parts.forEach(({ segment, index }, i) => {
        const matches = patterns
          .map(([re, check]) => ({
            match: re.exec(segment.normalize()),
            check,
          }))
          .filter((x) => x.match);
        if (!matches.length) return;
        const pos = index + Math.min(...matches.map((x) => x.match.index));
        const matchLine = line + p.slice(0, pos).split("\n").length - 1;
        rows.push({
          o,
          line: matchLine,
          check: matches.some((x) => x.check),
          text: parts
            .slice(Math.max(0, i - n), i + n + 1)
            .map((x) => x.segment)
            .join("")
            .trim(),
        });
      });
      line += p.split("\n").length - 1;
    }
    return rows;
  };
}
const A = "<!-- refs:start -->",
  B = "<!-- refs:end -->";
function update(old, body, id) {
  const owner = "<!-- atlas:" + id + " -->";
  if (body.includes(A) || body.includes(B))
    throw Error("Reserved markers in excerpt");
  const block = A + "\n" + owner + "\n" + body + "\n" + B;
  if (!old) return block + "\n";
  const a = old.indexOf(A),
    b = old.indexOf(B);
  if (
    a < 0 ||
    b < a ||
    old.split(A).length !== 2 ||
    old.split(B).length !== 2 ||
    !old
      .slice(a + A.length, b)
      .trimStart()
      .startsWith(owner)
  )
    throw Error("Unmanaged, conflicting or damaged reading note");
  return old.slice(0, a) + block + old.slice(b + B.length);
}
function render(rows, themes) {
  const groups = new Map();
  rows.forEach((r, i) => {
    const group = r.check
      ? "Check sense"
      : themes
        ? "Suggested theme · " + themes[i]
        : "References";
    if (!groups.has(group)) groups.set(group, []);
    groups
      .get(group)
      .push(
        "[[" +
          r.o.path.replace(/\.md$/, "") +
          "|" +
          r.o.file.basename +
          " · L" +
          r.line +
          "]]\n\n    " +
          r.text.replace(/\n/g, "\n    "),
      );
  });
  return (
    [...groups]
      .map(([k, v]) => "## " + k + "\n\n" + v.join("\n\n"))
      .join("\n\n") || "No matches in this scope."
  );
}
module.exports = {
  types,
  template,
  list,
  names,
  resolveTerm,
  inside,
  series,
  scanner,
  orderBy,
  update,
  render,
};

window.fisObsidian=module.exports;})();
