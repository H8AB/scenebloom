"""Offline checks for the release allowlist and explicitly supplied review files.
Only categories and relative locations are reported. Review image pixels separately.
"""
from pathlib import Path
import base64, hashlib, json, re, struct, sys, zipfile, zlib
import xml.etree.ElementTree as XML

SLUG='h8ab-scenebloom-cn'
VERSION='0.2.4'
PUBLIC=set('''LICENSE README.md README.zh-CN.md SKILL.md package.json
assets/luma-lamp.svg references/scene-format.md scripts/render.mjs scripts/serve.mjs
src/scene.mjs src/render.mjs src/materials.mjs web/app.mjs web/i18n.mjs web/placement.mjs web/index.html web/style.css'''.split())
for lang in ['', '.zh-CN']:
    for ext in ['.json','.md','.png','-rendered.svg']:
        PUBLIC.add('examples/luma-lamp'+lang+ext)

RULES={
 'local path':r'(?i)(?:file:/{2,3}|/(?:Users|home|Volumes|private/var|var/folders|Applications|mnt|tmp)/[^\s"<>]+|[a-z]:[\\/](?:Users|Documents)\b|[~]/\S+|(?:\.workbuddy|\.codex)/)',
 'email':r'(?i)[a-z0-9_.+\-]+@[a-z0-9.\-]+\.[a-z]{2,}',
 'personal phone':r'(?<!\d)(?:\+?86[ -]?)?1[3-9]\d{9}(?!\d)',
 'identifier':r'(?i)\b(?:skill_\d{12,}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}|[a-z0-9_.-]+\.local\b|[\w.-]+@(?:github|gitlab)\.)',
 'access token':r'(?:gh[pousr]_[a-zA-Z0-9_]{18,}|github_pat_[a-zA-Z0-9_]{22,}|sk-[a-zA-Z0-9_\-]{20,}|AKIA[A-Z0-9]{16}|AKID[A-Za-z0-9]{24,}|xox[baprs]-[a-z0-9-]{12,}|eyJ[\w-]{15,}\.[\w-]{10,}\.[\w-]{8,})',
 'credential field':r'''(?i)(?:\b(?:api[_-]?key|access[_-]?token|password|cookie|secret|authorization|private[_-]?key|account[_-]?id|user[_-]?id|username|session[_-]?id|access[_-]?key)\b["']?\s*[:=]\s*["']?[^\s"'\]}]{3,}|\bbearer\s+[\w.-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)''',
 'account or signed link':r'(?i)(?:https?://[^\s/]+:[^\s/]+@|https?://(?:www\.)?(?:github|gitlab)\.com/[A-Za-z0-9_-]+/|[?&](?:signature|access_token|sig|token|key|x-amz-[a-z-]+)=)',
 'nonpublic IPv4':r'(?<![\d.])(?:10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d{1,3}\.\d{1,3}(?![\d.])'
}
def finding(category,location):
    return {'category':category,'location':location}

def png_meta(data):
    if not data.startswith(b'\x89PNG\r\n\x1a\n'):return False
    at=8
    while at+12<=len(data):
        length=struct.unpack_from('!I',data,at)[0]
        key=data[at+4:at+8]
        if key not in (b'IHDR',b'IDAT',b'IEND',b'PLTE',b'tRNS',b'sRGB',b'gAMA',b'cHRM'): return False
        at+=12+length
        if at>len(data) or zlib.crc32(data[at-length-8:at-4])!=struct.unpack_from('!I',data,at-4)[0]:return False
        if key==b'IEND':return at==len(data)
    return False

def inspect(data,name):
    errors=[]
    if name.endswith('.png'):
        return [] if png_meta(data) else [finding('PNG metadata or invalid chunk',name)]
    try:
        text=data.decode('utf-8')
    except UnicodeError:return [finding('unknown binary',name)]
    if name.endswith('.svg'):
        try:
            for node in XML.fromstring(data).iter():
                if node.tag.split('}')[-1] in ['metadata','script','foreignObject']:
                    errors.append(finding('non-graphic SVG metadata or active content',name))
                for attr,ref in node.attrib.items():
                    if not attr.endswith('href') or ref.startswith('#'): continue
                    if re.match(r'^data:image/(?:png|svg[+]xml)(?:;\s*charset=utf-8)?;base64,',ref,re.I):
                        b=base64.b64decode(ref.split(',',1)[1],validate=True)
                        errors.extend(inspect(b,name+'#embedded'+('.png' if ref.startswith('data:image/png') else '.svg')))
                    else:errors.append(finding('external image reference',name))
        except Exception:errors.append(finding('invalid graphic',name))
    # Image data has already been decoded above.
    text=re.sub(r'data:image/[a-zA-Z0-9.+-]+(?:;\s*charset=utf-8)?;base64,[a-zA-Z0-9+/=]+','',text)
    for category,rule in RULES.items():
        for match in re.finditer(rule,text):
            errors.append(finding(category,name+':'+str(1+text.count('\n',0,match.start()))))
    if name.endswith('SKILL.md'):
        if 'version: "'+VERSION+'"' not in text or 'name: '+SLUG not in text:
            errors.append(finding('skill metadata',name))
    if name.endswith('package.json') and json.loads(text)['version']!=VERSION:
        errors.append(finding('runtime version',name))
    return errors

def archive(path):
    errors=[]
    entries=[]
    with zipfile.ZipFile(path) as zip:
        if zip.comment: errors.append(finding('ZIP comment','archive'))
        if sorted(zip.namelist())!=sorted(SLUG+'/'+name for name in PUBLIC):
            errors.append(finding('unexpected/missing/duplicate entries','archive'))
        for index,item in enumerate(zip.infolist()):
            short=item.filename[len(SLUG)+1:]
            if short not in PUBLIC:
                errors.append(finding('unapproved path','entry '+str(index)))
                continue
            if item.extra or item.comment or item.date_time!=(1980,1,1,0,0,0) or item.external_attr>>16!=0o100644:
                errors.append(finding('ZIP metadata',short))
            data=zip.read(item)
            errors.extend(inspect(data,short))
            entries.append(dict(file=short,bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
    return dict(sha256=hashlib.sha256(Path(path).read_bytes()).hexdigest(),entries=entries,findings=errors)

def tree(root):
    root=Path(root)
    errors=[]; files=[]
    for p in sorted(root.rglob('*')):
        loc=str(p.relative_to(root))
        if p.is_symlink() or p.name in {'.git','.env','.DS_Store','_skillhub_meta.json','__MACOSX','node_modules','__pycache__'}:
            errors.append(finding('private or unapproved entry',loc)); continue
        if p.is_file():
            files.append(loc)
            errors.extend(inspect(p.read_bytes(),loc))
    return dict(files=files,findings=errors)
if __name__=='__main__':
    result=archive(sys.argv[1]) if sys.argv[1].endswith('.zip') else tree(sys.argv[1])
    print(json.dumps(result,ensure_ascii=False,indent=2))
    sys.exit(1 if result['findings'] else 0)
