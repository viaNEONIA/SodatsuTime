import json
import threading
import time
import unittest
import urllib.request
import urllib.error
from http.server import ThreadingHTTPServer
from lan_server import Handler, LOCK, ROOMS, TTL

def view(id, name):
    return {"pet":{"id":id,"name":name,"seed":123,"species":"cat","type":0,"personality":"社交的"},"total":120}

class LanTest(unittest.TestCase):
    def setUp(self):
        with LOCK: ROOMS.clear()
        self.server = ThreadingHTTPServer(("127.0.0.1",0), Handler)
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True)
        self.thread.start()
        self.url="http://127.0.0.1:"+str(self.server.server_port)
    def tearDown(self):
        self.server.shutdown();self.server.server_close();self.thread.join()
    def post(self,path,data,origin=None):
        req=urllib.request.Request(self.url+"/api/"+path,json.dumps(data).encode(),{"Content-Type":"application/json","Origin":origin or self.url})
        try:
            with urllib.request.urlopen(req,timeout=3) as res: return res.status,json.load(res)
        except urllib.error.HTTPError as e: return e.code,json.load(e)
    def test_exchange(self):
        with urllib.request.urlopen(self.url) as r: self.assertIn("そだつ時間".encode(),r.read())
        status,new=self.post("create",{})
        self.assertEqual(status,200)
        room=new["room"]
        invite={"format":"sodatsu-visit","version":1,"ticket":"a"*32,"date":123,"visitor":view("a","まる"),"backup":{"private":1}}
        status,sent=self.post("send",{"room":room,"payload":invite})
        self.assertEqual(status,200)
        status,rows=self.post("list",{"room":room})
        self.assertEqual(len(rows["items"]),1)
        status,received=self.post("get",{"room":room,"id":sent["id"]})
        self.assertEqual(status,200)
        self.assertNotIn("backup",received["payload"])
        self.assertEqual(received["payload"]["visitor"],invite["visitor"])
        status,dup=self.post("send",{"room":room,"payload":invite})
        self.assertTrue(dup["duplicate"])
        receipt={"format":"sodatsu-memory","version":1,"ticket":"a"*32,"memory":"b"*32,"date":456,"visitor":view("a","まる"),"host":view("b","こむぎ"),"action":"play","placed":["ball"]}
        status,back=self.post("send",{"room":room,"payload":receipt})
        self.assertEqual(status,200)
        self.assertEqual(self.post("get",{"room":room,"id":back["id"]})[1]["payload"],receipt)
        self.assertEqual(self.post("list",{"room":"f"*16})[0],400)
        self.assertEqual(self.post("list",{"room":room},origin="https://evil.example")[0],403)
        self.assertEqual(self.post("send",{"room":room,"payload":{"format":"backup"}})[0],400)
        self.assertEqual(self.post("send",{"room":room,"payload":{**invite,"visitor":{"pet":{},"total":0}}})[0],400)
        with LOCK: ROOMS[room]["expires"]=time.monotonic()-1
        self.assertEqual(self.post("list",{"room":room})[0],400)
if __name__=="__main__":unittest.main()
