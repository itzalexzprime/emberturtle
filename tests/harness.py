"""Drives a built EmberTurtle without a window, in a throw-away profile, and logs every server it contacts."""
import tempfile,socket,json,subprocess,os,threading,time,shutil,base64,uuid,select
SC=tempfile.mkdtemp(prefix='emberturtle-test-')
class Proxy:
    def __init__(s,allow=True):
        s.hosts={}; s.allow=allow; s.l=socket.create_server(('127.0.0.1',0)); s.port=s.l.getsockname()[1]
        threading.Thread(target=s.run,daemon=True).start()
    def run(s):
        while True:
            c,_=s.l.accept(); threading.Thread(target=s.h,args=(c,),daemon=True).start()
    def h(s,c):
        try:
            d=b''
            while b'\r\n\r\n' not in d:
                x=c.recv(4096)
                if not x: return
                d+=x
            m,u,_=d.split(b'\r\n')[0].decode().split(' ',2); s.hosts.setdefault(m+' '+(u if m=='CONNECT' else u[:100]),0); s.hosts[m+' '+(u if m=='CONNECT' else u[:100])]+=1
            if m!='CONNECT' or not (s.allow is True or (s.allow and u.split(':')[0] in s.allow)): c.sendall(b'HTTP/1.1 502 no\r\nContent-Length: 0\r\n\r\n'); return
            h,p=u.rsplit(':',1); r=socket.create_connection((h,int(p)),15); c.sendall(b'HTTP/1.1 200 ok\r\n\r\n')
            while True:
                a,_,_=select.select([c,r],[],[],120)
                if not a: return
                for q in a:
                    x=q.recv(65536)
                    if not x: return
                    (r if q is c else c).sendall(x)
        except Exception: pass
        finally: c.close()
class ET:
    def __init__(s,build,prefs={},allow=(),url=None,prof=None):
        build=os.path.abspath(build); s.px=Proxy(allow); s.prof=prof or os.path.join(SC,'prof-'+uuid.uuid4().hex[:6]); os.makedirs(s.prof+'/chrome',exist_ok=True)
        for f in os.listdir(build+'/skeleton/chrome'): shutil.copy(build+'/skeleton/chrome/'+f,s.prof+'/chrome/')
        q=socket.create_server(('127.0.0.1',0)); port=q.getsockname()[1]; q.close()
        P={'network.proxy.type':1,'network.proxy.http':'127.0.0.1','network.proxy.http_port':s.px.port,'network.proxy.ssl':'127.0.0.1','network.proxy.ssl_port':s.px.port,'marionette.port':port}; P.update(prefs)
        open(s.prof+'/user.js','w',encoding='utf8').write(''.join(f'user_pref({json.dumps(k)}, {json.dumps(v)});\n' for k,v in P.items()))
        s.p=subprocess.Popen([build+'/app/emberturtle-core.exe','-profile',s.prof,'-no-remote','-headless','-marionette','-remote-allow-system-access']+([url] if url else []),env={**os.environ,'MOZ_REMOTE_ALLOW_SYSTEM_ACCESS':'1','MOZ_HEADLESS_WIDTH':'1400','MOZ_HEADLESS_HEIGHT':'800'})
        for _ in range(120):
            try: s.s=socket.create_connection(('127.0.0.1',port),2); s.s.settimeout(120); break
            except OSError: time.sleep(.5)
        s.n=0; s.rd(); s.cmd('WebDriver:NewSession',{}); s.cmd('Marionette:SetContext',{'value':'chrome'}); s.cmd('WebDriver:SetTimeouts',{'script':60000})
    def rd(s):
        n=b''
        while True:
            c=s.s.recv(1)
            if c==b':': break
            if not c: raise EOFError
            n+=c
        d=b''
        while len(d)<int(n): d+=s.s.recv(int(n)-len(d))
        return json.loads(d)
    def cmd(s,name,a):
        s.n+=1; m=json.dumps([0,s.n,name,a]).encode(); s.s.sendall(str(len(m)).encode()+b':'+m); r=s.rd()
        if r[2]: raise RuntimeError(r[2].get('message'))
        return r[3]
    def js(s,code,*a): return s.cmd('WebDriver:ExecuteAsyncScript',{'script':'const done=arguments[arguments.length-1];(async(...args)=>{'+code+'})(...arguments).then(done,e=>done("ERR "+e+" "+e.stack));','args':list(a),'sandbox':'system','newSandbox':False})['value']
    def shot(s,f): open(f,'wb').write(base64.b64decode(s.cmd('WebDriver:TakeScreenshot',{'full':False})['value']))
    def quit(s):
        try: s.cmd('Marionette:Quit',{'flags':['eForceQuit']})
        except Exception: pass
        try: s.p.wait(20)
        except Exception: s.p.kill()
        time.sleep(1); shutil.rmtree(s.prof,ignore_errors=True)
