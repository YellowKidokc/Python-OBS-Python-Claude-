"""Local read-only adapter. Accept text only, never a path."""
import json
import re
import sys
from collections import Counter
from linking.term_finder import find_terms_in_content, clean_markdown
from tags.tag_parser import parse_tags_from_content


def inspect_note(text):
    if not isinstance(text, str) or len(text) > 100000:
        raise ValueError("Invalid note")
    clean = clean_markdown(text)
    words = Counter(re.findall(r"\b\w+\b", clean.casefold()))
    terms = {}
    for item in find_terms_in_content(text):
        name = item["term"]
        count = words[name.casefold()] if " " not in name else item["count"]
        if count:
            terms[name.casefold()] = (name, count)
    return dict(terms=sorted(terms.values(), key=lambda t: (-t[1], t[0]))[:40],
                links=sorted(set(re.findall(r"\[\[([^\]\n]{1,300})\]\]", text)))[:60],
                tags=parse_tags_from_content(text)[:50])


if __name__ == "__main__":
    print(json.dumps(inspect_note(json.load(sys.stdin)["text"])))
