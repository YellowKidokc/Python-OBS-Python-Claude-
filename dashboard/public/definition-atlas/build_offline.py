from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
base=Path(__file__).resolve().parent
def read(name):
    return (base/name).read_text(encoding="utf8")
html=read("index.html").replace('<link rel="stylesheet" href="style.css">','<style>'+read("style.css")+'</style>')
app=read("app.js").split("fetch('data.json')")[0]+"records="+read("data.json")+";render();"
for name in ["app.js","links.js","convergence.js","series-data.js","series.js","js-yaml.min.js","obsidian-core.js","obsidian.js","research.js"]:
    html=html.replace('<script src="'+name+'"></script>', '<script>'+(app if name=="app.js" else read(name))+'</script>')
html=html.replace('<a href="Theophysics-Definition-Atlas.zip" download>Download offline ZIP</a>',"Offline edition · Linked definitions require the dashboard")
(base/"Definition-Atlas.html").write_text(html,encoding="utf8")
with ZipFile(base/"Theophysics-Definition-Atlas.zip","w",ZIP_DEFLATED) as archive:
    for name in ["Definition-Atlas.html","taxonomy-source.md","data.json","js-yaml-LICENSE.txt"]:
        archive.write(base/name,name)
