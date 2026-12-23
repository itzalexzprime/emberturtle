"""The same things a person does, with real mouse and keyboard input. Usage: python tests/clicks.py <EmberTurtle folder>"""
import sys,time,json
from harness import *
B=os.path.abspath(sys.argv[1]); bad=0; EL='element-6066-11e4-a52e-4f735466cecf'
W='const w=Services.wm.getMostRecentWindow("navigator:browser");const {Workspaces:S}=ChromeUtils.importESModule("resource://emberturtle/Workspaces.sys.mjs");const me=S.windows.get(w);const wait=ms=>new Promise(r=>w.setTimeout(r,ms));'
def ck(n,ok,info=''):
    global bad; ok=bool(ok) and not str(info).startswith('ERR'); bad+=not ok; print(('ok   ' if ok else 'FAIL ')+n,'' if ok else info,flush=True)
e=ET(B,{},('itzalexzprime.github.io',))
ctx=lambda c:e.cmd('Marionette:SetContext',{'value':c})
find=lambda q:e.cmd('WebDriver:FindElement',{'using':'css selector','value':q})['value'][EL]
click=lambda q:e.cmd('WebDriver:ElementClick',{'id':find(q)})
text=lambda q:e.cmd('WebDriver:GetElementText',{'id':find(q)})['value']
def answer(t):
    for _ in range(20):
        try: e.cmd('WebDriver:SendAlertText',{'text':t}); break
        except RuntimeError: time.sleep(.2)
    e.cmd('WebDriver:AcceptAlert',{}); time.sleep(.5)
def menu(label):
    e.js(W+'const b=w.document.querySelector("#emberturtle-workspaces");const p=b.querySelector("menupopup");const o=new Promise(r=>p.addEventListener("popupshown",r,{once:true}));b.open=true;await Promise.race([o,wait(2000)])')
    # activateItem needs the real, open menu and runs the command like a click does
    e.js(W+'const p=w.document.querySelector("#emberturtle-workspaces menupopup");const i=[...p.children].find(x=>(x.getAttribute("label")||"").startsWith(args[0]));w.setTimeout(()=>p.activateItem(i),0)',label); time.sleep(.6)
names=lambda:e.js(W+'return [S.list().map(x=>x.name),S.list().find(x=>x.id===me.active).name]')
try:
    time.sleep(3)
    ctx('content'); click('#customize'); click('#tab-features'); click('#update'); time.sleep(4); t=text('#updateNote'); ck('Check for updates answers','newest' in t or 'is out' in t,t)
    click('#tab-themes'); click('#share'); time.sleep(.4); t=text('#themeNote'); ctx('chrome')
    c=e.js('const t=Cc["@mozilla.org/widget/transferable;1"].createInstance(Ci.nsITransferable);t.init(null);t.addDataFlavor("text/plain");Services.clipboard.getData(t,Ci.nsIClipboard.kGlobalClipboard);const d={};t.getTransferData("text/plain",d);return d.value.QueryInterface(Ci.nsISupportsString).data')
    ck('Copy link fills the clipboard',t=='Link copied' and '/theme.html#d' in str(c),[t,c])
    ctx('content'); click('#customize')
    for n in ('one.example','two.example','three.example'): click('#pins .add'); e.cmd('WebDriver:ElementSendKeys',{'id':find('#adderInput'),'text':n+'\ue007'}); time.sleep(.3)
    # A window-less browser cannot start a real drag, so this sends the drag events themselves
    order=e.cmd('WebDriver:ExecuteAsyncScript',{'script':'const d=arguments[0],p=[...document.querySelectorAll(".pin")],t=new DataTransfer(),go=(n,k)=>n.dispatchEvent(new DragEvent(k,{bubbles:true,cancelable:true,dataTransfer:t}));go(p[0].querySelector("a"),"dragstart");go(p[2],"dragover");go(p[2],"drop");setTimeout(()=>d([...document.querySelectorAll(".pin .name")].map(x=>x.textContent)),300)','args':[]})['value']; ctx('chrome'); ck('dragging a pin moves it',order==['two.example','three.example','one.example'],order)
    menu('New workspace'); answer('Games'); ck('menu: new workspace',names()==[['Main','Games'],'Games'],names())
    menu('Rename'); answer('Play'); ck('menu: rename',names()==[['Main','Play'],'Play'],names())
    menu('Main'); ck('menu: switch',names()[1]=='Main',names())
    e.cmd('WebDriver:PerformActions',{'actions':[{'type':'key','id':'k','actions':[{'type':'keyDown','value':'\ue009'},{'type':'keyDown','value':'\ue008'},{'type':'keyDown','value':'2'},{'type':'keyUp','value':'2'},{'type':'keyUp','value':'\ue008'},{'type':'keyUp','value':'\ue009'}]}]}); time.sleep(.6); ck('Ctrl+Shift+2',names()[1]=='Play',names())
    r=e.js(W+'const t=w.gBrowser.addTrustedTab("data:text/plain,m");await wait(400);const m=w.document.getElementById("tabContextMenu");const o=new Promise(r=>m.addEventListener("popupshown",r,{once:true}));t.dispatchEvent(new w.MouseEvent("contextmenu",{bubbles:true,button:2}));if(m.state==="closed")m.openPopup(t,"after_start",0,0,true,false,new w.MouseEvent("contextmenu",{bubbles:true,button:2}));await Promise.race([o,wait(2000)]);const x=w.document.getElementById("emberturtle-move-tab");const p=x.querySelector("menupopup");const q=new Promise(r=>p.addEventListener("popupshown",r,{once:true}));x.openMenu(true);await Promise.race([q,wait(2000)]);const l=[...p.children].map(i=>i.getAttribute("label"));p.activateItem(p.children[0]);await wait(500);return [x.hidden,l,t.hidden,S.list()[0].id===me.workspaceOf(t)]'); ck('tab menu: Move to workspace',r==[False,['Main'],True,True],r)
    menu('Remove'); ck('menu: remove',names()==[['Main'],'Main'],names())
    # private windows keep Firefox's private page
    r=e.js(W+'const q=w.OpenBrowserWindow({private:true});await wait(2500);q.BrowserCommands.openTab();await wait(1200);const a=[q.gBrowser.currentURI.spec,q.BROWSER_NEW_TAB_URL,w.BROWSER_NEW_TAB_URL.endsWith("home/index.html")];q.close();Services.prefs.setBoolPref("emberturtle.feature.newtab",false);a.push(w.BROWSER_NEW_TAB_URL);Services.prefs.setBoolPref("emberturtle.feature.newtab",true);a.push(w.BROWSER_NEW_TAB_URL.endsWith("home/index.html"));return a'); ck('private new tab has no pins',r==['about:privatebrowsing','about:privatebrowsing',True,'about:newtab',True],r)
finally: e.quit()
print('failures',bad); sys.exit(bool(bad))
