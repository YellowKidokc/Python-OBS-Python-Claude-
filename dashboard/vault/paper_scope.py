import json,os
from pathlib import Path

SETTINGS=Path(os.environ.get('LOCALAPPDATA',Path.home()))/'FIS-settings'/'paper-folders.json'
def exclusions():
    return json.loads(SETTINGS.read_text('utf-8-sig')) if SETTINGS.exists() else []
def configure(names):
    if not isinstance(names,list) or len(names)>100 or any(not isinstance(x,str) or not x.strip() or len(x)>128 or any(c in x for c in '/\\:*?"<>|') for x in names):
        raise ValueError('Use individual folder names')
    SETTINGS.parent.mkdir(exist_ok=True)
    temp=SETTINGS.with_suffix('.tmp')
    temp.write_text(json.dumps(sorted(set(n.strip() for n in names))),'utf8')
    temp.replace(SETTINGS)
def blocked(p,names=None):
    deny={x.casefold() for x in (exclusions() if names is None else names)}
    return any(x.casefold() in deny for x in Path(p).parts)

