"""Create a reproducible, scoped WorkBuddy candidate. This never publishes or installs."""
from pathlib import Path
import io,json,sys,zipfile
from audit import SLUG,PUBLIC,archive,inspect
root=Path(__file__).resolve().parents[1]
destination=Path(sys.argv[1])
buf=io.BytesIO()
findings=[]
with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for name in sorted(PUBLIC):
        p=root/name
        if p.is_symlink() or p.parent.is_symlink() or not p.is_file():
            findings.append({'category':'missing or linked file','location':name})
            continue
        data=p.read_bytes()
        if name=='package.json':
            metadata=json.loads(data)
            metadata['scripts'].pop('test',None)
            data=(json.dumps(metadata,indent=2)+'\n').encode()
        findings.extend(inspect(data,name))
        item=zipfile.ZipInfo(SLUG+'/'+name,date_time=(1980,1,1,0,0,0))
        item.create_system=3
        item.external_attr=0o100644<<16
        item.compress_type=zipfile.ZIP_DEFLATED
        z.writestr(item,data)
if findings:
    print(json.dumps(findings))
    sys.exit(1)
with destination.open('xb') as f:f.write(buf.getvalue())
report=archive(destination)
if report['findings']:
    print(json.dumps(report['findings']))
    sys.exit(1)
print(len(report['entries']),'approved entries',report['sha256'])
