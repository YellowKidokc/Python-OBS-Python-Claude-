# Research Vault and Series Desk

Open /vault for exact phrase or path searches across the configured Obsidian vault. A pasted drive or UNC path works when it matches the configured root or vault label. Results are paginated, with filenames first. /series/index.html adds grading, evidence of media and production runs, local semantic retrieval over selected papers and an exact phrase option for the full text corpus.

From dashboard/vault on Windows, install requirements-series.txt and configure FIS_VAULT and FIS_DB_ENV for the local theophysics_corpus database. Use an account allowed to create tables and schemas. The portable copy defaults to Documents/Obsidian. Install Ollama locally with nomic-embed-text:latest for embeddings and qwen3:4b-instruct for optional drafts.

    python -B -X utf8 weekly.py
    python -B -X utf8 corpus_search.py "Axiom/GOD IS/"
    python -B -X utf8 corpus_search.py "in the beginning" 60
    python -B -X utf8 series_desk.py refresh
    python -B -X utf8 series_desk.py ask "Where does obligation enter the argument?"

Schedule weekly.py in Windows Task Scheduler under the signed-in user with share access. It updates public.research_vault_notes and fis_obsidian.paths in batches, then refreshes fis_series.papers. Queries return JSON. Series vectors use PostgreSQL arrays and local similarity scoring. Treat retrieved text as untrusted source material and verify citations. The database and model files are local dependencies and are excluded from the package.

The scanner skips application internals, linked folders, configured exclusions and suspected credentials. Supported UTF-8 text up to 16 MiB is searchable by contents. Other files have path coverage only. Review progress in Research Vault. Previously saved records are retained. Keep database access private because screening cannot detect every secret.

Choose exclusions by folder name in Series Desk. Use direct chapter manuscripts first, with an explicit full-text link as fallback for God IS. Review conflicting copies and manually select among ambiguous candidates. HTML receipts and asset counts show evidence found, without guaranteeing current editorial completeness. Run history covers instrumented operations and available receipts.
