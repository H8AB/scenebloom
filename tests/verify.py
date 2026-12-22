"""Local acceptance run. Supply an empty output directory. No installation or account needed."""
from pathlib import Path
import hashlib, xml.etree.ElementTree as ET
import tempfile, struct, zlib, subprocess, json, sys, os, shutil, base64
from playwright.sync_api import sync_playwright

source=Path(__file__).resolve().parents[1]
app=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else source
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
assert not any(out.iterdir()), 'Use an empty evidence directory'
tmp=tempfile.TemporaryDirectory()
root=Path(tmp.name)
def dump(name,obj):
    (out/name).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
def block(key,b):
    return struct.pack('!I',len(b))+key+b+struct.pack('!I',zlib.crc32(key+b))
def synthetic(name,rgb):
    def color(x,y):
        if 45<=x<195 and 48<=y<195:
            if y<64: return (32,68,57)
            if 64<=x<176 and 101<=y<147: return (242,242,223)
            return rgb
        return (248,249,246)
    pixels=b''.join(b'\x00'+b''.join(bytes(color(x,y)) for x in range(240)) for y in range(240))
    b=b'\x89PNG\r\n\x1a\n'+block(b'IHDR',struct.pack('!2I5B',240,240,8,2,0,0,0))
    (root/name).write_bytes(b+block(b'IDAT',zlib.compress(pixels))+block(b'IEND',b''))
for file,c in [('front.png',(76,137,104)),('spare.png',(24,101,177)),('lamp.png',(222,171,60)),('unused.png',(231,137,99))]:
    synthetic(file,c)
(root/'link.png').symlink_to('unused.png')
(root/'bad.png').write_bytes(b'not a picture')
scene={'mode':'product','version':1,'language':'zh-CN','canvas':{'width':1200,'height':1200,'background':'#FAFAFA'},
       'elements':[{'id':'photo','type':'image','x':60,'y':60,'width':1080,'height':1080,'src':'asset:front'},
                   {'id':'feature','type':'text','x':508,'y':654,'text':'绿色','fontSize':80,'color':'#164334'}]}
def save_scene(name,src):
    value=json.loads(json.dumps(scene))
    value['elements'][0]['src']=src
    (root/name).write_text(json.dumps(value))
save_scene('labels.json','asset:front')
save_scene('path.json','unused.png')
save_scene('remote.json','https://example.invalid/unused.png')
runs=[]
def cli(case,args,status,reads=(),opened=None):
    cmd=['node','--import',str(source/'tests/observe.mjs'),str(app/'scripts/render.mjs')]+args
    result=subprocess.run(cmd,cwd=root,capture_output=True,text=True,timeout=10)
    io=[json.loads(line) for line in result.stderr.splitlines()]
    modules={"package/" + f for f in ["scripts/render.mjs","src/scene.mjs","src/materials.mjs","src/render.mjs"]}
    startup=[i for i in io if i["target"] in modules and i["op"] in ("realpathSync","readFileSync","openSync")]
    io=[i for i in io if i not in startup]
    obj=json.loads(result.stdout)
    runs.append(dict(case=case,command=['node','scripts/render.mjs']+args,exit=result.returncode,modules=sorted({i["target"] for i in startup}),io=io,stdout=obj))
    assert obj['status']==status and result.returncode==(2 if status=='blocked' else 0),case
    assert [i['target'] for i in io if i['op']=='handle.readFile']==list(reads),case
    assert [i['target'] for i in io if i['op']=='open']==list(opened if opened!=None else reads),case
    assert all(i['op'] in ('open','handle.readFile','mkdir','writeFile') for i in io),case
    if status!='rendered' and case!='阻止覆盖既有文件':
        assert all(i['op'] not in ('mkdir','writeFile') for i in io),case
        return
    if case=='阻止覆盖既有文件': return
    for file in obj['files']:
        path=root/args[args.index('--out')+1]/file
        data=path.read_text()
        assert 'data:image/' in data and str(root) not in data
        if obj['mode']=='product':
            assert all(x not in data for x in ['LUMA','亮度','触控','调光','luma-lamp','虚构演示'])
        else: assert 'data-notice="true"' in data
        if case=='实际绑定与确认': assert '绿色' in data
        if case=='实际绑定与确认' and file.endswith('.svg'): shutil.copyfile(path,out/'synthetic-product.svg')
    return obj

def verify_cli():
    a=['--asset','front=front.png']
    b=['--scene','labels.json']+a
    cli('无附件，存在同名和无关图片',[],'waiting')
    cli('只有场景，没有授权图',['--scene','labels.json','--out','nothing'],'waiting')
    cli('明确附件',a+['--out','photo'],'rendered',['front.png'])
    cli('文件不存在',['--asset','front=absent.png','--out','missing'],'blocked',[],['absent.png'])
    cli('取消优先',b+['--out','abort','--cancel'],'cancelled')
    cli('伪图片',['--asset','front=bad.png','--out','bad'],'blocked',['bad.png'])
    cli('拒绝文件链接',['--asset','front=link.png','--out','link'],'blocked',[],['link.png'])
    cli('禁止场景读取相邻文件',['--scene','path.json']+a+['--out','path'],'blocked',['path.json'])
    cli('禁止远程引用',['--scene','remote.json']+a+['--out','url'],'blocked',['remote.json'])
    cli('清单不一致',['--scene','labels.json','--asset','back=front.png','--out','diff'],'blocked',['labels.json'])
    cli('未确认卖点',b+['--out','unconfirmed'],'blocked',['labels.json'])
    cli('实际绑定与确认',b+['--fact','绿色','--out','confirmed'],'rendered',['labels.json','front.png'])
    cli('禁止演示混入附件',a+['--demo','zh-CN','--out','mixed'],'blocked')
    for lang,suffix in [('zh-CN','.zh-CN'),('en','')]:
        name='luma-lamp'+suffix
        cli('明确演示 '+lang,['--demo',lang,'--out',lang],'rendered',['package/examples/'+name+'.json','package/assets/luma-lamp.svg'])
    save_scene("embedded.json","data:image/png;base64,"+base64.b64encode((root/"front.png").read_bytes()).decode())
    cli('项目内嵌图显式授权',['--project','embedded.json','--fact','绿色','--out','embed'],'rendered',['embedded.json'])
    cli('拒绝项目自行授权',['--project','embedded.json','--out','nofact'],'blocked',['embedded.json'])
    cli('禁止附件模式偷带内嵌图',['--scene','embedded.json']+a+['--out','inline'],'blocked',['embedded.json'])
    cli('阻止覆盖既有文件',a+['--out','photo'],'blocked',['front.png'])
    no_copy = dict(scene,title='绿色包装',description='项目备注',elements=scene['elements'][:1])
    (root/'name.json').write_text(json.dumps(no_copy))
    cli('仅项目名和说明，无文案无需确认',['--scene','name.json']+a+['--out','name'],'rendered',['name.json','front.png'])
    for fmt in ('svg','html'):
        exported=(root/'name'/('product.'+fmt)).read_text()
        assert '绿色包装' not in exported and '项目备注' not in exported
    dump('cli.json',runs)
    print('CLI PASS',len(runs))
verify_cli()

def verify_browser(server,pw):
    browser=pw.chromium.launch(headless=True,channel='chrome',args=['--disable-background-networking','--no-first-run'])
    ctx=browser.new_context(locale='zh-CN',viewport={'width':1320,'height':900},accept_downloads=True,service_workers='block')
    page=ctx.new_page()
    page.set_default_timeout(5000)
    events=[]; cases=[]; faults=[]; accept=[True]; external=[]
    def route(r):
        u=r.request.url
        if u.startswith(server+'/'):
            events.append(['http',r.request.method,u[len(server)+1:]])
            return r.continue_()
        if u.startswith(('blob:','data:')): return r.continue_()
        external.append('blocked')
        r.abort()
    ctx.route('**/*',route)
    page.on('pageerror',lambda e:faults.append(e.name))
    def dialog(d):
        events.append(['dialog',d.message,'accepted' if accept[0] else 'declined'])
        d.accept() if accept[0] else d.dismiss()
    page.on('dialog',dialog)
    page.on('download',lambda d:events.append(['download',d.suggested_filename]))
    page.expose_function('recordFile', lambda method,n:events.append([method,n]))
    page.add_init_script("""{
      const old = FileReader.prototype.readAsDataURL;
      FileReader.prototype.readAsDataURL = function(x){
        window.recordFile("FileReader.readAsDataURL",x.name || "bundled-lamp");
        return old.call(this,x)
      };
      const text = File.prototype.text;
      File.prototype.text = function(){ window.recordFile("File.text",this.name);return text.call(this) };
    }""")
    def check(name,expected,files=()):
        page.wait_for_timeout(70)
        assert not faults and not external, (name,faults,len(external))
        assert [e[1] for e in events if e[0] in ('FileReader.readAsDataURL','File.text')]==list(files),name
        if not expected.startswith('demo'):
            assert not any(e[0]=='http' and e[2].startswith(('examples/','assets/')) for e in events),name
        mode=page.locator('#mode').text_content()
        if expected.startswith('demo'):
            assert '虚构演示' in mode or 'Fictional demo' in mode,name
            assert page.locator('#stage [data-notice]').count()==1
        if expected=='waiting':
            assert page.locator('#welcome').is_visible() and not page.locator('#stage svg').count()
        if expected=='product':
            assert mode in ('真实商品','Real product')
            text=page.locator('body').inner_text()+page.locator('#stage').inner_html()+page.locator('#scene-title').input_value()
            assert all(v not in text for v in ['LUMA','调光','漫射','亮度','HOME','luma-lamp','Three light levels','Touch dimmer']),name
        cases.append(dict(case=name,events=list(events),mode=mode or 'waiting',
                status=page.locator('#status' if mode else '#start-status').text_content(),
                notice=page.locator('#stage [data-notice]').all_text_contents(),
                visible_layers=page.locator('#stage svg [data-element-id] text').all_text_contents(),
                confirmation=page.is_checked('#confirm') if page.is_visible('#confirm') else None,
                controls={fmt:page.is_enabled('#save-'+fmt) for fmt in ('png','svg','json')} if mode else {},
                export_enabled=page.is_visible('#save-png') and page.is_enabled('#save-png')))
        events.clear()
    def click(s): page.locator(s).click()
    def demo():
        click('#start-demo')
        page.wait_for_selector('#stage [data-notice]')
    def save(fmt,file):
        if fmt!='png': click('.advanced-actions summary')
        with page.expect_download() as dl: click('#save-'+fmt)
        dl.value.save_as(file)
    def choose(selector,file):
        page.locator(selector).set_input_files(root/file)
    def real():
        page.locator('#mode').filter(has_text='真实商品').wait_for()
    def snap(name):
        page.mouse.move(0,0)
        page.screenshot(path=out/(name+'.png'),animations='disabled')
    def export_demo(lang):
        suffix='.zh-CN' if lang=='zh-CN' else ''
        label='虚构演示' if suffix else 'Fictional demo'
        name='luma-lamp'+suffix
        save('svg',root/(name+'-rendered.svg'))
        save('png',root/(name+'.png'))
        save('json',root/(name+'.json'))
        obj=json.loads((root/(name+'.json')).read_text())
        assert obj['mode']=='demo' and label in obj['title']
        svg=(root/(name+'-rendered.svg')).read_text()
        assert label in svg and 'data:image/svg+xml' in svg and 'data-notice="true"' in svg
        png=(root/(name+'.png')).read_bytes()
        assert struct.unpack('!II',png[16:24])==(1200,1200)
        # Verify pixels from the actual downloaded PNG, including white text on the dark notice.
        hits=page.evaluate("""async (s) => {
            const img=new Image(); img.src=s; await img.decode();
            const c=document.createElement('canvas'); c.width=c.height=1200;
            const cx=c.getContext('2d');cx.drawImage(img,0,0);
            const data=cx.getImageData(855,31,280,42).data;
            let brown=0, white=0;
            for(let i=0;i<data.length;i+=4){
              if(data[i]===99 && data[i+1]===48 && data[i+2]===23) brown++;
              if(data[i]===255 && data[i+1]===255 && data[i+2]===255) white++;
            }
            return [brown,white]
        }""",'data:image/png;base64,'+base64.b64encode(png).decode())
        assert hits[0]>2000 and hits[1]>100,hits
        events.append(['PNG notice pixels',*hits])
        for ext in ('.png','-rendered.svg'):
            dest=out/(name+ext)
            shutil.copyfile(root/(name+ext),dest)
    events.append(['synthetic input SHA-256',hashlib.sha256((root/'front.png').read_bytes()).hexdigest()])
    page.goto(server)
    page.wait_for_selector('#start-demo')
    page.select_option('#language','en')
    page.select_option('#language','zh-CN')
    assert '还没收到' in page.locator('#welcome').inner_text()
    snap('01-start')
    check('缺图首屏及中英文切换','waiting')
    page.locator('#photo-input').set_input_files([])
    check('文件选择器未提供文件','waiting')
    choose('#photo-input','bad.png')
    check('损坏的输入，停留并提示','waiting',['bad.png'])
    choose('#photo-input','front.png')
    real()
    assert page.locator('#layer-count').inner_text()=='1'
    assert page.is_enabled('#save-png')
    check('直接选择一张合成图','product',['front.png'])
    click('#stop')
    check('取消并清空','waiting')
    demo()
    snap('02-demo')
    export_demo('zh-CN')
    check('明确选择中文演示并导出 SVG、PNG、JSON','demo',['bundled-lamp'])
    page.fill('#scene-title','')
    page.select_option('#scene-ratio','1600x900')
    click('[data-id="brand"]')
    click('#delete-element')
    page.select_option('#language','en')
    page.select_option('#language','zh-CN')
    check('编辑标题、删除品牌、切换语言和画幅后仍标识','demo')
    click('[data-id="lamp"]')
    accept[0]=False
    choose('#replace-image-input','front.png')
    check('拒绝切换，不读选中图','demo')
    accept[0]=True
    choose('#replace-image-input','front.png')
    real()
    snap('03-clean-product')
    save('json',root/'clean.json')
    obj=json.loads((root/'clean.json').read_text())
    assert len(obj['elements'])==1 and obj['mode']=='product' and not obj['title'] and not obj['evidence'] and not obj['description']
    assert obj['canvas']['width']==1200 and obj['elements'][0]['src'].startswith('data:image/png;')
    check('从演示替换为真实图，编辑源只留一张图','product',['front.png'])
    def export_state(allowed, review, checked=False):
        for kind in ('png','svg','json'):
            assert page.is_enabled('#save-'+kind) == allowed, kind
        assert page.is_visible('#confirm') == review
        assert page.is_checked('#confirm') == checked
        assert bool(page.locator('#stage [data-notice]').count()) == (not allowed)
    def visible_copy(lines):
        assert page.locator('#stage svg [data-element-id] text').all_text_contents() == lines
    def export_set(stem,lines,name):
        visible_copy(lines)
        for fmt in ['svg','json','png']:
            save(fmt,root/(stem+'.'+fmt))
        data=json.loads((root/(stem+'.json')).read_text())
        assert data['title']==name
        assert [el['text'] for el in data['elements'] if el['type'] in ('callout','text')]==lines
        svg=(root/(stem+'.svg')).read_text()
        assert name not in svg and '待确认文案' not in svg and 'LUMA' not in svg
        assert [''.join(t.itertext()) for t in ET.fromstring(svg).iter('{http://www.w3.org/2000/svg}text')]==lines
        png=(root/(stem+'.png')).read_bytes()
        assert struct.unpack('!II',png[16:24])==(1200,1200)
        events.append(['downloaded PNG SHA-256',hashlib.sha256(png).hexdigest()])
    def compare_pixels(a,b,box):
        # Compare decoded samples from two actual browser downloads within a fixed region.
        encoded=['data:image/png;base64,'+base64.b64encode((root/(s+'.png')).read_bytes()).decode() for s in (a,b)]
        result=page.evaluate("""async ([pair,box])=>{
          const c=document.createElement('canvas'); c.width=c.height=1200;
          const cx=c.getContext('2d',{willReadFrequently:true});
          const data=[];
          for(const src of pair){
            const img=new Image(); img.src=src; await img.decode();
            cx.clearRect(0,0,1200,1200); cx.drawImage(img,0,0);
            data.push(cx.getImageData(0,0,1200,1200).data);
          }
          const [x,y,w,h]=box;
          let changed=0, other=0;
          for(let i=0;i<data[0].length;i+=4){
            let idx=i/4;
            if([0,1,2,3].every(k=>data[0][i+k]===data[1][i+k])) continue;
            let u=idx%1200, v=Math.floor(idx/1200);
            if(u>=x && u<x+w && v>=y && v<y+h) changed++;
            else other++;
          }
          return {changed,other};
        }""",[encoded,box])
        events.append(['PNG pixel comparison',a,b,box,result])
        assert result['other']==0, result
        return result['changed']
    export_state(True,False)
    save('png',root/'base.png')
    page.fill('#scene-title','绿色包装')
    assert '不入图' in page.locator('[for="scene-title"]').inner_text()
    assert '绿色包装' not in page.inner_text('#evidence-text')
    export_state(True,False)
    snap('04-name-only')
    export_set('metadata',[],'绿色包装')
    assert compare_pixels('base','metadata',[0,0,1200,1200])==0
    assert (root/'base.png').read_bytes()==(root/'metadata.png').read_bytes()
    check('仅改项目名称，确认框隐藏，导出像素不变','product')
    click('#stop')
    choose('#file-input','metadata.json')
    real()
    export_state(True,False)
    assert page.input_value('#scene-title')=='绿色包装'
    visible_copy([])
    check('重新打开只有项目名称的可编辑项目','product',['metadata.json'])
    page.select_option('#language','en')
    assert 'off canvas' in page.locator('[for="scene-title"]').inner_text()
    page.select_option('#language','zh-CN')
    click('#add-callout')
    assert page.is_disabled('#confirm')
    export_state(False,True)
    page.fill('#prop-text','绿色')
    # Place the leader on green pixels of this synthetic sample.
    click('.advanced-properties summary')
    page.fill('#prop-targetY','420')
    click('.advanced-properties summary')
    export_state(False,True)
    visible_copy(['绿色'])
    assert page.locator('#stage [data-element-id^="callout-"]').count()==1
    check('新增标注，确认前锁定三种导出','product')
    page.check('#confirm')
    export_state(True,True,True)
    export_set('approved',['绿色'],'绿色包装')
    assert compare_pixels('metadata','approved',[465,390,560,350])>1000
    check('首次确认，实际导出含绿色标注的图片和项目','product')
    page.fill('#scene-title','包装方案 A')
    export_state(True,True,True)
    assert '包装方案 A' not in page.inner_text('#evidence-text')
    save('png',root/'renamed.png')
    assert (root/'renamed.png').read_bytes()==(root/'approved.png').read_bytes()
    assert page.inner_text('#status')=='PNG 已导出'
    check('确认后给项目改名，保留图上文案确认','product')
    page.fill('#prop-text','绿色外包装')
    export_state(False,True)
    visible_copy(['绿色外包装'])
    assert page.is_enabled('#confirm')
    assert page.inner_text('#status')==''
    snap('05-edited-pending')
    check('修改标注，撤销旧确认，锁定 PNG、SVG、JSON','product')
    page.check('#confirm')
    export_state(True,True,True)
    export_set('reconfirmed',['绿色外包装'],'包装方案 A')
    assert compare_pixels('approved','reconfirmed',[730,588,250,90])>100
    snap('06-reconfirmed')
    check('重新确认，三种导出均为更新标注','product')
    click('#add-heading')
    assert page.input_value('#prop-text')==''
    export_state(False,True)
    page.fill('#prop-text','绿色包装')
    export_state(False,True)
    visible_copy(['绿色外包装','绿色包装'])
    page.check('#confirm')
    export_state(True,True,True)
    export_set('heading',['绿色外包装','绿色包装'],'包装方案 A')
    assert compare_pixels('reconfirmed','heading',[60,75,650,110])>100
    snap('07-visible-heading')
    check('添加图上标题，确认后可见且导出到画面','product')
    page.fill('#prop-text','绿色包装样品')
    export_state(False,True)
    click('#delete-element')
    export_state(False,True)
    visible_copy(['绿色外包装'])
    page.check('#confirm')
    export_state(True,True,True)
    check('改图上标题与删除图层均需核实剩余标注','product')
    for stem in ['metadata','approved','reconfirmed','heading']:
        for fmt in ['png','svg','json']:
            f=root/(stem+'.'+fmt)
            shutil.copyfile(f,out/f.name)
    click('[data-id="product"]')
    choose('#replace-image-input','spare.png')
    page.locator('#confirm:not(:checked)').wait_for()
    assert page.is_disabled('#save-png')
    check('同项目换图重新核实','product',['spare.png'])
    click('#stop')
    choose('#file-input','approved.json')
    real()
    assert page.is_disabled('#save-json')
    check('重新打开项目不继承上次确认','product',['approved.json'])
    click('#stop')
    # Check actual mouse drags and exported bytes, independently of the slot function.
    def geometry():
        return page.locator('#stage svg').evaluate("""svg=>{
          const matrix=svg.getScreenCTM();
          const box=node=>{
            const b=node.getBoundingClientRect();
            return [Math.round((b.x-matrix.e)/matrix.a),Math.round((b.y-matrix.f)/matrix.d),
                    Math.round(b.width/matrix.a),Math.round(b.height/matrix.d)];
          };
          const selected=svg.querySelector('g.selected');
          const others=[...svg.querySelectorAll('g[data-element-id], g[data-notice]')].filter(n=>n!==selected);
          return {active:box(selected.querySelector('rect:not([data-editor-guide])')||selected.querySelector('text')),
            others:others.map(n=>box(n.querySelector('rect')||n.querySelector('text'))),
            title:selected.querySelector('text').textContent,
            scale:matrix.a};
        }""")
    def unchanged_layers():
        # Compare model coordinates exactly, without viewport-dependent font rounding.
        return page.locator('#stage svg').evaluate("""svg=>[...svg.querySelectorAll('[data-element-id]:not(.selected)')].map(n=>{
          const item=n.querySelector('rect,text')||n;
          return ['x','y','x1','y1','x2','y2','transform'].map(k=>item.getAttribute(k));
        })""")
    def position():
        return [float(page.input_value('#prop-'+k)) for k in ('x','y')]
    def clear_box(info):
        x,y,w,h=info['active']
        assert 0<=x<x+w<=1200 and 0<=y<y+h<=1200,info
        for a,b,c,d in info['others']:
            assert x+w<=a or a+c<=x or y+h<=b or b+d<=y, info
        assert page.locator('#move-hint.active').count() and '虚线' in page.inner_text('#move-hint')
        assert page.locator('[data-editor-guide]').count()==1
    def region(info):
        x,y,w,h=info['active']
        return [x-5,y-5,w+10,h+10]
    def stage_capture(stem):
        page.mouse.move(0,0)
        page.locator('#stage svg').screenshot(path=out/(stem+'.png'))
    def verify_saved(stem,label,coords,is_demo):
        for fmt in ('svg','json','png'):
            f=root/(stem+'.'+fmt)
            save(fmt,f)
            shutil.copyfile(f,out/f.name)
        data=json.loads((root/(stem+'.json')).read_text())
        svg=(root/(stem+'.svg')).read_text()
        text=data['elements'][-1]
        assert data['mode']==('demo' if is_demo else 'product')
        assert [text['x'],text['y']]==coords and text['text']==label
        assert ('虚构演示' in svg)==is_demo and ('data-notice="true"' in svg)==is_demo
        assert 'data-editor-guide' not in svg and 'data-editor-guide' not in json.dumps(data)
        assert '待确认文案' not in svg
        if not is_demo:
            assert len(data['elements'])==2 and 'LUMA' not in svg and '测试标题' not in svg
        items=ET.fromstring(svg).findall('{*}g')
        text_node=next(n for n in items if n.get('data-element-id')==text['id']).find('{*}text')
        assert ''.join(text_node.itertext())==label
        assert [float(k) for k in text_node.get('transform')[10:-1].split()]==coords
        assert struct.unpack('!II',(root/(stem+'.png')).read_bytes()[16:24])==(1200,1200)
    results=[]
    demo()
    check('摆放测试，主动打开虚构演示','demo',['bundled-lamp'])
    for mode,first,revised,delta in [('demo','测试标题','测试文案',(142,-48)),('product','绿色包装','绿色外包装',(336,48))]:
        is_demo=mode=='demo'
        if not is_demo:
            choose('#photo-input','front.png')
            real()
            assert page.locator('#layer-count').inner_text()=='1'
            assert not page.locator('[data-editor-guide]').count()
            export_state(True,False)
            check('从已拖动的演示切换到合成商品，清空图层与辅助框','product',['front.png'])
        base=mode+'-base'
        save('png',root/(base+'.png'))
        click('#add-heading')
        if is_demo:
            clear_box(geometry())
        else:
            assert not page.input_value('#prop-text') and page.is_disabled('#confirm')
            export_state(False,True)
        page.fill('#prop-text',first)
        initial=geometry()
        assert initial['title']==first
        clear_box(initial)
        start=position()
        stage_capture(mode+'-initial')
        if is_demo:
            assert page.is_hidden('#confirm') and '虚构演示' in page.inner_text('#mode')
        else:
            export_state(False,True)
            check('合成商品标题已入图，核实前阻止下载',mode)
            page.check('#confirm')
            export_state(True,True,True)
        save('png',root/(mode+'-still.png'))
        pixels=compare_pixels(base,mode+'-still',region(initial))
        assert pixels>100
        check(mode+' 新标题与现有文案和角标分离，导出可见',mode)

        unchanged=unchanged_layers()
        prior_drag=geometry()
        assert position()==start
        clear_box(prior_drag)
        guide=page.locator('#stage [data-editor-guide]').bounding_box()
        x,y=[guide[k]+guide[d]/2 for k,d in [('x','width'),('y','height')]]
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+delta[0]*prior_drag['scale'],y+delta[1]*prior_drag['scale'],steps=10)
        page.mouse.up()
        assert page.evaluate('!window.getSelection().toString()')
        moved=geometry()
        clear_box(moved)
        end=position()
        assert all(abs(b-a-d)<=2 for a,b,d in zip(start,end,delta)),[start,end,delta]
        assert all(abs(b-a-d)<=2 for a,b,d in zip(prior_drag['active'],moved['active'],delta)),[prior_drag,moved]
        assert unchanged_layers()==unchanged and moved['title']==first,[prior_drag,moved]
        if not is_demo: export_state(True,True,True)
        stage_capture(mode+'-dragged')
        verify_saved(mode+'-moved',first,end,is_demo)
        moved_pixels=compare_pixels(base,mode+'-moved',region(moved))
        assert moved_pixels>100
        check(mode+' 鼠标拖动后，三种导出一致且无虚线框',mode)
        page.fill('#prop-text',revised)
        assert position()==end
        edited=geometry()
        clear_box(edited)
        if not is_demo:
            export_state(False,True)
            snap('placement-review')
            check('手动定位后改字，保留位置并重新锁定三种导出',mode)
            page.check('#confirm')
            export_state(True,True,True)
        else:
            assert page.is_hidden('#confirm') and page.is_enabled('#save-png')
        verify_saved(mode+'-edited',revised,end,is_demo)
        edited_pixels=compare_pixels(base,mode+'-edited',region(edited))
        assert edited_pixels>100 and compare_pixels(mode+'-moved',mode+'-edited',region(edited))>100
        check(mode+' 改字后复核导出像素与位置',mode)
        results.append(dict(mode=mode,before=initial,after=moved,edited=edited,anchor_before=start,
            anchor_after=end,changed_pixels=[pixels,moved_pixels,edited_pixels],outside_changes=0))
        for control,label in [('heading','第二标题'),('text','补充文字'),('callout','标注一'),('callout','标注二')]:
            click('#add-'+control)
            page.fill('#prop-text',label)
            clear_box(geometry())
        stage_capture(mode+'-multiple')
        check(mode+' 连续添加标题、文本和两个标注',mode)
        click('#add-heading')
        page.fill('#prop-text','长文字'*10)
        assert page.locator('#move-hint.warning').count()==1
        assert '超出画布' in page.inner_text('#move-hint')
        page.fill('#prop-text','短标题')
        clear_box(geometry())
        check(mode+' 超长标题提示手调，改短后恢复',mode)
    dump('placement.json',results)
    click('#stop')
    check('摆放测试结束，取消并清空','waiting')
    for ratio in ('1600x900','1200x1500'):
        demo()
        page.select_option('#scene-ratio',ratio)
        click('#add-heading')
        page.fill('#prop-text','测试标题')
        assert page.locator('#move-hint.active').count()
        w,h=map(int,ratio.split('x'))
        g=geometry()
        x,y,b,c=g['active']
        assert 0<=x<x+b<=w and 0<=y<y+c<=h
        for left,top,bw,bh in g['others']:
            assert x+b<=left or left+bw<=x or y+c<=top or top+bh<=y, g
        click('.advanced-properties summary')
        page.fill('#prop-x',str(80*w/1200))
        page.fill('#prop-y',str(185*h/1200))
        pinned=position()
        page.fill('#prop-text','手动摆放')
        assert position()==pinned and page.locator('#move-hint.warning').count()
        check('虚构演示 '+ratio+' 标题避让，手调坐标后重叠只提示','demo',['bundled-lamp'])
        click('#stop')
    choose('#photo-input','front.png')
    real()
    coords=[]
    for filename in ['spare.png','lamp.png']:
        choose('#image-input',filename)
        page.locator('#layer-count').filter(has_text=str(2+len(coords))).wait_for()
        assert page.locator('#move-hint.active').count()
        coords.append(position())
    (x1,y1),(x2,y2)=coords
    assert abs(x2-x1)>=480 or abs(y2-y1)>=480
    assert all(0<=v<=720 for pair in coords for v in pair)
    export_state(True,False)
    check('合成商品连续追加两张合成辅图，无文案可导出','product',['front.png','spare.png','lamp.png'])
    click('#stop')
    for f in ['path.json','remote.json','labels.json']:
        choose('#file-input',f)
        check('拒绝未绑定或外部引用 '+f,'waiting',[f])
    accept[0]=False
    choose('#file-input','luma-lamp.zh-CN.json')
    check('打开演示项目但未同意进入','waiting',['luma-lamp.zh-CN.json'])
    accept[0]=True
    page.select_option('#language','en')
    demo()
    export_demo('en')
    check('主动选择英文演示和三种导出','demo',['bundled-lamp'])
    page.select_option('#language','zh-CN')
    choose('#image-input','front.png')
    real()
    assert page.locator('#layer-count').inner_text()=='1'
    check('演示中的添加图片入口重新建项目','product',['front.png'])
    click('#stop')
    demo()
    check('再次选择演示','demo',['bundled-lamp'])
    choose('#photo-input','front.png')
    real()
    check('换用新商品入口清空演示','product',['front.png'])
    click('#stop')
    # Delay only the test page's first demo request and cancel before continuation.
    page.evaluate("""() => {
      const actual=window.fetch;
      window.fetch=async (...args) => {
        if (String(args[0]).includes('examples/')) await new Promise(resolve=>window.unblock=resolve);
        return actual(...args);
      };
    }""")
    click('#start-demo')
    assert page.evaluate('!!window.unblock')
    click('#stop')
    page.evaluate("window.unblock()")
    page.wait_for_timeout(200)
    assert not any(e[0]=='download' for e in events)
    check('等待演示期间取消，延迟回调不恢复场景','waiting')
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    check('手机宽度首屏','waiting')
    page.set_viewport_size({'width':1320,'height':900})
    choose('#photo-input','front.png')
    real()
    check('为取消导出准备合成图','product',['front.png'])
    page.evaluate("""() => {
      const old=HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob=function(callback,kind){
        window.finishBlob=()=>old.call(this,callback,kind)
      };
    }""")
    click('#save-png')
    for _ in range(50):
        if page.evaluate('!!window.finishBlob'): break
        page.wait_for_timeout(20)
    assert page.evaluate('!!window.finishBlob')
    click('#stop')
    page.evaluate('window.finishBlob()')
    page.wait_for_timeout(300)
    assert not any(e[0]=='download' for e in events)
    check('PNG 生成期间取消，延迟回调不下载','waiting')
    dump('browser.json',dict(engine='Chrome '+browser.version,external_requests=len(external),
                           page_errors=len(faults),cases=cases))
    print('BROWSER PASS',len(cases),browser.version)
    browser.close()

server=subprocess.Popen(['node',str(app/'scripts/serve.mjs')],cwd=root,env={**os.environ,'PORT':'0'},
                        stdout=subprocess.PIPE, text=True)
try:
    url=server.stdout.readline().strip()
    assert url.startswith('http://127.0.0.1:')
    with sync_playwright() as pw: verify_browser(url,pw)
finally:
    server.terminate()
    server.wait()
tmp.cleanup()
