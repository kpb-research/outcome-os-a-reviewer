"""Local workroom. No provider, account or remote download."""
import argparse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import json
import os
from pathlib import Path
import sqlite3
from decisions import RULES, Refused, require
from record import Store, exact

ROOT=Path(__file__).resolve().parent
FILES={"/":("index.html","text/html"),"/work.js":("work.js","text/javascript"),"/work.css":("work.css","text/css")}
def unique(pairs):
    require(len(pairs)==len(dict(pairs)), "An input is repeated.")
    return dict(pairs)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def reply(self,data,status=200,mime="application/json",filename=None):
        raw=data if isinstance(data,bytes) else json.dumps(data, ensure_ascii=False,allow_nan=False).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(raw)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
        if filename:
            self.send_header("Content-Disposition",'attachment; filename="'+filename+'"')
        self.end_headers()
        self.wfile.write(raw)

    def request_data(self):
        require(self.headers.get_content_type()=='application/json' and
                len(self.headers.get_all('Content-Type',[]))==1, "Use JSON only.")
        sizes=self.headers.get_all("Content-Length",[])
        require("Transfer-Encoding" not in self.headers and len(sizes)==1 and sizes[0].isdigit()
                and 0<int(sizes[0])<=32768,"Send one complete action under 32 KiB.")
        b=self.rfile.read(int(sizes[0]))
        require(len(b)==int(sizes[0]),"Incomplete action.")
        return json.loads(b.decode('utf-8'),object_pairs_hook=unique)
    def handle_route(self):
        local='127.0.0.1:'+str(self.server.server_port)
        if self.headers.get_all('Host',[])!=[local]:
            return self.reply(dict(error="Loopback only."),403)
        store=self.server.store
        try:
            if self.command=='GET':
                if self.path in FILES:
                    name,mime=FILES[self.path]
                    return self.reply((ROOT/name).read_bytes(),mime=mime+'; charset=utf-8')
                if self.path=='/catalog':
                    return self.reply(dict(rules=RULES,jobs=store.list()))
                if self.path=='/favicon.ico':
                    return self.reply(b'',204)
                if self.path.startswith('/job/'):
                    return self.reply(store.read(self.path[5:]))
            elif self.command=='POST':
                if self.headers.get_all('Origin',[])!=['http://'+local]:
                    return self.reply(dict(error="Use this local window."),403)
                if self.path=='/action':
                    return self.reply(store.perform(self.request_data()))
                if self.path=='/word':
                    p=self.request_data()
                    exact(p,'job','approval','actor')
                    raw,rev=store.issue(p['job'],p['approval'],p['actor'])
                    return self.reply(raw,mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                                      filename=f'work-{p["job"][:10]}-r{rev}.docx')
            self.reply(dict(error="No such local route."),404)
        except Refused as e:
            self.reply(dict(error=str(e)),409)
        except (ValueError,TypeError,KeyError,RecursionError,OverflowError,UnicodeError,sqlite3.Error):
            self.reply(dict(error="Check the input or reopen the original work record."),422)
    do_GET=do_POST=handle_route

if __name__=='__main__':
    os.umask(0o077)
    parser=argparse.ArgumentParser()
    parser.add_argument('--state',type=Path,default=ROOT/'LocalData')
    parser.add_argument('--port',type=int,default=0)
    args=parser.parse_args()
    if not 0<=args.port<=65535:
        parser.error('Invalid port')
    with ThreadingHTTPServer(('127.0.0.1',args.port),Handler) as server:
        server.store=Store(args.state)
        print(f'http://127.0.0.1:{server.server_port}/',flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
