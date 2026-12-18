from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parent
for target in sys.argv[1:]:
    app = Path(target)
    for name in ['Inventory.tsx','LocalFiles.tsx','LocalFiles.css']:
        src = root/'dashboard/src/pages'/name
        dest = app/'src/pages'/name
        if src.resolve()!=dest.resolve():
            shutil.copyfile(src,dest)
    backend = root/'python_backend'
    if app.resolve() != (root/'dashboard').resolve():
        for name in ['inspect_note.py','linking/term_finder.py','tags/tag_parser.py','linking/__init__.py','tags/__init__.py']:
            dest=app/'vault/local_notes'/name
            dest.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(backend/name,dest)
    plugin=app/'vaultPlugin.ts'
    s=plugin.read_text(encoding='utf8')
    marker="          if(request.river===true)"
    path='../python_backend/inspect_note.py' if app.resolve()==(root/'dashboard').resolve() else 'vault/local_notes/inspect_note.py'
    if 'inspectNote' not in s:
        assert marker in s
        plugin.write_text(s.replace(marker,"""          if(request.action==='inspectNote'){
            const task=spawn('python',['-B','-X','utf8',path.resolve(server.config.root,'ADAPTER')],{windowsHide:true})
            const timer=setTimeout(()=>task.kill(),15000)
            let output=''
            task.stdout.setEncoding('utf8')
            task.stdout.on('data',chunk=>{output+=chunk})
            task.stderr.resume()
            task.stdin.on('error',()=>{})
            task.on('error',()=>{})
            task.on('close',code=>{
              clearTimeout(timer)
              if(code!==0)res.statusCode=500
              res.end(output || '{}')
            })
            task.stdin.end(body)
            return
          }
""".replace('ADAPTER',path)+marker),encoding='utf8')
    route=app/'src/App.tsx'
    s=route.read_text(encoding='utf8')
    if 'import LocalFiles' not in s:
        assert 'path="files" element={<FileBrowser' in s
        route.write_text("import LocalFiles from './pages/LocalFiles'\n"+s.replace('path="files" element={<FileBrowser','path="files" element={<LocalFiles'),encoding='utf8')
