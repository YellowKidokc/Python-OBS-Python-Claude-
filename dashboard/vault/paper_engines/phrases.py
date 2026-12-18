import re
from collections import Counter
def ngrams(text, n=2, top=8):
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    stop = {'this','that','with','have','from','they','been','were','their','what',
            'when','which','there','will','would','could','should','about','into',
            'than','then','each','also','more','some','only','other','these','very'}
    words = [w for w in words if w not in stop]
    grams = [' '.join(words[i:i+n]) for i in range(len(words)-n+1)]
    return [g for g,_ in Counter(grams).most_common(top)]


