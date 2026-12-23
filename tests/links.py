"""Settings, menus and the About window must not send people to Mozilla. Usage: python tests/links.py <EmberTurtle folder> [picture folder]"""
import sys,time,json
from harness import *
B=os.path.abspath(sys.argv[1]); P=sys.argv[2] if len(sys.argv)>2 else None; bad=0
W='const w=Services.wm.getMostRecentWindow("navigator:browser");const wait=ms=>new Promise(r=>w.setTimeout(r,ms));const D=()=>w.gBrowser.contentDocument;'
SCAN='const all=(r,a=[])=>{for(const x of r.querySelectorAll("*")){a.push(x);if(x.shadowRoot)all(x.shadowRoot,a)}return a};const seen=x=>!x.checkVisibility||x.checkVisibility();'
def ck(n,ok,info=''):
    global bad; ok=bool(ok) and not str(info).startswith('ERR'); bad+=not ok; print(('ok   ' if ok else 'FAIL ')+n,'' if ok else info,flush=True)
e=ET(B,{},('itzalexzprime.github.io',))
def pane(n): e.js(W+'w.openTrustedLinkIn("about:preferences#"+args[0],"current");await wait(1500)',n)
# clicks an element and returns the address of the tab that opens
CLICK=W+SCAN+'const x=all(D()).find(x=>x.localName==="a"&&x.href===args[0]||x.id===args[0]);if(!x)return "not found";const n=w.gBrowser.tabs.length;const t=new Promise(r=>w.gBrowser.tabContainer.addEventListener("TabOpen",ev=>r(ev.target),{once:true}));(x.localName==="a"?x:(all(x.shadowRoot||x).find(y=>y.localName==="a"||y.localName==="button")||x)).click();const o=await Promise.race([t,wait(3000)]);const at=()=>o.linkedBrowser.userTypedValue||o.linkedBrowser.currentURI.spec;for(let i=0;o&&i<40&&at()==="about:blank";i++)await wait(250);const u=o?at():"no tab "+D().location;if(o)w.gBrowser.removeTab(o);return u'
try:
    time.sleep(3); pane('home')
    panes=e.js(W+'return [...D().querySelectorAll("moz-page-nav-button[view]")].filter(b=>b.checkVisibility()).map(b=>b.getAttribute("view").replace(/^pane/,"").replace(/^./,c=>c.toLowerCase()))'); print(panes)
    found={}
    for p in panes+['browserIcon','etp','connectionSecurity','history']:
        pane(p)
        r=e.js(W+SCAN+'return all(D()).filter(x=>x.localName==="a"&&x.href&&seen(x)).map(x=>x.href)')
        for u in r:
            if any(h in u for h in ('mozilla','firefox.com')): found.setdefault(p,[]).append(u)
    allowed=lambda u:u.startswith('https://addons.mozilla.org/')
    ck('no Settings link goes to Mozilla',not [u for l in found.values() for u in l if not allowed(u)],found)
    r=e.js('const own=["app.support.baseURL","app.feedback.baseURL","app.releaseNotesURL",...["social","cookie","tracker","fingerprinter","cryptominer"].map(x=>`browser.contentblocking.report.${x}.url`),...["geolocation","xr","lna"].map(x=>`browser.${x}.warning.infoURL`)];return own.map(p=>Services.urlFormatter.formatURLPref(p)).filter(u=>!/^https:\\/\\/(itzalexzprime\\.github\\.io|github\\.com)\\/(itzalexzprime\\/)?emberturtle/.test(u))'); ck('help and permission links are ours',r==[],r)
    pane('home'); t=e.js(W+SCAN+'return all(D()).filter(seen).map(x=>[...x.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join(" ")+" "+(x.label||"")).join(" ")'); ck('no sponsors or weather','ponsor' not in t and 'Weather' not in t)
    ck('support opens an issue',e.js(CLICK,'helpButton').startswith('https://github.com/itzalexzprime/emberturtle/issues/new'),e.js(CLICK,'helpButton'))
    pane('permissionsData'); t=e.js(W+'return D().body.innerText'); ck('no data collection','data collection' not in t.lower() and 'crash report' not in t.lower())
    pane('about'); 
    if P: e.shot(P+'/about.png')
    t=e.js(W+SCAN+'return all(D()).filter(seen).map(x=>(x.label||"")+" "+(x.description||"")).join("|")'); ck('About shows our version','EmberTurtle 1.' in t and 'Built on Firefox' in t and 'newsletter' not in t.lower(),t[:300])
    for i,u in (('emberturtleQuestions','https://itzalexzprime.github.io/emberturtle/help.html'),('emberturtleReport','https://github.com/itzalexzprime/emberturtle/issues/new/choose')):
        r=e.js(CLICK,i); ck(i,r.startswith(u),r)
    r=e.js(W+SCAN+'const x=all(D()).find(x=>x.id==="emberturtleUpdate");(x.shadowRoot.querySelector("button")||x).click();for(let i=0;i<60&&(i<2||x.description==="Checking");i++)await wait(250);return x.description'); ck('Settings: check for updates',r and ('newest' in r or 'is out' in r),r)
    pane('browserIcon'); 
    r=e.js(W+SCAN+'return all(D()).filter(x=>x.classList.contains("browser-icon-item")).map(x=>[x.value,x.label||x.innerText,x.disabled])'); ck('seven icons, none locked, no pride',len(r)==7 and not any(x[2] for x in r) and 'pride' not in [x[0] for x in r],r); print([x[1] for x in r])
    if P: e.shot(P+'/iconpage.png')
    r=e.js(W+'await w.PanelUI.show();await wait(500);w.document.getElementById("appMenu-help-button2").click();await wait(900);return [...w.document.querySelectorAll("#PanelUI-helpView toolbarbutton")].filter(x=>x.checkVisibility()).map(x=>x.label||x.getAttribute("label"))'); print('Help menu:',r)
    r=e.js(W+SCAN+'w.PanelUI.hide();w.openAboutDialog();await wait(2500);const a=Services.wm.getMostRecentWindow("Browser:About");const t=[a.document.getElementById("version").textContent||a.document.getElementById("version").value,all(a.document).filter(x=>(x.getAttribute("href")||x.href)&&seen(x)&&x.localName!=="link").map(x=>x.href||x.getAttribute("href"))];return t'); print(r); ck('About window','1.1' in str(r[0]) and not any('mozilla' in str(u) or 'firefox.com' in str(u) for u in r[1]),r)
    if P: e.js(W+'const a=Services.wm.getMostRecentWindow("Browser:About");a?.close()')
finally: e.quit()
print('failures',bad); sys.exit(bool(bad))
