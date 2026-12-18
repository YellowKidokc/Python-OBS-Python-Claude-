from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

base = Path(__file__).resolve().parent
files = ['desktop.py','Open FIS.bat','DESKTOP.md','dashboard/dist/local/files.js','dashboard/dist/local/files.css',
         'python_backend/inspect_note.py','python_backend/linking/term_finder.py','python_backend/tags/tag_parser.py',
         'python_backend/linking/__init__.py','python_backend/tags/__init__.py']
with ZipFile(base/'FIS-Files.zip','w',ZIP_DEFLATED) as archive:
    for name in files:
        archive.write(base/name,name)
