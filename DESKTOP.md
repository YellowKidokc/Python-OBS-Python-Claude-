# FIS Files for Windows
Extract the entire ZIP. Install Python 3.10+ with python on PATH. Double-click Open FIS.bat. Keep its console open during use. Close the console to stop the local server.

Choose a folder or individual files in Edge or Chrome. Folder selection may say Upload because the browser uses a file input. This edition serves assets and processes selected text on loopback only. It skips dot names and previews the first 100,000 bytes of supported text files. Reselect to refresh. Term suggestions are heuristic. Structured tags use the %%tag::Type::UUID::"Content"%% convention.

This edition includes the read-only file browser. The complete research dashboard source is in the repository. Its Postgres, River, Page Engine, AI, sync and publishing features require separate configuration and are excluded from this ZIP.

## Inventory and exact copies

Choose a folder to count visible files and bytes. The inventory covers files supplied by the browser, skipping paths with dot-prefixed components. Empty directories, absolute paths and files the browser never supplies are outside the report. Use folder selection for relative paths. Filtering the list does not narrow the comparison.

Enter folder names separated by commas to exclude from comparison only. Matching uses whole folder names without regard to case. Click Find exact copies to compare equal-size candidates by ordered SHA-256 hashes of all 4 MiB blocks. Empty files match by zero size. Unreadable candidates are reported separately. No file is chosen as the original. Export inventory saves a JSON snapshot including names and paths, so review before sharing. Reselect after changes.
