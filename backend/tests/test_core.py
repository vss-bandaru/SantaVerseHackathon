import os, sys, tempfile, unittest, itertools, random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
TMP=tempfile.TemporaryDirectory()
os.environ["DATA_DIR"]=TMP.name
os.environ["STORAGE_MODE"]="sqlite"
os.environ["S3_BUCKET"]=""
os.environ["ENABLE_GEMINI"]="false"
from app.main import app, db, rates
from app.matching import match_people, ImpossibleMatch
from fastapi.testclient import TestClient

class MatchingTests(unittest.TestCase):
    def test_valid(self):
        people=list("ABCDEFG")
        blocked=[("A","B"),("B","A"),("C","D")]
        for _ in range(10):
            m=match_people(people,blocked)
            self.assertEqual(set(m),set(people))
            self.assertEqual(set(m.values()),set(people))
            self.assertTrue(all(a!=b and (a,b) not in blocked for a,b in m.items()))
    def test_impossible(self):
        with self.assertRaises(ImpossibleMatch): match_people(["A","B"],[("A","B")])
    def test_repair_optimum_exhaustive(self):
        rng=random.Random(12)
        for _ in range(30):
            people=list("ABCDE")
            previous=match_people(people)
            kept=people[:-1]
            exclusions=[(a,b) for a in kept for b in kept if a!=b and rng.random()<.15]
            options=[dict(zip(kept,p)) for p in itertools.permutations(kept) if all(a!=b and (a,b) not in exclusions for a,b in zip(kept,p))]
            if not options:
                with self.assertRaises(ImpossibleMatch): match_people(kept,exclusions,previous,["A"],True)
                continue
            def cost(m): return sum((len(kept)+1 if a=="A" else 1) for a in kept if m[a]!=previous[a])
            m=match_people(kept,exclusions,previous,["A"],True)
            self.assertEqual(cost(m),min(map(cost,options)))

class ExchangeTests(unittest.TestCase):
    def setUp(self):
        rates.clear()
    def account(self, label):
        c=TestClient(app)
        r=c.post("/api/register",json={"name":label,"email":label.lower()+"@example.test","password":"test-password-123"})
        self.assertEqual(r.status_code,200,r.text)
        return c,r.json()["id"]
    def test_exchange(self):
        a,aid=self.account("Aarav")
        b,bid=self.account("Bella")
        c,cid=self.account("Chris")
        d,did=self.account("Dina")
        outsider,_=self.account("Outsider")
        payload={"name":"Winter Exchange","budget":1000,"currency":"INR","event_date":"2000-12-26T18:00:00+00:00","deadline":"2000-12-24T18:00:00+00:00"}
        created=a.post("/api/groups",json=payload)
        self.assertEqual(created.status_code,200,created.text)
        g=created.json(); gid=g["id"]; path="/api/groups/"+gid; act=path+"/action"
        for user in (b,c,d): self.assertEqual(user.post("/api/join",json={"code":g["code"]}).status_code,200)
        self.assertEqual(outsider.get(path).status_code,404)
        self.assertEqual(b.post(act,json={"action":"draw"}).status_code,403)
        self.assertEqual(a.post(act,json={"action":"exclude","giver":aid,"recipient":bid}).status_code,200)
        self.assertEqual(b.post(act,json={"action":"wishlist","interests":"reading","likes":"books","avoid":"perfume"}).status_code,200)
        draw=a.post(act,json={"action":"draw"}); self.assertEqual(draw.status_code,200,draw.text)
        self.assertIsNone(draw.json()["recipient"]); self.assertNotIn("assignments",draw.json())
        self.assertEqual(outsider.post(act,json={"action":"unwrap"}).status_code,404)
        unwrapped=a.post(act,json={"action":"unwrap"}).json()
        self.assertNotIn(unwrapped["recipient"]["id"],(aid,bid))
        self.assertNotIn("assignments",unwrapped)
        self.assertEqual(a.post(act,json={"action":"message","body":"A secret hello!"}).status_code,200)
        self.assertEqual(a.post(act,json={"action":"card","body":"Merry Christmas, Bella!","theme":"Red","target":bid}).status_code,200)
        self.assertEqual(b.get(path).json()["cards"][0]["text"],"Merry Christmas, Bella!")
        receiver={bid:b,cid:c,did:d}[unwrapped["recipient"]["id"]]
        msgs=receiver.get(path).json()["messages"]
        self.assertEqual(msgs[0]["direction"],"received")
        self.assertNotIn("sender",msgs[0]); self.assertNotIn("recipient",msgs[0])
        self.assertEqual(receiver.post(act,json={"action":"report","message_id":msgs[0]["id"]}).status_code,200)
        self.assertEqual(len(a.get(path).json()["reports"]),1)
        self.assertEqual(a.post(path+"/ai",json={"question":"something practical"}).status_code,200)
        self.assertEqual(a.get(path+"/qr").status_code,200)
        self.assertEqual(a.post(act,json={"action":"remove","target":did,"confirm":True}).status_code,200)
        self.assertEqual(d.get(path).status_code,404)
        self.assertNotIn("reveal",a.get(path).json())
        r=a.post(act,json={"action":"ceremony","confirm":True})
        self.assertEqual(r.status_code,200,r.text)
        self.assertEqual(len(r.json()["reveal"]),3)
        self.assertEqual(a.post(act,json={"action":"new_round","confirm":True}).status_code,200)
        self.assertEqual(a.get(path).json()["previous_count"],3)
        self.assertEqual(a.post(path+"/delete",json={"confirm":"wrong"}).status_code,400)
        self.assertEqual(a.post(path+"/delete",json={"confirm":"Winter Exchange"}).status_code,200)
        self.assertEqual(b.get(path).status_code,404)
    def test_demo_isolation(self):
        a,b=TestClient(app),TestClient(app)
        self.assertEqual(a.post("/api/demo",json={}).status_code,200)
        self.assertEqual(b.post("/api/demo",json={}).status_code,200)
        ga=a.get("/api/groups").json()[0]["id"]; gb=b.get("/api/groups").json()[0]["id"]
        self.assertNotEqual(ga,gb)
        self.assertEqual(a.get("/api/groups/"+gb).status_code,404)
    def test_reveal_waits_for_christmas_day(self):
        a,_=self.account("EarlyA"); b,_=self.account("EarlyB"); c,_=self.account("EarlyC")
        future=(datetime.now(timezone.utc)+timedelta(days=370)).replace(month=12,day=26,hour=18,minute=0,second=0,microsecond=0)
        g=a.post("/api/groups",json={"name":"Future Christmas","event_date":future.isoformat()}).json()
        path="/api/groups/"+g["id"]; act=path+"/action"
        for user in (b,c): user.post("/api/join",json={"code":g["code"]})
        a.post(act,json={"action":"draw"})
        view=a.get(path).json()
        self.assertTrue(view["reveal_locked"])
        self.assertEqual(a.post(act,json={"action":"ceremony","confirm":True}).status_code,409)
        group=a.get("/api/groups/"+ga).json()
        self.assertEqual(a.post("/api/demo/switch",json={"uid":group["members"][1]["id"]}).status_code,200)
        self.assertEqual(a.post("/api/groups/"+ga+"/action",json={"action":"draw"}).status_code,403)
    def test_media_and_account_deletion(self):
        import base64
        a,aid=self.account("PhotoOwner")
        b,bid=self.account("PhotoGuest")
        outside,_=self.account("PhotoOutside")
        g=a.post("/api/groups",json={"name":"Photo exchange","budget":500}).json()
        path="/api/groups/"+g["id"]
        b.post("/api/join",json={"code":g["code"]})
        # Tiny valid PNG fixture, no personal photo.
        encoded="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg=="
        upload=b.post(path+"/photo",json={"data":encoded,"caption":"A memory"})
        self.assertEqual(upload.status_code,200,upload.text)
        key=upload.json()["gallery"][0]["key"]
        self.assertEqual(a.get(path+"/photo/"+key).status_code,200)
        self.assertEqual(outside.get(path+"/photo/"+key).status_code,404)
        self.assertEqual(b.post(path+"/photo",json={"data":base64.b64encode(b"<script>").decode()}).status_code,400)
        self.assertEqual(a.post(path+"/action",json={"action":"draw"}).status_code,200)
        self.assertEqual(b.post("/api/account/delete",json={"confirm":"DELETE"}).status_code,200)
        state=a.get(path).json()
        self.assertEqual(state["phase"],"waiting")
        self.assertEqual(len(state["members"]),1)
        self.assertEqual(state["gallery"],[])
        self.assertEqual(b.get("/api/me").status_code,401)
        self.assertEqual(a.get(path+"/photo/"+key).status_code,404)

    def test_repair_refuses_purchased_gift_change(self):
        a,aid=self.account("RepairOwner")
        b,bid=self.account("RepairB")
        c,cid=self.account("RepairC")
        clients={aid:a,bid:b,cid:c}
        g=a.post("/api/groups",json={"name":"Repair guard","budget":500}).json()
        path="/api/groups/"+g["id"]; act=path+"/action"
        for user in (b,c): user.post("/api/join",json={"code":g["code"]})
        self.assertEqual(a.post(act,json={"action":"draw"}).status_code,200)
        # Find a non-owner giver whose recipient is also a non-owner, so that recipient can be removed.
        gives={uid:cl.post(act,json={"action":"unwrap"}).json()["recipient"]["id"] for uid,cl in clients.items()}
        giver=next(u for u in (bid,cid) if gives[u]!=aid)
        target=gives[giver]
        self.assertEqual(clients[giver].post(act,json={"action":"tracking","status":"Purchased"}).status_code,200)
        r=a.post(act,json={"action":"remove","target":target,"confirm":True})
        self.assertEqual(r.status_code,409,r.text)
        self.assertIn("purchased",r.json()["detail"].lower())
        after=a.get(path).json()
        self.assertEqual(len(after["members"]),3)
        self.assertEqual(clients[giver].get(path).json()["recipient"]["id"],target)
        # Once the giver steps back from Purchased, the same repair succeeds.
        clients[giver].post(act,json={"action":"tracking","status":"Shopping"})
        self.assertEqual(a.post(act,json={"action":"remove","target":target,"confirm":True}).status_code,200)
        self.assertEqual(len(a.get(path).json()["members"]),2)

    def test_impossible_draw_transaction(self):
        a,aid=self.account("NoMatchOwner")
        b,bid=self.account("NoMatchGuest")
        g=a.post("/api/groups",json={"name":"No match","budget":500}).json()
        path="/api/groups/"+g["id"]; act=path+"/action"
        b.post("/api/join",json={"code":g["code"]})
        a.post(act,json={"action":"exclude","giver":aid,"recipient":bid})
        self.assertEqual(a.post(act,json={"action":"draw"}).status_code,409)
        self.assertEqual(a.get(path).json()["phase"],"waiting")
        a.post(act,json={"action":"exclude","giver":aid,"recipient":bid,"remove":True})
        self.assertEqual(a.post(act,json={"action":"draw"}).status_code,200)
        self.assertEqual(a.post(act,json={"action":"remove","target":bid,"confirm":True}).status_code,409)
        self.assertEqual(len(a.get(path).json()["members"]),2)

    def test_static_assets_and_pwa(self):
        c=TestClient(app)
        for path in ["/","/app.js","/styles.css","/manifest.webmanifest","/sw.js","/assets/hero.svg","/assets/icon-192.png","/assets/icon-512.png"]:
            self.assertEqual(c.get(path).status_code,200,path)
        root=c.get("/",follow_redirects=False)
        self.assertEqual(root.status_code,307)
        self.assertEqual(root.headers["location"],"/redesign/")

    def test_auth_and_origin(self):
        c=TestClient(app)
        self.assertEqual(c.get("/api/me").status_code,401)
        self.assertEqual(c.post("/api/demo",json={},headers={"Origin":"https://evil.example"}).status_code,403)
        self.assertEqual(c.post("/api/demo",data="not json").status_code,415)


class RedesignIntegrationTests(unittest.TestCase):
    """Backend behaviour the redesigned frontend relies on."""
    def setUp(self):
        rates.clear()
    def account(self, label):
        c=TestClient(app)
        r=c.post("/api/register",json={"name":label,"email":label.lower()+"@example.test","password":"festive8"})
        self.assertEqual(r.status_code,200,r.text)
        return c,r.json()["id"]
    def test_organise_only_and_secrecy(self):
        org,oid=self.account("OnlyOrganiser")
        people=[self.account(n) for n in ("Ira","Jai","Kia")]
        g=org.post("/api/groups",json={"name":"Office","participating":False,"event_date":"2000-12-26T18:00:00+00:00","deadline":"2000-12-24T18:00:00+00:00"}).json()
        self.assertEqual(len(g["code"]),6)
        self.assertFalse(g["plays"])
        path="/api/groups/"+g["id"]; act=path+"/action"
        for c,_ in people: self.assertEqual(c.post("/api/join",json={"code":g["code"]}).status_code,200)
        self.assertEqual(org.post(act,json={"action":"exclude","giver":oid,"recipient":people[0][1]}).status_code,400)
        drawn=org.post(act,json={"action":"draw"}); self.assertEqual(drawn.status_code,200,drawn.text)
        self.assertFalse(drawn.json()["has_assignment"])
        self.assertEqual(drawn.json()["count"],3)
        # Nobody, organiser included, can list the pairs before the reveal.
        self.assertEqual(org.get(path+"/pairs").status_code,403)
        self.assertEqual(people[0][0].get(path+"/pairs").status_code,403)
        self.assertNotIn("reveal",drawn.json())
        for c,_ in people: self.assertEqual(c.post(act,json={"action":"unwrap"}).status_code,200)
        self.assertEqual(org.post(act,json={"action":"unwrap"}).status_code,400)
        self.assertEqual(org.post(act,json={"action":"ceremony","confirm":True}).status_code,200)
        listed=org.get(path+"/pairs"); self.assertEqual(listed.status_code,200)
        self.assertEqual(len(listed.json()),3)
        self.assertNotIn(oid,[p["giver"]["id"] for p in listed.json()])
    def test_message_threads_and_new_code(self):
        a,aid=self.account("ThreadA"); b,bid=self.account("ThreadB"); c,cid=self.account("ThreadC")
        g=a.post("/api/groups",json={"name":"Threads"}).json(); path="/api/groups/"+g["id"]; act=path+"/action"
        for u in (b,c): u.post("/api/join",json={"code":g["code"]})
        a.post(act,json={"action":"draw"})
        for u in (a,b,c): u.post(act,json={"action":"unwrap"})
        views={x:u.get(path).json() for x,u in (("a",a),("b",b),("c",c))}
        giftee_of_a=views["a"]["recipient"]["id"]
        receiver={bid:b,cid:c}[giftee_of_a]
        self.assertEqual(a.post(act,json={"action":"message","body":"Hello giftee"}).status_code,200)
        got=[m for m in receiver.get(path).json()["messages"] if m["body"]=="Hello giftee"][0]
        self.assertEqual(got["thread"],"santa")
        self.assertEqual(got["direction"],"received")
        mine=[m for m in a.get(path).json()["messages"] if m["body"]=="Hello giftee"][0]
        self.assertEqual(mine["thread"],"giftee")
        self.assertEqual(receiver.post(act,json={"action":"message","body":"Hi Santa","direction":"giver"}).status_code,200)
        back=[m for m in a.get(path).json()["messages"] if m["body"]=="Hi Santa"][0]
        self.assertEqual(back["thread"],"giftee")
        old=g["code"]
        self.assertEqual(b.post(act,json={"action":"new_code"}).status_code,403)
        fresh=a.post(act,json={"action":"new_code"}).json()["code"]
        self.assertNotEqual(fresh,old); self.assertEqual(len(fresh),6)
        qr=a.get(path+"/qr?format=path").json()
        self.assertGreater(qr["size"],20); self.assertIn(fresh,qr["url"])
    def test_sessions_profile_and_handover(self):
        a,aid=self.account("HandA"); b,bid=self.account("HandB")
        second=TestClient(app)
        self.assertEqual(second.post("/api/login",json={"email":"handa@example.test","password":"festive8"}).status_code,200)
        rows=a.get("/api/sessions").json()
        self.assertEqual(len(rows),2); self.assertTrue(rows[0]["current"])
        other=[r for r in rows if not r["current"]][0]
        self.assertEqual(a.post("/api/sessions/revoke",json={"id":other["id"]}).json()["signed_out"],1)
        self.assertEqual(second.get("/api/me").status_code,401)
        self.assertEqual(a.post("/api/profile",json={"name":"HandA","avatar":"av-elf","avatar_bg":"#DDF5E6"}).json()["avatar_bg"],"#DDF5E6")
        self.assertEqual(a.post("/api/profile",json={"name":"HandA","avatar":"av-elf","avatar_bg":"#000000"}).status_code,400)
        g=a.post("/api/groups",json={"name":"Handover"}).json(); path="/api/groups/"+g["id"]
        b.post("/api/join",json={"code":g["code"]})
        self.assertEqual(a.post("/api/account/delete",json={"confirm":"DELETE"}).status_code,200)
        view=b.get(path)
        self.assertEqual(view.status_code,200)
        self.assertTrue(view.json()["organiser"])
    def test_join_link_redirect_keeps_code(self):
        r=TestClient(app).get("/?join=ABC234",follow_redirects=False)
        self.assertEqual(r.headers["location"],"/redesign/?join=ABC234")

if __name__=="__main__": unittest.main()
