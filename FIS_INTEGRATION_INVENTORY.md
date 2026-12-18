# FIS integration inventory
Codex GPT-6 · 2026-12-17 · First pass, local working copies

## Where the parts live

| Location under D:/GitHub | Evidence | Integration decision |
|---|---|---|
| pipeline-workflows, HEAD 2a99ec33, workflows/APPS/FIS-GUI | App.tsx and vaultPlugin.ts supply the dashboard and Python bridge. The live copy runs from LocalAppData/FIS-GUI. | Keep a single maintained UI. Compare source and live copies before packaging. |
| pipeline-workflows/API/10_FIS | 101 inventory, 102 exact copies, 103 classification, 104 canon classification, 105 semantic naming, 106 master naming. API/_system/engine/fis.py imports the David-OS engine by path. | Reuse 101 and 102 first. Review 103–105 separately for dependencies, paid calls and write behavior. |
| David-OSv3, HEAD 0d836e8, engine/understand.py | Active branch combine/fis-into-david-os lacks the two station interfaces tested below. apps/fis/README.md labels that UI a skeleton. | Reconcile the hooks with current engine changes before shipping. Avoid a second dashboard. |
| David-OSv3/apps/keeper/src/server.py | decide() records decisions and approve-now can rename immediately. | Keep this separate from read-only previews. No automatic rename or move. |
| AI-CREW, HEAD f949032, AGENTS.md, CHARTER, PROJECTS/file-intelligence/STATUS.md | Collaboration rules and prior project claims. Status references the older David-OS path. | Preserve provenance and review decisions. Verify implementation in the owning repo. |
| Python-OBS-Python-Claude-, fis-desktop f4aa410 | Local dashboard and Python file inspection package. | Current integration candidate. Avoid maintaining duplicate source copies by hand. |

## Reproduction and result

Three synthetic Markdown files, all six bytes. Two matched exactly and one differed. Separate temporary SQLite and output directories. No real vault scans.

1. With no configured david_osv3 path the stations stopped. With ONE_MENU_DAVID_OSV3 set for the process to the active checkout, 101 rejected dedupe=False and 102 rejected the fourth argument for collection exclusions.
2. Exported engine and config/folder_registry.yaml from David-OSv3 commit c3b2e21 into a temporary directory. Pointed the same environment variable there. Station 101 counted three files and zero unreadable. Station 102 found only the matching pair. No collection exclusion test yet.
3. Station 106 wrote an index and flagged all three unknown roles and slugs. This proves fallback handling only. The linked-record format separates identity and role from standing. Keep it distinct from the five-part descriptive address until their relationship is settled.

## Next acceptance test

Start with an extracted application without Git siblings. Choose a folder, inventory it, and show hash groups with all locations. Verify a same-size different file, an excluded collection, and an unreadable path. Confirm unchanged source hashes. No approvals, database credentials or external services should be needed for this flow.

Scope excludes a full repository census, live Keeper operations, paid providers, and validation on another machine. All three working trees contained local changes.

## Portable implementation update

David directed that David-OS stay out of scope and AI-CREW serve as the reference for formats, rules, lessons and decisions. The dashboard now uses a browser-local inventory and block comparison independent of both repositories. test_desktop.py passed in Edge against the portable extraction and live port 3000, including a same-size last-byte mismatch across a 4 MiB boundary, an excluded folder, a missing file, selection reset and JSON export. The legacy Python stations remain unchanged. Browser inventory covers only the files the picker supplies.
