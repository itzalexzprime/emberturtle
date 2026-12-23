"""Start page, theme editor, features and hostile input. Usage: python tests/startpage.py <EmberTurtle folder>"""
import time,sys; from harness import *
import http.server,threading,functools
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B=os.path.abspath(sys.argv[1])
W='const w=Services.wm.getMostRecentWindow("navigator:browser");'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+"/docs")); threading.Thread(target=s.serve_forever,daemon=True).start()
def C(e,js):
    e.cmd('Marionette:SetContext',{'value':'content'})
    try: return e.cmd('WebDriver:ExecuteAsyncScript',{'script':'const done=arguments[arguments.length-1];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=s=>document.querySelector(s);const Store=window.wrappedJSObject?.Store;(async()=>{'+js+'})().then(done,x=>done("ERR "+x+x.stack));','args':[]})['value']
    finally: e.cmd('Marionette:SetContext',{'value':'chrome'})
def errs(e): return e.js('return Services.console.getMessageArray().map(m=>(m.errorMessage||m.message||"")+" @"+(m.sourceName||"")+":"+m.lineNumber).filter(t=>/emberturtle\\/|EmberTurtle|home\\//i.test(t)&&!/Request for font|addons.xpi|WARN/.test(t)).slice(-12)')
bad=0
def ck(n,ok,info=''):
    global bad; ok=bool(ok) and not str(info).startswith('ERR'); bad+=not ok; print(('ok   ' if ok else 'FAIL ')+n,'' if ok else info,flush=True)
F=('clock','turtle','animations','clock24','icons','newtab','workspaces')
def run(m):
    e=ET(B,{'network.proxy.no_proxies_on':'127.0.0.1'},('itzalexzprime.github.io',))
    P=lambda n:e.js('const t=Services.prefs.getPrefType(args[0]);return t==32?Services.prefs.getStringPref(args[0]):t==128?Services.prefs.getBoolPref(args[0]):t==64?Services.prefs.getIntPref(args[0]):null',n)
    try:
        time.sleep(3)
        if m=='1':
            r=C(e,'$("#customize").click();$("#tab-themes").click();$("#pasteInput").value="https://itzalexzprime.github.io/emberturtle/theme.html#d80-00c2a8-4c9bff-7a2cff";$("#paste button").click();await wait(500);return [$("#themeNote").textContent,document.documentElement.dataset.theme,document.querySelectorAll(".color").length]'); ck('paste link applies',r==["Theme applied","custom",3] and P('emberturtle.colors')=='d80-00c2a8-4c9bff-7a2cff' and P('emberturtle.theme')=='custom',r)
            r=C(e,'$("#pasteInput").value="https://evil.example/#d80-00c2a8;}";$("#paste button").click();await wait(200);return $("#themeNote").textContent'); ck('bad link refused','not an' in r and P('emberturtle.colors')=='d80-00c2a8-4c9bff-7a2cff',r)
            r=C(e,'for(let i=0;i<3;i++){$(".addColor")?.click()}await wait(400);const n=document.querySelectorAll(".color input").length;const i=$(".color input");i.value="#ff0000";i.dispatchEvent(new Event("input"));await wait(400);$(".color .remove").click();await wait(400);return [n,document.querySelectorAll(".color input").length]'); ck('5 colors at most',r==[5,4],r)
            r=C(e,'$("#surprise").click();await wait(400);return document.documentElement.style.getPropertyValue("--gradient").slice(0,15)'); ck('surprise me',r=='linear-gradient',r)
            r=C(e,'$("#customize").click();$("#pins .add").click();$("#adderInput").value="example.com";$("#adder button").click();await wait(150);$("#pins .add").click();$("#adderInput").value="javascript:alert(1)";$("#adder button").click();const m=$("#message").textContent;$("#adderInput").value="github.com";$("#adder button").click();await wait(200);return [m,document.querySelectorAll(".pin").length]'); ck('pins add, bad scheme refused',r[1]==2 and r[0],r); ck('pins saved',[p['name'] for p in json.loads(P('emberturtle.pins'))]==['example.com','github.com'])
            r=C(e,'const a=$(".pin a");a.focus();a.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",altKey:true,bubbles:true}));await wait(150);const n=[...document.querySelectorAll(".name")].map(x=>x.textContent);$(".pin .remove").click();await wait(150);const c=document.querySelectorAll(".pin").length;$("#message button").click();await wait(150);return [n.slice(0,2),c,document.querySelectorAll(".pin").length]'); ck('reorder, remove, undo',r==[['github.com','example.com'],1,2],r)
        else:
            for f in F: C(e,f'$(".feature[data-feature={f}]").click();await wait(100);')
            r=C(e,'await wait(200);return [$("#clock").hidden,$("#walker").hidden,document.documentElement.classList.contains("still"),document.getAnimations().length]'); ck('all features off',r==[True,True,True,0] and all(P('emberturtle.feature.'+f)==False for f in F),r)
            ck('new tab off',e.js(W+'return w.BROWSER_NEW_TAB_URL')=='about:newtab'); 
            for f in F: C(e,f'$(".feature[data-feature={f}]").click();await wait(100);')
            r=C(e,'const r=[];const ask=(t,v)=>new Promise(res=>{const id=Math.random();const f=x=>{const d=JSON.parse(x.detail);if(d.id===id){window.removeEventListener("EmberTurtle:Reply",f);res(d.result)}};window.addEventListener("EmberTurtle:Reply",f);window.dispatchEvent(new CustomEvent("EmberTurtle:Request",{detail:JSON.stringify({id,type:t,value:v})}))});for(const [t,v] of [["set",{name:"theme",value:"x"}],["set",{name:"feature.__proto__",value:"on"}],["set",{name:"constructor",value:"x"}],["set",{name:"colors",value:"d60-ffffff;}"}],["set",null],["pins",[{name:"x",url:"javascript:1"}]],["pins",{}],["icons","x"],["nope",1]])r.push(await ask(t,v));return JSON.stringify(r)'); ck('hostile messages refused',r=='[false,false,false,false,false,false,false,{},null]',r)
            r=e.js(W+'w.BrowserCommands.openTab();await new Promise(r=>w.setTimeout(r,1500));return [w.gBrowser.currentURI.spec.endsWith("home/index.html"),w.gURLBar.value,w.gURLBar.focused]'); ck('new tab: start page, empty focused address bar',r==[True,'',True],r)
            r=e.js(W+'const {Updates}=ChromeUtils.importESModule("resource://emberturtle/Updates.sys.mjs");return [await Updates.check("0.9.0"),(await new Promise(r=>w.setTimeout(r,5200)),await Updates.check("1.1.0")),await Updates.check("1.1.0")]'); ck('update check',([x['status'] for x in r][0]=='newer' and r[1]['status']!='failed' and r[2]['status']=='wait'),r)
            e.js('Services.prefs.setStringPref("emberturtle.colors","d70-7a2cff-e8742a");Services.prefs.setStringPref("emberturtle.theme","custom")')
            leak='const f=document.createElement("iframe");document.body.append(f);const g=document.createElement("iframe");g.srcdoc="x";document.body.append(g);await wait(400);return [document,f.contentDocument,g.contentDocument].map(d=>{const c=d.defaultView.getComputedStyle(d.documentElement);return ["--et-base","--et-gradient","--et-accent","--in-content-page-background"].map(v=>c.getPropertyValue(v)).join("")}).join("")'
            e.cmd('Marionette:SetContext',{'value':'content'}); e.cmd('WebDriver:Navigate',{'url':f'http://127.0.0.1:{s.server_address[1]}/index.html'}); e.cmd('Marionette:SetContext',{'value':'chrome'})
            r=C(e,leak); ck('website cannot read the theme',r=='',r); e.js('Services.prefs.setStringPref("emberturtle.theme","ember")')
            open(SC+'/evil page.html','w').write('<title>evil</title>')
            for name,u in (('website',f'http://127.0.0.1:{s.server_address[1]}/theme.html#d70-7a2cff-e8742a-ff3d81'),('other local file','file:///'+SC.replace('\\','/')+'/evil page.html')):
                e.cmd('Marionette:SetContext',{'value':'content'}); e.cmd('WebDriver:Navigate',{'url':u}); e.cmd('Marionette:SetContext',{'value':'chrome'}); time.sleep(1)
                r=C(e,'let got="none";window.addEventListener("EmberTurtle:Reply",x=>got=x.detail);window.dispatchEvent(new CustomEvent("EmberTurtle:Request",{detail:JSON.stringify({id:1,type:"set",value:{name:"theme",value:"oled"}})}));window.dispatchEvent(new CustomEvent("EmberTurtle:Request",{detail:JSON.stringify({id:2,type:"state"})}));await wait(500);return [location.protocol,got]'); ck(name+' gets nothing',P('emberturtle.theme')=='ember' and (r[1]=='none' or json.loads(r[1])['result'] is None),r); print('    ',r)
        print(errs(e))
    finally: e.quit()
    print('failures',bad)
if __name__=='__main__':
    run('1'); run('2'); sys.exit(bool(bad))
