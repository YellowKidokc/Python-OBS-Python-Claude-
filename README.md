# FIS Dashboard for Windows

Extract the whole source archive. Install Python 3.12+ and Node.js 22.12+ on PATH. Double-click **Start Dashboard.bat**. First launch downloads locked npm dependencies. The browser opens /files on a local port. Close the console to stop. No database or API key is needed for browsing.

**Working locally** — Choose a folder, filter paths, inspect text, find suggested terms, structured tags and wiki links. The former mock browser remains at /prototype/files. See DESKTOP.md for limits.

**Portable edition** — For a smaller distribution, run npm ci and then npx vite build --config portable.config.ts inside dashboard. From the repository root run python package_desktop.py. Share FIS-Files.zip. The portable ZIP skips the research assets and third-party services. Run python test_desktop.py with Playwright and Edge installed to exercise an extracted copy.

**Optional integrations** — The full source includes research-specific examples and static pages. Review before public distribution. Install python_backend/requirements.txt with pip for the legacy Flask service and PostgreSQL clients. The dashboard invokes its own Python adapters. It does not require the Flask server. The legacy AI classifier returns 503 until implemented. Automated linking, database writes, AI, sync and publishing have not been verified. The historical API notes below describe intended behavior.

Set FIS_VAULT for your Obsidian folder and FIS_DB_ENV for a local file containing POSTGRES_HOST, POSTGRES_PORT, POSTGRES_USER and POSTGRES_PASSWORD. Database schemas and data must be supplied separately. River uses FIS_ENGINE, FIS_ARCHIVE, FIS_DESK and local FIS-RiverData databases. FIS_REPORTS and FIS_GRADES point to existing output directories. Page Engine runs separately on port 8971. The dashboard includes sample screens and project-specific workflows that require those resources.

Source assembled from Python-OBS-Python-Claude- 394b7d4f and the local FIS-GUI dashboard, including the running navigation changes. Codex GPT-6, 2026-12-17.

---
# Theophysics Plugin System

A comprehensive Obsidian plugin system for academic research, featuring AI-powered classification, automatic linking, and semantic analysis.

## Overview

This system consists of three main components:

1. **Obsidian Plugin** (Frontend) - User interface within Obsidian
2. **Python Backend** (Brain) - AI processing, linking, and heavy computations
3. **Databases** (Memory) - SQLite (local cache) + PostgreSQL (global storage)

## Quick Start

### 1. Install Python Dependencies

```bash
cd python_backend
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your API keys and paths
```

### 3. Start the Backend

```bash
python main.py
```

The backend will start at `http://localhost:5000`

### 4. Install the Obsidian Plugin

(Plugin installation instructions coming soon)

## Architecture

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│                 │      │                 │      │                 │
│    OBSIDIAN     │ ──── │     PYTHON      │ ──── │    DATABASES    │
│    PLUGIN       │      │     BACKEND     │      │  SQLite + PG    │
│                 │      │                 │      │                 │
│  (What you see) │      │  (Does the work)│      │ (Remembers it)  │
└─────────────────┘      └─────────────────┘      └─────────────────┘
```

## Features

### Tab 1: Axiom / Claim / Evidence Prompts
Customize AI prompts for different classification types.

### Tab 2: Custom Classifiers
Create your own classification rules for specific terms.

### Tab 3: Batch Processing
Classify multiple notes at once from any folder.

### Tab 4: Visual Map (Mermaid)
See relationships between concepts as flowcharts.

### Tab 5: UUID + Semantic Layers
Track exactly what part of a note each tag refers to.

### Tab 6: Right-Click Tools
Quick access to common actions via context menu.

### Tab 7: Vault Sync
Keep everything synchronized across devices.

## Project Structure

```
├── ARCHITECTURE.md          # Detailed system documentation
├── README.md                # This file
└── python_backend/
    ├── main.py              # Backend entry point
    ├── requirements.txt     # Python dependencies
    ├── classify/            # AI classification
    │   ├── ai_engine.py
    │   └── prompt_manager.py
    ├── tags/                # UUID and tag management
    │   ├── uuid_manager.py
    │   ├── tag_writer.py
    │   └── tag_parser.py
    ├── linking/             # Auto-linking and definitions
    │   ├── term_finder.py
    │   ├── definition_lookup.py
    │   └── auto_linker.py
    ├── database/            # Database operations
    │   ├── sqlite_db.py
    │   └── postgres_db.py
    ├── semantic/            # Semantic tree and diagrams
    │   ├── tree_builder.py
    │   └── mermaid_generator.py
    ├── sync/                # Vault and database sync
    │   ├── vault_scanner.py
    │   └── sync_engine.py
    ├── config/              # Configuration files
    │   └── settings.yaml
    └── prompts/             # AI prompt templates
        ├── axiom.txt
        ├── claim.txt
        └── evidence.txt
```

## Documentation

See [ARCHITECTURE.md](ARCHITECTURE.md) for comprehensive documentation including:
- Detailed explanation of each component
- All Python functions with examples
- Database schemas
- Data flow diagrams
- Step-by-step guides for beginners

## API Endpoints

### Classification & Tags
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Check if backend is running |
| `/classify` | POST | Classify a single note |
| `/classify/batch` | POST | Classify multiple notes |
| `/uuid/generate` | POST | Generate a new UUID |
| `/tags/write` | POST | Write tags to a note |
| `/tags/parse` | POST | Read tags from a note |

### Paper Scanning & Linking (NEW)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/scan/paper` | POST | Scan a paper, find terms, get definitions, create links |
| `/scan/folder` | POST | Scan all papers in a folder |
| `/terms/stats` | GET | Get statistics about all terms in database |
| `/terms/occurrences` | POST | Get all places where a term appears |
| `/terms/unlinked` | GET | Find terms that haven't been linked |
| `/terms/add` | POST | Manually add a term the system missed |
| `/definition/fetch` | POST | Fetch definition from Wikipedia and create file |
| `/terms/find` | POST | Find terms in a note |
| `/definition/lookup` | POST | Look up a definition |
| `/link/auto` | POST | Auto-link terms in a note |

### Semantic & Sync
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/semantic/tree` | POST | Build semantic tree |
| `/semantic/mermaid` | POST | Generate Mermaid diagram |
| `/sync/vault` | POST | Scan vault for changes |
| `/sync/perform` | POST | Perform full sync |

## Auto-Linking System

The system automatically:

1. **Scans papers** for proper nouns, technical terms, and phrases
2. **Looks up definitions** from:
   - Your local Definitions folder (highest priority)
   - SQLite cache (previously fetched)
   - Stanford Encyclopedia of Philosophy
   - Wikipedia (with full section extraction)
3. **Creates definition files** with all sections from Wikipedia
4. **Links terms** in your notes to definitions
5. **Builds a database** tracking every term and link

### Example Usage

```python
# Scan a single paper
POST /scan/paper
{
    "note_path": "/vault/papers/physics.md",
    "vault_path": "/vault"
}

# Returns:
{
    "terms_found": 15,
    "definitions_fetched": 12,
    "files_created": 10,
    "links_added": 8,
    "terms": [...]
}
```

## Configuration

Edit `python_backend/config/settings.yaml` to customize:
- Database connections
- AI provider and model
- Vault path
- Linking preferences
- Sync settings

## Environment Variables

Create a `.env` file in `python_backend/`:

```
OPENAI_API_KEY=sk-your-key-here
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=theophysics
PG_USER=postgres
PG_PASSWORD=your-password
VAULT_PATH=/path/to/your/vault
```

## Contributing

This project is in active development. See the issues for current tasks.

## License

MIT License


## Obsidian Research and DeepSeek

Start Dashboard.bat opens the local dashboard. Choose Obsidian Research. The bundled Definition-Atlas-Obsidian.zip installs into a vault’s .obsidian/plugins folder. Enable Definition Atlas there. The two desktop companion commands use port 3000. If 3000 is busy, use the browser at the dashboard’s actual address. The browser uses the plugin core for drafts and reading notes, without live vault write access. Keep original notes and check downloaded drafts before adoption.

For AI research, set DEEPSEEK_API_KEY in the dashboard process environment. Only explicitly selected public queries go to Wikipedia or Crossref. Review and redact the editable prompt before each paid request. Check references independently. Browser snippets can omit context. Crossref results are bibliographic metadata. The separate legacy classifier remains disabled.

## API Console
The left sidebar opens /api/index.html. Refresh stations reads numbered folders, BACKSIDE/station.json files and 00_AUTO/BACKSIDE/pipeline.json. No station executes. Set FIS_APICALLS to an absolute folder, or save that path in %LOCALAPPDATA%\FIS-settings\apicalls.txt. The fallback is .APICALLS under FIS_VAULT. The ZIP excludes local configuration and station data.
