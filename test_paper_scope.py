from pathlib import Path
from tempfile import TemporaryDirectory
import sys
sys.path.insert(0,str(Path(__file__).parent/'dashboard'/'vault'))
import series_board as board,series_desk as desk,paper_scope as scope,weekly
with TemporaryDirectory() as tmp:
    base=Path(tmp)
    scope.SETTINGS=base/'deny.json'
    desk.REGISTRY=base/'registry.json'
    desk.CHOICES=base/'choices.json'
    desk.ROOT=weekly.BASE=base
    for name in ['01_Root','02_Next','03_Review']:
        folder=base/'Example'/name
        (folder/'03_DRAFTS').mkdir(parents=True)
        (folder/'03_DRAFTS/tempting.md').write_text('Do not grade')
        (folder/'00_NAVIGATION.md').write_text('Navigation')
        (folder/'Main.md').write_text('The main paper')
    (folder/'Second.md').write_text('Unresolved')
    scope.configure(['02_next','03_DRAFTS'])
    desk.register('ABC','Example')
    rows=desk.manifest()
    assert len(rows)==2 and rows[0]['text']=='The main paper'
    assert rows[1]['state']=='Review candidates' and 'text' not in rows[1]
    assert not any('02_Next' in x or '03_DRAFTS' in x for x,_ in weekly.files(base/'Example'))
    for bad in ['../outside','C:/Windows','Example/02_Next']:
        try:desk.register('BAD',bad)
        except ValueError:pass
        else:raise AssertionError(bad)
    scope.configure(['Example'])
    assert not desk.manifest()
    print('Passed registration, direct-only selection, ambiguous candidates, global exclusions, path containment')
