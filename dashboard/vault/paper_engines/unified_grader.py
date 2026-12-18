"""Unified, reproducible paper intelligence runner.

This module turns a folder of papers into one JSON corpus record, one Excel
workbook, and one reusable HTML report per paper.  Deterministic measurements,
truth-engine judgments, and API/model judgments remain separate so a reader can
see where they agree without pretending they are the same kind of evidence.

The optional legacy engine is discovered with ``--engine-root``.  When present,
its L1-L7 fields are preserved verbatim and its detailed truth records are
included as row-level tables.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import math
import re
import statistics
import sys
from collections import Counter
from dataclasses import asdict, is_dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable

try:
    import openpyxl
    from openpyxl.formatting.rule import CellIsRule
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter
except ImportError as exc:  # pragma: no cover
    raise SystemExit("openpyxl is required: pip install openpyxl") from exc


SCHEMA_VERSION = "academic-paper-grader-0.2.0"
WORD_RE = re.compile(r"[A-Za-z]+(?:['’-][A-Za-z]+)*")
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"'“‘(])")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*$", re.MULTILINE)
URL_RE = re.compile(r"https?://\S+", re.I)
CITATION_RE = re.compile(r"\[[0-9,;\-– ]+\]|\([A-Z][A-Za-z-]+(?: et al\.)?,? \d{4}[a-z]?\)")
MARKDOWN_LINK_RE = re.compile(r"\[[^\]\n]+\]\((https?://[^)]+)\)", re.I)
FOOTNOTE_RE = re.compile(r"\[\^[A-Za-z0-9_-]+\]")
DOI_RE = re.compile(r"\b10\.\d{4,9}/[-._;()/:A-Z0-9]+\b", re.I)
EQUATION_RE = re.compile(r"\$\$.*?\$\$|\$[^$\n]+\$|\\\[.*?\\\]", re.S)

HEDGES = {"may", "might", "could", "possibly", "perhaps", "likely", "appears", "suggests", "approximately"}
MODALS = {"can", "could", "may", "might", "must", "shall", "should", "will", "would"}
TRANSITIONS = {"however", "therefore", "furthermore", "moreover", "nevertheless", "consequently", "instead", "finally", "first", "second"}
FUNCTION_WORDS = {"the", "a", "an", "and", "or", "but", "if", "to", "of", "in", "on", "for", "with", "by", "from", "that", "this", "it", "is", "are", "was", "were", "be", "been", "being"}
CLAIM_CUES = re.compile(r"\b(?:therefore|thus|hence|demonstrat(?:e|es|ed)|show(?:s|ed)?|proves?|implies?|entails?|causes?|is|are|must|cannot)\b", re.I)
EVIDENCE_CUES = re.compile(r"\b(?:according to|data|evidence|study|experiment|survey|measured|observed|reported|table|figure|doi|isbn)\b", re.I)
COUNTER_CUES = re.compile(r"\b(?:however|objection|counterargument|alternatively|critics?|limitation|although|yet|on the other hand)\b", re.I)
METHOD_CUES = re.compile(r"\b(?:method|procedure|dataset|sample|protocol|analysis|regression|model|calculated|equation|algorithm|replicat)\w*\b", re.I)
BOUNDARY_CUES = re.compile(r"\b(?:does not|do not claim|not claim|limited to|outside the scope|cannot establish|assumption|conditional on|if true)\b", re.I)

RUBRIC_DIMENSIONS = (
    ("Thesis and scope", 0.14), ("Argument integrity", 0.18),
    ("Evidence and source discipline", 0.18), ("Counterargument coverage", 0.10),
    ("Method and reproducibility", 0.12), ("Boundary discipline", 0.10),
    ("Structure and navigation", 0.09), ("Clarity and readability", 0.09),
)


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def paper_id(path: Path) -> str:
    return "P-" + sha256_file(path)[:16]


def read_text(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="ignore")
    if path.suffix.lower() in {".html", ".htm"}:
        text = re.sub(r"<script\b.*?</script>|<style\b.*?</style>", " ", text, flags=re.I | re.S)
        text = re.sub(r"<[^>]+>", " ", text)
        text = html.unescape(text)
    return re.sub(r"\r\n?", "\n", text)


def words(text: str) -> list[str]:
    return [m.group(0).lower().replace("’", "'") for m in WORD_RE.finditer(text)]


def sentences(text: str) -> list[str]:
    clean = re.sub(r"```.*?```", " ", text, flags=re.S)
    clean = re.sub(r"^#{1,6}\s+.*$", " ", clean, flags=re.M)
    return [s.strip() for s in SENTENCE_RE.split(re.sub(r"\s+", " ", clean)) if len(words(s)) >= 2]


def syllables(word: str) -> int:
    w = re.sub(r"[^a-z]", "", word.lower())
    if not w:
        return 0
    groups = re.findall(r"[aeiouy]+", w)
    count = len(groups)
    if w.endswith("e") and not w.endswith(("le", "ye")) and count > 1:
        count -= 1
    return max(1, count)


def safe_div(a: float, b: float) -> float:
    return a / b if b else 0.0


def quantile(values: list[float], q: float) -> float:
    if not values:
        return 0.0
    values = sorted(values)
    pos = (len(values) - 1) * q
    lo, hi = math.floor(pos), math.ceil(pos)
    if lo == hi:
        return float(values[lo])
    return values[lo] * (hi - pos) + values[hi] * (pos - lo)


def distribution(prefix: str, values: list[float]) -> dict[str, float]:
    if not values:
        return {f"{prefix}_{k}": 0.0 for k in ("min", "q25", "median", "mean", "q75", "max", "stdev", "cv")}
    mean = statistics.fmean(values)
    stdev = statistics.pstdev(values) if len(values) > 1 else 0.0
    return {
        f"{prefix}_min": min(values), f"{prefix}_q25": quantile(values, .25),
        f"{prefix}_median": statistics.median(values), f"{prefix}_mean": mean,
        f"{prefix}_q75": quantile(values, .75), f"{prefix}_max": max(values),
        f"{prefix}_stdev": stdev, f"{prefix}_cv": safe_div(stdev, mean),
    }


def deterministic_metrics(text: str) -> tuple[dict[str, Any], list[dict[str, Any]], list[dict[str, Any]]]:
    ws, ss = words(text), sentences(text)
    freq = Counter(ws)
    n, v = len(ws), len(freq)
    sentence_rows: list[dict[str, Any]] = []
    for index, sentence in enumerate(ss, 1):
        sw = words(sentence)
        lower = sentence.lower()
        sentence_rows.append({
            "sentence_index": index, "text": sentence, "word_count": len(sw),
            "character_count": len(sentence), "syllable_count": sum(syllables(w) for w in sw),
            "comma_count": sentence.count(","), "semicolon_count": sentence.count(";"),
            "colon_count": sentence.count(":"), "dash_count": len(re.findall(r"—|--", sentence)),
            "parenthetical_count": sentence.count("("), "question": int(sentence.endswith("?")),
            "exclamation": int(sentence.endswith("!")), "hedge_count": sum(w in HEDGES for w in sw),
            "modal_count": sum(w in MODALS for w in sw),
            "transition_opening": int(bool(sw and sw[0] in TRANSITIONS)),
            "passive_candidate": int(bool(re.search(r"\b(?:is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?\w+(?:ed|en)\b", lower))),
            "subordinate_marker_count": len(re.findall(r"\b(?:although|because|while|whereas|since|unless|when|which|who|that)\b", lower)),
        })
    headings = [(len(m.group(1)), m.group(2).strip(), m.start()) for m in HEADING_RE.finditer(text)]
    section_rows: list[dict[str, Any]] = []
    for i, (level, title, start) in enumerate(headings):
        end = headings[i + 1][2] if i + 1 < len(headings) else len(text)
        body = text[start:end]
        section_rows.append({"section_index": i + 1, "heading_level": level, "heading": title,
                             "word_count": len(words(body)), "sentence_count": len(sentences(body)),
                             "character_count": len(body)})
    slens = [r["word_count"] for r in sentence_rows]
    plens = [len(words(p)) for p in re.split(r"\n\s*\n", text) if words(p)]
    chars = [len(w) for w in ws]
    total_syllables = sum(syllables(w) for w in ws)
    complex_words = sum(syllables(w) >= 3 for w in ws)
    difficult_pct = 100 * safe_div(complex_words, n)
    metrics: dict[str, Any] = {
        "characters": len(text), "characters_no_space": len(re.sub(r"\s", "", text)),
        "words": n, "unique_words": v, "sentences": len(ss), "paragraphs": len(plens),
        "headings": len(headings), "sections": len(section_rows), "syllables": total_syllables,
        "type_token_ratio": safe_div(v, n), "root_ttr": safe_div(v, math.sqrt(n)),
        "corrected_ttr": safe_div(v, math.sqrt(2 * n)),
        "guiraud_r": safe_div(v, math.sqrt(n)),
        "herdan_c": safe_div(math.log(v), math.log(n)) if n > 1 and v > 1 else 0,
        "maas_a2": safe_div(math.log(n) - math.log(v), math.log(n) ** 2) if n > 1 and v else 0,
        "hapax_count": sum(c == 1 for c in freq.values()), "hapax_ratio": safe_div(sum(c == 1 for c in freq.values()), v),
        "dislegomena_count": sum(c == 2 for c in freq.values()),
        "function_word_ratio": safe_div(sum(w in FUNCTION_WORDS for w in ws), n),
        "long_word_ratio": safe_div(sum(len(w) >= 7 for w in ws), n),
        "complex_word_ratio": safe_div(complex_words, n),
        "numeral_count": len(re.findall(r"\b\d+(?:\.\d+)?%?\b", text)),
        "url_count": len(URL_RE.findall(text)), "citation_marker_count": len(CITATION_RE.findall(text)),
        "equation_count": len(EQUATION_RE.findall(text)), "blockquote_count": len(re.findall(r"^>\s", text, re.M)),
        "list_item_count": len(re.findall(r"^\s*(?:[-*+] |\d+[.)] )", text, re.M)),
        "hedges": sum(w in HEDGES for w in ws), "modals": sum(w in MODALS for w in ws),
        "transitions": sum(w in TRANSITIONS for w in ws),
        "questions": sum(r["question"] for r in sentence_rows), "exclamations": sum(r["exclamation"] for r in sentence_rows),
        "passive_candidate_sentences": sum(r["passive_candidate"] for r in sentence_rows),
        "passive_candidate_ratio": safe_div(sum(r["passive_candidate"] for r in sentence_rows), len(ss)),
        "flesch_reading_ease": 206.835 - 1.015 * safe_div(n, len(ss)) - 84.6 * safe_div(total_syllables, n),
        "flesch_kincaid_grade": .39 * safe_div(n, len(ss)) + 11.8 * safe_div(total_syllables, n) - 15.59,
        "gunning_fog": .4 * (safe_div(n, len(ss)) + difficult_pct),
        "coleman_liau": .0588 * (100 * safe_div(sum(chars), n)) - .296 * (100 * safe_div(len(ss), n)) - 15.8,
        "automated_readability_index": 4.71 * safe_div(sum(chars), n) + .5 * safe_div(n, len(ss)) - 21.43,
        "reading_time_minutes_200wpm": safe_div(n, 200),
    }
    metrics.update(distribution("sentence_words", slens))
    metrics.update(distribution("paragraph_words", plens))
    metrics.update(distribution("word_characters", chars))
    return metrics, sentence_rows, section_rows


def academic_review(text: str, metrics: dict[str, Any], sentence_rows: list[dict[str, Any]],
                    section_rows: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    """Build an explainable review layer without claiming to verify truth.

    Scores are triage judgments derived from visible indicators. They are kept
    separate from raw measurements and may be replaced by a reviewer in Excel.
    """
    claim_rows: list[dict[str, Any]] = []
    for row in sentence_rows:
        sentence = row["text"]
        if not CLAIM_CUES.search(sentence) or sentence.endswith("?"):
            continue
        claim_rows.append({
            "claim_id": f"C{len(claim_rows) + 1:04d}", "sentence_index": row["sentence_index"],
            "claim_text": sentence, "claim_type": "candidate",
            "has_inline_citation": int(bool(CITATION_RE.search(sentence) or URL_RE.search(sentence) or FOOTNOTE_RE.search(sentence) or DOI_RE.search(sentence))),
            "has_evidence_cue": int(bool(EVIDENCE_CUES.search(sentence))),
            "has_boundary_cue": int(bool(BOUNDARY_CUES.search(sentence))),
            "review_status": "Needs human classification", "reviewer_notes": "",
        })

    source_rows: list[dict[str, Any]] = []
    seen_sources: set[str] = set()
    for kind, pattern in (("URL", URL_RE), ("Citation marker", CITATION_RE), ("Footnote marker", FOOTNOTE_RE), ("DOI", DOI_RE)):
        for match in pattern.finditer(text):
            value = match.group(0).rstrip(".,;)")
            if value in seen_sources:
                continue
            seen_sources.add(value)
            source_rows.append({
                "source_id": f"S{len(source_rows) + 1:04d}", "source_type": kind,
                "source_text": value, "location_character": match.start(),
                "verification_status": "Not checked", "primary_source": "Unknown",
                "supports_claim_ids": "", "reviewer_notes": "",
            })

    words_n = max(1, int(metrics.get("words", 0)))
    claims_n = len(claim_rows)
    cited_claims = sum(x["has_inline_citation"] for x in claim_rows)
    evidence_claims = sum(x["has_evidence_cue"] for x in claim_rows)
    bounded_claims = sum(x["has_boundary_cue"] for x in claim_rows)
    counter_hits = len(COUNTER_CUES.findall(text))
    method_hits = len(METHOD_CUES.findall(text))
    h1 = sum(x["heading_level"] == 1 for x in section_rows)
    h2 = sum(x["heading_level"] == 2 for x in section_rows)
    avg_sentence = float(metrics.get("sentence_words_mean", 0))
    long_sentence_share = safe_div(sum(x["word_count"] > 35 for x in sentence_rows), len(sentence_rows))

    def clamp(value: float) -> float:
        return round(max(0.0, min(100.0, value)), 1)

    scores = {
        "Thesis and scope": clamp(35 + (30 if h1 == 1 else 10 if h1 else 0) + min(25, 1000 / words_n * 25) + min(10, bounded_claims * 3)),
        "Argument integrity": clamp(35 + min(30, claims_n * 2) + min(20, evidence_claims * 4) + min(15, metrics.get("transitions", 0))),
        "Evidence and source discipline": clamp(20 + min(35, len(source_rows) * 4) + 45 * safe_div(cited_claims, max(1, claims_n))),
        "Counterargument coverage": clamp(20 + min(65, counter_hits * 9) + min(15, bounded_claims * 3)),
        "Method and reproducibility": clamp(20 + min(55, method_hits * 5) + min(25, metrics.get("equation_count", 0) * 5)),
        "Boundary discipline": clamp(25 + min(60, bounded_claims * 8) + min(15, metrics.get("hedges", 0))),
        "Structure and navigation": clamp(25 + min(45, len(section_rows) * 6) + (20 if h2 >= 2 else h2 * 8) + (10 if metrics.get("list_item_count", 0) else 0)),
        "Clarity and readability": clamp(100 - max(0, avg_sentence - 18) * 2.2 - long_sentence_share * 45 - metrics.get("passive_candidate_ratio", 0) * 20),
    }
    bases = {
        "Thesis and scope": "Heading structure, paper length, and explicit boundary language",
        "Argument integrity": "Claim candidates, evidence cues, and logical transitions",
        "Evidence and source discipline": "Citation markers, URLs, and cited claim candidates",
        "Counterargument coverage": "Objection, alternative, limitation, and contrast cues",
        "Method and reproducibility": "Method, data, model, procedure, and equation cues",
        "Boundary discipline": "Explicit limits, assumptions, and conditional wording",
        "Structure and navigation": "Headings, sections, and list structure",
        "Clarity and readability": "Sentence length, long-sentence share, and passive candidates",
    }
    rubric_rows = [{"dimension": name, "weight": weight, "automated_score": scores[name],
                    "evidence_basis": bases[name], "reviewer_score": "", "reviewer_rationale": ""}
                   for name, weight in RUBRIC_DIMENSIONS]

    findings: list[dict[str, Any]] = []
    def finding(severity: str, category: str, issue: str, evidence: str, action: str) -> None:
        findings.append({"finding_id": f"F{len(findings) + 1:04d}", "severity": severity,
                         "category": category, "issue": issue, "evidence": evidence,
                         "recommended_action": action, "status": "Open", "owner": "", "reviewer_notes": ""})
    if words_n < 1000:
        finding("Major", "Scope", "Paper may be too short for a full academic argument", f"{words_n} words", "Confirm genre or expand the argument, evidence, and objections")
    if claims_n and cited_claims / claims_n < .25:
        finding("Major", "Sources", "Most claim candidates have no inline citation", f"{cited_claims} of {claims_n} candidates cited", "Map important claims to verified primary or scholarly sources")
    if len(source_rows) == 0:
        finding("Critical", "Sources", "No citation markers or URLs were detected", "0 detected sources", "Add a source registry and claim-to-source links before release")
    if counter_hits < 2:
        finding("Major", "Counterarguments", "Rival accounts or objections are thin", f"{counter_hits} counterargument cues", "State the strongest fair rival and show what would distinguish it")
    if bounded_claims == 0:
        finding("Major", "Boundaries", "No explicit claim boundary was detected", "0 bounded claim candidates", "Add assumptions, limits, and what the paper does not establish")
    if long_sentence_share > .20:
        finding("Moderate", "Clarity", "Long sentences may obscure the argument", f"{long_sentence_share:.0%} exceed 35 words", "Split the longest argumentative sentences and preserve their logical links")

    maturity = {
        "formal_maturity": clamp(20 + min(80, metrics.get("equation_count", 0) * 8 + method_hits * 3)),
        "empirical_maturity": clamp(15 + min(85, evidence_claims * 7 + len(source_rows) * 3)),
        "source_maturity": scores["Evidence and source discipline"],
        "bridge_maturity": scores["Boundary discipline"],
        "review_maturity": clamp(100 - sum(20 if x["severity"] == "Critical" else 10 if x["severity"] == "Major" else 4 for x in findings)),
        "publication_standing": "Hold" if any(x["severity"] in {"Critical", "Major"} for x in findings) else "Review",
    }
    return rubric_rows, findings, claim_rows, source_rows, maturity


def load_legacy(engine_root: Path | None):
    if not engine_root:
        return None, None
    for child in ("00_ORCHESTRATOR", "01_TEXT_ANALYTICS", "02_ACADEMIC_STANDARD", "03_THEOPHYSICS_METRICS", "04_OPENAI_7Q", "05_NLP_DEEP", "06_TRUTH_ENGINE", "07_KNOWLEDGE_GRAPHS"):
        sys.path.insert(0, str(engine_root / child))
    import run_pipeline  # type: ignore
    import truth_coherence_scanner  # type: ignore
    return run_pipeline, truth_coherence_scanner


def dataclass_dict(value: Any) -> dict[str, Any]:
    return asdict(value) if is_dataclass(value) else dict(value)


def _identity_values(payload: Any) -> set[str]:
    """Return explicit identity-field values; never infer identity from prose."""
    identity_keys = {"paper_id", "paper_code", "paper", "source_file", "source_filename", "source_path", "filename"}
    found: set[str] = set()
    if isinstance(payload, dict):
        for key, value in payload.items():
            if str(key).lower() in identity_keys and isinstance(value, (str, int)):
                found.add(str(value).lower())
            elif isinstance(value, (dict, list)):
                found.update(_identity_values(value))
    elif isinstance(payload, list):
        for value in payload:
            if isinstance(value, (dict, list)):
                found.update(_identity_values(value))
    return found


def api_json_records(paper: Path, api_root: Path | None = None) -> list[dict[str, Any]]:
    candidates = [paper.parent / "API", paper.parent / ".data" / "api", paper.parent / ".BACKSIDE" / "API"]
    if api_root:
        candidates.append(api_root)
    records: list[dict[str, Any]] = []
    seen: set[Path] = set()
    stem = paper.stem.lower()
    filename = paper.name.lower()
    code_match = re.match(r"([a-z]+\.\d+)", stem)
    paper_code = code_match.group(1) if code_match else stem
    for folder in candidates:
        if not folder.exists():
            continue
        iterator = folder.rglob("*.json") if api_root and folder == api_root else folder.glob("*.json")
        for path in sorted(iterator):
            resolved = path.resolve()
            if resolved in seen:
                continue
            name = path.name.lower()
            name_codes = set(re.findall(r"[a-z]+\.\d+", name))
            if name_codes and paper_code not in name_codes:
                continue
            direct_filename_match = stem in name or paper_code in name_codes
            try:
                payload = json.loads(path.read_text(encoding="utf-8"))
                ids = _identity_values(payload)
                identity_codes = set()
                for value in ids:
                    identity_codes.update(re.findall(r"[a-z]+\.\d+", value))
                direct_name_match = direct_filename_match
                explicit_field_match = any(
                    value in {stem, filename, paper_code}
                    or Path(value.replace("file://", "")).name.lower() in {stem, filename}
                    for value in ids
                )
                if not direct_name_match and len(identity_codes) > 1:
                    explicit_field_match = False
                if not direct_name_match and not explicit_field_match:
                    continue
                seen.add(resolved)
                records.append({"file": str(path), "sha256": sha256_file(path), "payload": payload})
            except Exception as exc:
                if direct_filename_match:
                    records.append({"file": str(path), "error": f"{type(exc).__name__}: {exc}"})
    return records


def flatten(prefix: str, value: Any, out: dict[str, Any]) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            flatten(f"{prefix}.{key}" if prefix else str(key), child, out)
    elif isinstance(value, list):
        out[prefix] = json.dumps(value, ensure_ascii=False)
    else:
        out[prefix] = value


def analyze(path: Path, legacy, truth_scanner, run_id: str, api_root: Path | None = None) -> dict[str, Any]:
    text = read_text(path)
    metrics, sentence_rows, section_rows = deterministic_metrics(text)
    rubric_rows, findings, claim_rows, source_rows, maturity = academic_review(text, metrics, sentence_rows, section_rows)
    pid = paper_id(path)
    record: dict[str, Any] = {
        "paper_id": pid, "source_path": str(path.resolve()), "source_sha256": sha256_file(path),
        "filename": path.name, "title": next((h["heading"] for h in section_rows if h["heading_level"] == 1), path.stem),
        "run_id": run_id, "analyzed_at": utc_now(), "schema_version": SCHEMA_VERSION,
        "deterministic": metrics, "sentences": sentence_rows, "sections": section_rows,
        "academic_rubric": rubric_rows, "academic_findings": findings,
        "claim_candidates": claim_rows, "source_registry": source_rows, "maturity_vector": maturity,
        "legacy": {}, "truth_document": {}, "truth_sentences": [], "truth_claims": [],
        "api_records": api_json_records(path, api_root), "layer_health": {},
    }
    if legacy:
        try:
            old = legacy.analyze_paper(str(path), run_openai=False, series_id="", run_id=run_id)
            record["legacy"] = {k: v for k, v in old.items() if not k.startswith("_")}
            record["layer_health"] = old.get("_layer_status", {})
        except Exception as exc:
            record["layer_health"]["legacy"] = f"error: {type(exc).__name__}: {exc}"
    if truth_scanner:
        try:
            doc, truth_sentences, truth_claims = truth_scanner.analyze_document(str(path), text, "file")
            record["truth_document"] = dataclass_dict(doc)
            record["truth_sentences"] = [dataclass_dict(x) for x in truth_sentences]
            record["truth_claims"] = [dataclass_dict(x) for x in truth_claims]
            record["layer_health"]["truth_detail"] = "ok"
        except Exception as exc:
            record["layer_health"]["truth_detail"] = f"error: {type(exc).__name__}: {exc}"
    return record


def failed_record(path: Path, run_id: str, exc: Exception) -> dict[str, Any]:
    """Preserve a paper-level failure without discarding the rest of a series."""
    source_hash = ""
    try:
        source_hash = sha256_file(path)
    except Exception:
        pass
    return {
        "paper_id": ("P-" + source_hash[:16]) if source_hash else "ERROR-" + hashlib.sha1(str(path).encode()).hexdigest()[:12],
        "source_path": str(path), "source_sha256": source_hash, "filename": path.name,
        "title": path.stem, "run_id": run_id, "analyzed_at": utc_now(),
        "schema_version": SCHEMA_VERSION, "deterministic": {}, "sentences": [],
        "sections": [], "academic_rubric": [], "academic_findings": [],
        "claim_candidates": [], "source_registry": [], "maturity_vector": {},
        "legacy": {}, "truth_document": {}, "truth_sentences": [],
        "truth_claims": [], "api_records": [],
        "layer_health": {"paper": f"fatal: {type(exc).__name__}: {exc}"},
    }


def cell_value(value: Any) -> Any:
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    return json.dumps(value, ensure_ascii=False, default=str)


PRIMARY = "233B50"
SECONDARY = "336B87"
PALE = "DCE6EC"
INPUT_FILL = "FFF2CC"
THIN_BLUE = Side(style="thin", color="9FB7C5")
WORKBOOK_FONT = "Helvetica Neue"


def add_sheet(wb, name: str, rows: list[dict[str, Any]], freeze: str = "B6") -> None:
    ws = wb.create_sheet(name[:31])
    ws.sheet_view.showGridLines = False
    ws.column_dimensions["A"].width = 2
    ws["B2"] = name
    ws["B2"].font = Font(name=WORKBOOK_FONT, size=14, bold=True, color=PRIMARY)
    ws["B3"] = name[:31]
    ws["B3"].font = Font(name=WORKBOOK_FONT, size=10, italic=True, color="66727A")
    if not rows:
        ws["B5"] = "No records"
        for cell in ws[2][1:6]:
            cell.border = Border(bottom=THIN_BLUE)
        return
    keys: list[str] = []
    for row in rows:
        for key in row:
            if key not in keys:
                keys.append(key)
    for col, key in enumerate(keys, 2):
        ws.cell(5, col, key)
    for row_num, row in enumerate(rows, 6):
        for col, key in enumerate(keys, 2):
            ws.cell(row_num, col, cell_value(row.get(key)))
    ws.freeze_panes = freeze
    ws.auto_filter.ref = f"B5:{get_column_letter(len(keys)+1)}{len(rows)+5}"
    ws["A5"] = "x"
    ws["A5"].font = Font(size=7, color="B8C5CC")
    for cell in ws[5][1:len(keys)+1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor=PRIMARY)
        cell.alignment = Alignment(horizontal="center", vertical="center")
    for i, key in enumerate(keys, 2):
        max_len = min(60, max(len(str(key)), *(len(str(r.get(key, ""))) for r in rows[:200])))
        ws.column_dimensions[get_column_letter(i)].width = max(10, max_len + 2)
    for cell in ws[2][1:len(keys)+1]:
        cell.border = Border(bottom=THIN_BLUE)
    for row in ws.iter_rows(min_row=6, min_col=2, max_col=len(keys)+1):
        for cell in row:
            cell.font = Font(name=WORKBOOK_FONT, size=10)
            cell.alignment = Alignment(vertical="center", wrap_text=False)
        ws.row_dimensions[row[0].row].height = 14


def metric_dictionary(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    definitions = {
        "passive_candidate_ratio": "Regex candidate rate, not a syntactic proof of passive voice.",
        "type_token_ratio": "Unique word types divided by tokens; strongly length-sensitive.",
        "root_ttr": "Unique types divided by square root of tokens.",
        "herdan_c": "log(types) / log(tokens), a length-adjusted lexical diversity measure.",
        "maas_a2": "Maas lexical diversity statistic; lower generally indicates more diversity.",
        "truth_score": "Truth-engine linguistic support score; not a measurement of metaphysical truth.",
        "coherence_score": "Truth-engine internal textual coherence score; not external validation.",
        "claim_count": "Truth-engine sentence-level claim candidates; not a consolidated authoritative claim inventory.",
    }
    keys = sorted({k for r in records for k in r["deterministic"]})
    return [{"metric": k, "family": "deterministic", "definition_or_limit": definitions.get(k, "Deterministic text statistic; interpret with source length and genre.")} for k in keys]


def write_workbook(records: list[dict[str, Any]], destination: Path) -> None:
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    wb._named_styles["Normal"].font = Font(name=WORKBOOK_FONT, size=10)
    wb.calculation.fullCalcOnLoad = True
    wb.calculation.calcMode = "autoNoTable"
    wb.calculation.iterate = True
    wb.calculation.iterateCount = 100
    wb.calculation.iterateDelta = .001

    dashboard = wb.create_sheet("Dashboard")
    dashboard.sheet_view.showGridLines = False
    dashboard.column_dimensions["A"].width = 2
    dashboard["B2"] = "Academic paper review"
    dashboard["B2"].font = Font(name=WORKBOOK_FONT, size=14, bold=True, color=PRIMARY)
    dashboard["B3"] = "Dashboard"
    dashboard["B3"].font = Font(name=WORKBOOK_FONT, size=10, italic=True, color="66727A")
    headers = ["Paper ID", "Title", "Words", "Claims", "Sources", "Open critical", "Open major",
               "Review readiness", "Release gate", "Formal", "Empirical", "Source", "Bridge", "Review"]
    for col, value in enumerate(headers, 2):
        cell = dashboard.cell(5, col, value)
        cell.fill = PatternFill("solid", fgColor=PRIMARY)
        cell.font = Font(name=WORKBOOK_FONT, size=10, bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center", vertical="center")
    dashboard["A5"] = "x"
    rubric_end = 5 + sum(len(r.get("academic_rubric", [])) for r in records)
    finding_end = 5 + sum(len(r.get("academic_findings", [])) for r in records)
    for row_num, record in enumerate(records, 6):
        maturity = record.get("maturity_vector", {})
        values = [record["paper_id"], record["title"], record["deterministic"].get("words"),
                  len(record.get("claim_candidates", [])), len(record.get("source_registry", []))]
        for col, value in enumerate(values, 2):
            dashboard.cell(row_num, col, value)
        dashboard.cell(row_num, 7, f'=COUNTIFS(Findings!$B$6:$B${finding_end},B{row_num},Findings!$E$6:$E${finding_end},"Critical",Findings!$J$6:$J${finding_end},"Open")')
        dashboard.cell(row_num, 8, f'=COUNTIFS(Findings!$B$6:$B${finding_end},B{row_num},Findings!$E$6:$E${finding_end},"Major",Findings!$J$6:$J${finding_end},"Open")')
        dashboard.cell(row_num, 9, f'=IFERROR(SUMIFS(Rubric!$K$6:$K${rubric_end},Rubric!$B$6:$B${rubric_end},B{row_num})/SUMIFS(Rubric!$E$6:$E${rubric_end},Rubric!$B$6:$B${rubric_end},B{row_num}),"n.a.")')
        dashboard.cell(row_num, 10, f'=IF(G{row_num}>0,"HOLD",IF(H{row_num}>0,"REVISE","REVIEW"))')
        for col, key in enumerate(("formal_maturity", "empirical_maturity", "source_maturity", "bridge_maturity", "review_maturity"), 11):
            dashboard.cell(row_num, col, maturity.get(key))
    dashboard.freeze_panes = "B6"
    dashboard.auto_filter.ref = f"B5:O{len(records)+5}"
    dashboard.column_dimensions["B"].width = 20
    dashboard.column_dimensions["C"].width = 42
    for col in range(4, 16):
        dashboard.column_dimensions[get_column_letter(col)].width = 14
    for row in dashboard.iter_rows(min_row=6, min_col=2, max_col=15):
        for cell in row:
            cell.font = Font(name=WORKBOOK_FONT, size=10)
            cell.alignment = Alignment(vertical="center")
        dashboard.row_dimensions[row[0].row].height = 14
    for cell in dashboard[2][1:15]:
        cell.border = Border(bottom=THIN_BLUE)
    dashboard.conditional_formatting.add(f"J6:J{len(records)+5}", CellIsRule(operator="equal", formula=['"HOLD"'], fill=PatternFill("solid", fgColor="F4CCCC")))
    dashboard.conditional_formatting.add(f"I6:I{len(records)+5}", CellIsRule(operator="lessThan", formula=[60], fill=PatternFill("solid", fgColor="FCE5CD")))

    rubric_rows = []
    for record in records:
        for row in record.get("academic_rubric", []):
            rubric_rows.append({"paper_id": record["paper_id"], "title": record["title"], **row})
    add_sheet(wb, "Rubric", rubric_rows)
    rubric = wb["Rubric"]
    rubric_headers = [c.value for c in rubric[5]]
    reviewer_score_col = rubric_headers.index("reviewer_score") + 1
    rationale_col = rubric_headers.index("reviewer_rationale") + 1
    automated_col = rubric_headers.index("automated_score") + 1
    weight_col = rubric_headers.index("weight") + 1
    final_col = len(rubric_headers) + 1
    weighted_col = final_col + 1
    rubric.cell(5, final_col, "final_dimension_score")
    rubric.cell(5, weighted_col, "weighted_score")
    for cell in (rubric.cell(5, final_col), rubric.cell(5, weighted_col)):
        cell.fill = PatternFill("solid", fgColor=PRIMARY); cell.font = Font(bold=True, color="FFFFFF")
    for row_num in range(6, len(rubric_rows) + 6):
        score_letter = get_column_letter(reviewer_score_col)
        rubric.cell(row_num, final_col, f'=IF({score_letter}{row_num}="",{get_column_letter(automated_col)}{row_num},{score_letter}{row_num})')
        rubric.cell(row_num, weighted_col, f'={get_column_letter(final_col)}{row_num}*{get_column_letter(weight_col)}{row_num}')
        rubric.cell(row_num, final_col).font = Font(name=WORKBOOK_FONT, size=10)
        rubric.cell(row_num, weighted_col).font = Font(name=WORKBOOK_FONT, size=10)
        rubric.cell(row_num, final_col).alignment = Alignment(vertical="center")
        rubric.cell(row_num, weighted_col).alignment = Alignment(vertical="center")
        rubric.cell(row_num, reviewer_score_col).fill = PatternFill("solid", fgColor=INPUT_FILL)
        rubric.cell(row_num, rationale_col).fill = PatternFill("solid", fgColor=INPUT_FILL)
    rubric.column_dimensions[get_column_letter(rationale_col)].width = 42
    rubric.column_dimensions[get_column_letter(final_col)].width = 20
    rubric.column_dimensions[get_column_letter(weighted_col)].width = 16

    finding_rows = [{"paper_id": r["paper_id"], "title": r["title"], **x}
                    for r in records for x in r.get("academic_findings", [])]
    add_sheet(wb, "Findings", finding_rows)
    claim_rows = [{"paper_id": r["paper_id"], "title": r["title"], **x}
                  for r in records for x in r.get("claim_candidates", [])]
    add_sheet(wb, "Claims", claim_rows)
    source_rows = [{"paper_id": r["paper_id"], "title": r["title"], **x}
                   for r in records for x in r.get("source_registry", [])]
    add_sheet(wb, "Sources", source_rows)
    identity = [{k: r[k] for k in ("paper_id", "title", "filename", "source_path", "source_sha256", "run_id", "analyzed_at", "schema_version")} for r in records]
    add_sheet(wb, "Paper identity", identity)
    add_sheet(wb, "Raw metrics", [{"paper_id": r["paper_id"], **r["deterministic"]} for r in records])
    add_sheet(wb, "Legacy all metrics", [dict({"paper_id": r["paper_id"]}, **r["legacy"]) for r in records])
    add_sheet(wb, "Document structure", [{"paper_id": r["paper_id"], **x} for r in records for x in r["sections"]])
    add_sheet(wb, "Sentence statistics", [{"paper_id": r["paper_id"], **x} for r in records for x in r["sentences"]])
    add_sheet(wb, "Truth documents", [{"paper_id": r["paper_id"], **r["truth_document"]} for r in records if r["truth_document"]])
    add_sheet(wb, "Truth claim candidates", [{"paper_id": r["paper_id"], **x} for r in records for x in r["truth_claims"]])
    add_sheet(wb, "Truth sentences", [{"paper_id": r["paper_id"], **x} for r in records for x in r["truth_sentences"]])
    api_rows = []
    for r in records:
        for api in r["api_records"]:
            flat: dict[str, Any] = {"paper_id": r["paper_id"], "api_file": api.get("file"), "api_sha256": api.get("sha256"), "error": api.get("error")}
            flatten("payload", api.get("payload"), flat)
            api_rows.append(flat)
    add_sheet(wb, "API records", api_rows)
    add_sheet(wb, "Layer health", [{"paper_id": r["paper_id"], **r["layer_health"]} for r in records])
    add_sheet(wb, "Metric dictionary", metric_dictionary(records))
    readme = wb.create_sheet("START.HERE")
    readme.sheet_view.showGridLines = False
    readme.column_dimensions["A"].width = 2
    readme.column_dimensions["B"].width = 28
    readme.column_dimensions["C"].width = 92
    readme["B2"] = "Start here | For your agent (and you)"
    readme["B2"].font = Font(name=WORKBOOK_FONT, size=14, bold=True, color=PRIMARY)
    readme["B3"] = "START.HERE"
    instructions = [
        ("Purpose", "Triage academic papers without confusing text statistics, model judgments, source verification, and human review."),
        ("Yellow cells", "Reviewer inputs. Enter a 0-100 rubric score and a short rationale. Automated scores remain visible."),
        ("Dashboard", "Review readiness is the weighted rubric result. Release gate is controlled by open critical and major findings."),
        ("Claims", "Candidate extraction is intentionally over-inclusive. Classify, consolidate, and map important claims to evidence."),
        ("Sources", "A detected citation is not a verified source. Record verification status, primary-source standing, and supported claim IDs."),
        ("Truth boundary", "No score in this workbook proves a theological, philosophical, historical, mathematical, or scientific claim true."),
        ("Repeatability", "Paper identity uses SHA-256. Run ID, analysis time, schema version, API records, and layer failures are preserved."),
    ]
    for i, (label, body) in enumerate(instructions, 5):
        readme.cell(i, 2, label).font = Font(name=WORKBOOK_FONT, size=10, bold=True, color=PRIMARY)
        readme.cell(i, 3, body).font = Font(name=WORKBOOK_FONT, size=10)
        readme.cell(i, 3).alignment = Alignment(wrap_text=True, vertical="top")
        readme.row_dimensions[i].height = 32
    for cell in readme[2][1:3]:
        cell.border = Border(bottom=THIN_BLUE)
    wb.save(destination)


def render_html(record: dict[str, Any], destination: Path) -> None:
    data = json.dumps(record, ensure_ascii=False).replace("</", "<\\/")
    title = html.escape(record["title"])
    page = f"""<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width'>
<title>{title} — Paper Intelligence</title><style>
:root{{--bg:#090b0e;--panel:#12161c;--line:#29313b;--text:#e8edf2;--muted:#9aa7b5;--gold:#d7af3f}}
body{{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 Arial,sans-serif}}main{{max-width:1200px;margin:auto;padding:32px}}
h1{{font:42px Georgia,serif;margin:.2em 0}}.meta{{color:var(--muted)}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:24px 0}}
.card,details{{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px}}.value{{font-size:26px;color:var(--gold)}}
table{{width:100%;border-collapse:collapse}}th,td{{border-bottom:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}}th{{color:var(--gold)}}
summary{{cursor:pointer;font-weight:bold;color:var(--gold)}}code{{white-space:pre-wrap;word-break:break-word}}</style></head><body><main>
<div class='meta'>Unified Paper Intelligence · {html.escape(record['paper_id'])}</div><h1>{title}</h1><div id='app'></div>
<script id='paper-data' type='application/json'>{data}</script><script>
const d=JSON.parse(document.getElementById('paper-data').textContent), m=d.deterministic||{{}}, t=d.truth_document||{{}};
const esc=x=>String(x??'').replace(/[&<>\"]/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}}[c]));
const cards=[['Words',m.words],['Sentences',m.sentences],['Sections',m.sections],['Claim candidates',t.claim_count],['Truth score (linguistic)',t.truth_score],['Text coherence',t.coherence_score],['API records',(d.api_records||[]).length]];
let out='<div class="grid">'+cards.map(x=>`<div class="card"><div>${{esc(x[0])}}</div><div class="value">${{esc(x[1])}}</div></div>`).join('')+'</div>';
const table=(name,rows)=>`<details><summary>${{esc(name)}} (${{rows.length}})</summary><table><tbody>${{rows.slice(0,500).map((r,i)=>`<tr><th>${{i+1}}</th><td><code>${{esc(JSON.stringify(r,null,2))}}</code></td></tr>`).join('')}}</tbody></table></details>`;
out+=table('Truth-engine claim candidates',d.truth_claims||[])+table('Truth sentence audit',d.truth_sentences||[])+table('API records',d.api_records||[])+table('Sections',d.sections||[]);
out+='<details><summary>Complete machine-readable record</summary><code>'+esc(JSON.stringify(d,null,2))+'</code></details>';
document.getElementById('app').innerHTML=out;</script></main></body></html>"""
    destination.write_text(page, encoding="utf-8")


def discover(source: Path, recursive: bool, include_pattern: str | None = None) -> list[Path]:
    if source.is_file():
        return [source]
    iterator: Iterable[Path] = source.rglob("*") if recursive else source.glob("*")
    pattern = re.compile(include_pattern, re.I) if include_pattern else None
    return sorted(p for p in iterator if p.is_file()
                  and p.suffix.lower() in {".md", ".txt", ".html", ".htm"}
                  and not any(part.startswith(".") for part in p.relative_to(source).parts)
                  and (pattern is None or pattern.search(p.name)))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path, help="Paper or folder")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--engine-root", type=Path, help="Existing THEOPHYSICS_PAPER_INTELLIGENCE root")
    parser.add_argument("--api-root", type=Path, help="Optional centralized API JSON folder; records are matched by paper filename")
    parser.add_argument("--include-pattern", help="Regex selecting canonical paper filenames")
    parser.add_argument("--recursive", action="store_true")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    legacy, truth = load_legacy(args.engine_root)
    run_id = datetime.now().strftime("%Y%m%d_%H%M%S")
    paths = discover(args.source, args.recursive, args.include_pattern)
    if not paths:
        raise SystemExit("No papers matched the source and include pattern")
    records = []
    for path in paths:
        try:
            records.append(analyze(path, legacy, truth, run_id, args.api_root))
        except Exception as exc:
            records.append(failed_record(path, run_id, exc))
    corpus = {"schema_version": SCHEMA_VERSION, "run_id": run_id, "generated_at": utc_now(), "source": str(args.source.resolve()), "paper_count": len(records), "papers": records}
    json_path = args.output / f"paper_intelligence_{run_id}.json"
    json_path.write_text(json.dumps(corpus, indent=2, ensure_ascii=False, default=str), encoding="utf-8")
    xlsx_path = args.output / f"paper_intelligence_{run_id}.xlsx"
    write_workbook(records, xlsx_path)
    for record in records:
        record_path = args.output / f"{record['paper_id']}.json"
        record_path.write_text(json.dumps(record, indent=2, ensure_ascii=False, default=str), encoding="utf-8")
        render_html(record, args.output / f"{record['paper_id']}.html")
    failed_papers = [r["paper_id"] for r in records if str(r.get("layer_health", {}).get("paper", "")).startswith("fatal:")]
    manifest = {"schema_version": SCHEMA_VERSION, "run_id": run_id, "paper_count": len(records), "failed_paper_count": len(failed_papers),
                "failed_papers": failed_papers, "corpus_json": json_path.name,
                "workbook": xlsx_path.name, "corpus_json_sha256": sha256_file(json_path), "workbook_sha256": sha256_file(xlsx_path)}
    (args.output / f"manifest_{run_id}.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
