#!/usr/bin/env python3
"""
TTS CLEANER - Prepare papers for Text-to-Speech
================================================
Strips markdown formatting, headers, tables, and other
visual elements that don't work in audio.

DROP files in INBOX -> Run script -> Get TTS-ready text in OUTBOX

Author: Claude + David Lowe
"""

import re
from pathlib import Path
from datetime import datetime

# PATHS
SCRIPT_DIR = Path(__file__).parent
INBOX = SCRIPT_DIR / "INBOX"
OUTBOX = SCRIPT_DIR / "OUTBOX"

def clean_for_tts(content: str) -> str:
    """Clean markdown content for TTS"""

    lines = content.split('\n')
    cleaned_lines = []
    in_code_block = False
    in_table = False

    for line in lines:
        original_line = line

        # Track code blocks (we'll handle equations separately)
        if line.strip().startswith('```'):
            in_code_block = not in_code_block
            # Check if it's an equation (short, has math symbols)
            continue

        # Skip code block content for now (equations handled separately)
        if in_code_block:
            continue

        # Skip tables
        if '|' in line and line.strip().startswith('|'):
            in_table = True
            continue
        if in_table and not line.strip():
            in_table = False
            continue
        if in_table:
            continue

        # Remove headers but keep the text
        # # Header -> "Header."
        if line.strip().startswith('#'):
            header_text = re.sub(r'^#+\s*', '', line.strip())
            if header_text:
                # Add pause indicator for section breaks
                cleaned_lines.append('')
                cleaned_lines.append(f"{header_text}.")
                cleaned_lines.append('')
            continue

        # Remove horizontal rules
        if re.match(r'^[-*_]{3,}\s*$', line.strip()):
            cleaned_lines.append('')
            continue

        # Remove image links: ![alt](url)
        line = re.sub(r'!\[([^\]]*)\]\([^)]+\)', r'\1', line)

        # Convert links to just text: [text](url) -> text
        line = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', line)

        # Remove bold/italic markers but keep text
        line = re.sub(r'\*\*\*([^*]+)\*\*\*', r'\1', line)  # ***bold italic***
        line = re.sub(r'\*\*([^*]+)\*\*', r'\1', line)      # **bold**
        line = re.sub(r'\*([^*]+)\*', r'\1', line)          # *italic*
        line = re.sub(r'___([^_]+)___', r'\1', line)        # ___bold italic___
        line = re.sub(r'__([^_]+)__', r'\1', line)          # __bold__
        line = re.sub(r'_([^_]+)_', r'\1', line)            # _italic_

        # Remove inline code backticks
        line = re.sub(r'`([^`]+)`', r'\1', line)

        # Remove blockquote markers
        line = re.sub(r'^>\s*', '', line)

        # Clean up bullet points - make them flow better
        line = re.sub(r'^\s*[-*+]\s+', '', line)

        # Clean up numbered lists - remove numbers
        line = re.sub(r'^\s*\d+\.\s+', '', line)

        # Remove footnote references [^1]
        line = re.sub(r'\[\^\d+\]', '', line)

        # Remove HTML tags
        line = re.sub(r'<[^>]+>', '', line)

        # Clean up multiple spaces
        line = re.sub(r'  +', ' ', line)

        # Clean up LaTeX-style inline math $...$ - just remove the dollars
        line = re.sub(r'\$([^$]+)\$', r'\1', line)

        cleaned_lines.append(line)

    # Join and clean up
    result = '\n'.join(cleaned_lines)

    # Remove excessive blank lines (more than 2 in a row)
    result = re.sub(r'\n{4,}', '\n\n\n', result)

    # Clean up spaces before punctuation
    result = re.sub(r'\s+([.,;:!?])', r'\1', result)

    return result.strip()


def add_equation_callouts(content: str, translations: dict = None) -> str:
    """
    Replace equation code blocks with TTS-friendly callouts.
    If translations dict provided, use those. Otherwise mark for manual review.
    """

    def replace_equation(match):
        equation = match.group(1).strip()

        # Check if we have a translation
        if translations and equation in translations:
            trans = translations[equation]
            return f"\n[EQUATION: {equation}]\n{trans.get('plain_english', 'Translation pending.')}\n"
        else:
            # Mark for manual translation
            return f"\n[EQUATION: {equation}]\n[Translation needed]\n"

    # Replace code blocks that look like equations
    pattern = r'```\n?([^`]+?)\n?```'
    result = re.sub(pattern, replace_equation, content)

    return result


def process_file(filepath: Path) -> str:
    """Process a single file for TTS"""

    with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()

    # First pass: handle equations
    content = add_equation_callouts(content)

    # Second pass: clean markdown
    content = clean_for_tts(content)

    return content


def main():
    print("=" * 60)
    print("  TTS CLEANER - Prepare Papers for Text-to-Speech")
    print("=" * 60)
    print()

    # Ensure folders exist
    INBOX.mkdir(parents=True, exist_ok=True)
    OUTBOX.mkdir(parents=True, exist_ok=True)

    # Find files
    files = list(INBOX.glob("*.md")) + list(INBOX.glob("*.txt"))

    if not files:
        print(f"  No files found in INBOX!")
        print(f"  Drop .md or .txt files here: {INBOX}")
        input("\nPress Enter to exit...")
        return

    print(f"  Found {len(files)} files")
    print()

    for filepath in files:
        print(f"  Processing: {filepath.name}")

        # Clean the content
        cleaned = process_file(filepath)

        # Write output
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        out_name = f"TTS_{filepath.stem}_{timestamp}.txt"
        out_path = OUTBOX / out_name

        with open(out_path, 'w', encoding='utf-8') as f:
            f.write(cleaned)

        print(f"    -> {out_name}")

    print()
    print("=" * 60)
    print("  DONE!")
    print(f"  TTS-ready files in: {OUTBOX}")
    print("=" * 60)

    input("\nPress Enter to exit...")


if __name__ == "__main__":
    main()
