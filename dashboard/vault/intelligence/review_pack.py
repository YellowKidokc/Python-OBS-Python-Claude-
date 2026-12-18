"""Full Excel-first review. All analysis is local and scoped to submitted text."""
import os, base64, io, json, re, tempfile, zipfile
from pathlib import Path
from datetime import datetime
from paper_engines import unified_grader as grade

def encode(content):
    return base64.b64encode(content).decode('ascii')

def write(path, data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2,default=str),encoding='utf8')

def pack(paths):
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w',zipfile.ZIP_DEFLATED) as z:
        for path in paths:z.write(path,path.name)
    return encode(stream.getvalue())

def originals():
    folder=Path(os.getenv("FIS_GRADES", Path.home()/".fis"/"grades"))
    return {p.name:p for p in folder.iterdir() if p.is_dir() and not p.is_symlink() and not p.is_junction() and list(p.glob('paper_intelligence_*.xlsx'))}

def original(name):
    folder=originals()[name]
    files=[p for p in folder.iterdir() if p.is_file() and not p.is_symlink() and p.suffix.lower() in {'.xlsx','.json','.html'}]
    if sum(p.stat().st_size for p in files)>80000000:raise ValueError()
    return dict(bundle=pack(files))

def full(docs,rows,scanner):
    import openpyxl
    run=datetime.now().strftime('%Y%m%d_%H%M%S')
    with tempfile.TemporaryDirectory() as td:
        root=Path(td)
        output=root/'results'
        output.mkdir()
        records=[]
        ids=set()
        pages=[]
        for i,(doc,row) in enumerate(zip(docs,rows),1):
            path=root/f'paper-{i}.md'
            path.write_bytes(doc['text'].encode('utf8'))
            record=grade.analyze(path,None,scanner,run)
            name=Path(doc['name']).name or path.name
            if record['title']==path.stem:record['title']=Path(name).stem
            record.update(filename=name,source_path='Dashboard / '+name,legacy=row)
            if record['paper_id'] in ids:record['paper_id']+='-'+str(i)
            ids.add(record['paper_id'])
            for key in ['truth_document', 'truth_sentences','truth_claims']:
                values=record[key] if isinstance(record[key],list) else [record[key]]
                for value in values:
                    for k,v in value.items():
                        if v==str(path):value[k]=name
            for layer in ['L1','L2','L3','L5','L6']:
                record['layer_health'][layer]=row.get(layer+'_error','ok')
            record['layer_health']['L4']='Not requested. No external calls.'
            records.append(record)
            out=output/(record['paper_id']+'.html')
            grade.render_html(record,out)
            write(out.with_suffix('.json'),record)
            pages.append(dict(name=name,file=out.name,html=encode(out.read_bytes())))
        corpus=output/f'paper_intelligence_{run}.json'
        write(corpus,dict(schema_version=grade.SCHEMA_VERSION,run_id=run,generated_at=grade.utc_now(),source='Dashboard text',paper_count=len(records),papers=records))
        workbook=corpus.with_suffix('.xlsx')
        grade.write_workbook(records,workbook)
        book=openpyxl.load_workbook(workbook)
        # Only the original computed columns may contain executable formulas.
        for sheet in book:
            for cells in sheet.iter_rows():
                for c in cells:
                    if c.data_type=='f' and not (c.row>=6 and ((sheet.title=='Dashboard' and c.column in (7,8,9,10)) or (sheet.title=='Rubric' and c.column in (10,11)))):
                        c.data_type='s'
        book.save(workbook)
        write(output/f'manifest_{run}.json',dict(schema_version=grade.SCHEMA_VERSION,run_id=run,paper_count=len(records),workbook=workbook.name,corpus_json=corpus.name,corpus_json_sha256=grade.sha256_file(corpus),workbook_sha256=grade.sha256_file(workbook),files={p.name:grade.sha256_file(p) for p in output.iterdir()}))
        return dict(sheets=book.sheetnames,excel=encode(workbook.read_bytes()),pages=pages,bundle=pack(output.iterdir()),run=run,
                    warnings=[r['filename']+' · '+k+' '+str(v)[:90] for r in records for k,v in r['layer_health'].items() if k!='L4' and v!='ok'])
