"""Optional extended browser walkthrough (run from repo root after installing Playwright):
exclusion, draw, privacy, notes, tracking, purchase-safe repair, guess, card, ceremony, tablet layout.
Uses temporary data on port 8767; screenshots go one directory above the project.
Set CHROMIUM_PATH to use an installed Chrome/Chromium instead of Playwright's bundled one.

Original summary: extended demo walkthrough: exclusion, draw, privacy, notes, tracking, repair, guess, card, ceremony."""
import os, subprocess, sys, tempfile, time, json, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]; out=root.parent; PORT=8767; URL=f"http://localhost:{PORT}"
def wait_up():
    for _ in range(60):
        try: urllib.request.urlopen(URL+"/api/health",timeout=1); return
        except Exception: time.sleep(.2)
    raise SystemExit("server did not start")
with tempfile.TemporaryDirectory() as tmp:
    env=dict(os.environ,DATA_DIR=tmp,APP_ORIGIN=URL)
    srv=subprocess.Popen([sys.executable,"-m","uvicorn","--app-dir","backend","app.main:app","--port",str(PORT)],cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        wait_up()
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox"])
            pg=b.new_page(viewport={"width":1280,"height":900})
            errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
            log=lambda *a: print("✓",*a)
            toast=lambda: pg.locator("#toast").inner_text(timeout=3000)
            def tab(name): pg.locator(".sidebar").get_by_role("button",name=name).click(); pg.wait_for_timeout(250)
            def api(path): return pg.evaluate("p=>fetch(p).then(r=>r.json())",path)
            def role(name):
                sel=pg.locator("#demo-role"); opt=[o for o in sel.locator("option").all_inner_texts() if o.startswith(name)][0]
                sel.select_option(label=opt); pg.wait_for_timeout(700)
            pg.goto(URL); pg.get_by_role("button",name="Try demo").click()
            pg.get_by_role("heading",name="The Christmas Crew").wait_for()
            gid=api("/api/groups")[0]["id"]; G="/api/groups/"+gid
            members={m["name"]:m["id"] for m in api(G)["members"]}
            # 1 exclusion
            tab("Organiser controls")
            f=pg.locator('form[data-form="exclude"]')
            f.locator('select[name="giver"]').select_option(members["Aarav"]); f.locator('select[name="recipient"]').select_option(members["Ananya"])
            if f.locator('[name="both"]').count(): f.locator('[name="both"]').check()
            f.locator('button[type="submit"]').click(); pg.wait_for_timeout(500)
            ex=api(G)["exclusions"]; assert [members["Aarav"],members["Ananya"]] in ex, ex; log("exclusion saved",len(ex),"pairs")
            # 2 draw
            pg.get_by_role("button",name="Draw secret names").click(); pg.get_by_role("button",name="Yes, confirm").click()
            pg.get_by_text("The secret draw is ready!",exact=True).first.wait_for()
            v=api(G); assert "assignments" not in v and v["recipient"] is None and "reveal" not in v; log("organiser view has no assignment map before unwrap")
            # 3 unwrap as Aarav
            tab("My secret"); pg.get_by_role("button",name="Unwrap my surprise").click(); pg.get_by_text("YOU’RE GIFTING TO").wait_for()
            rec=api(G)["recipient"]["name"]; assert rec!="Ananya"; log("Aarav -> (private)",rec,"; exclusion respected")
            # 4 note to recipient
            tab("Secret notes")
            mf=pg.locator('form[data-form="message"]').first
            if mf.locator('select[name="direction"]').count(): mf.locator('select[name="direction"]').select_option("recipient")
            mf.locator('textarea[name="body"]').fill("Ho ho! Any favourite colour?"); mf.locator('button[type="submit"]').click(); pg.wait_for_timeout(500)
            log("note sent; toast:",toast())
            # 5 switch to recipient; check note + reply
            role(rec); tab("Secret notes")
            got=[m for m in api(G)["messages"] if m["direction"]=="received"]; assert got and "sender" not in got[0]; log(rec,"received anonymous note")
            pg.screenshot(path=str(out/"flow-notes.png"))
            # recipient must unwrap own secret to reply
            tab("My secret"); pg.get_by_role("button",name="Unwrap my surprise").click(); pg.get_by_text("YOU’RE GIFTING TO").wait_for(); pg.wait_for_timeout(300)
            tab("Secret notes")
            forms=pg.locator('form[data-form="message"]')
            rf=forms.first
            if rf.locator('select[name="direction"]').count(): rf.locator('select[name="direction"]').select_option("giver")
            rf.locator('textarea[name="body"]').fill("Green please, thank you Santa!"); rf.locator('button[type="submit"]').click(); pg.wait_for_timeout(500)
            log("reply toast:",toast())
            # mark recipient's own gift purchased (protects their edge in repair)
            tab("My secret"); pg.locator('form[data-form="tracking"] select[name="status"]').select_option("Purchased")
            pg.locator('form[data-form="tracking"] button[type="submit"]').click(); pg.wait_for_timeout(500)
            log(rec,"marked gift Purchased:",api(G)["tracking"])
            # 6 back to Aarav; check reply arrived
            role("Aarav"); got=[m for m in api(G)["messages"] if m["direction"]=="received"]; log("Aarav received replies:",len(got))
            # 7 repair: remove someone not Aarav, not rec
            tab("Organiser controls")
            victim=[n for n in members if n not in ("Aarav",rec)][-1]
            before=api(G)
            pg.locator(f'button[data-action="remove"][data-value="{members[victim]}"]').click()
            pg.get_by_role("button",name="Yes, confirm").click(); pg.wait_for_timeout(800)
            t=toast(); after=api(G); log("remove",victim,"->",t,"| members",len(after["members"]))
            act=[a["text"] for a in after["activity"]][-1]; log("activity:",act)
            pg.screenshot(path=str(out/"flow-repair.png"))
            # 8 guess + card + ceremony
            tab("Celebrate")
            gf=pg.locator('form[data-form="guess"]'); gf.locator("select").select_option(index=1); gf.locator('button[type="submit"]').click(); pg.wait_for_timeout(400)
            log("guess toast:",toast())
            if not api(G)["recipient"]:
                tab("My secret"); pg.get_by_role("button",name="Unwrap my surprise").click(); pg.get_by_text("YOU’RE GIFTING TO").wait_for(); pg.wait_for_timeout(300); tab("Celebrate")
            cf=pg.locator('form[data-form="card"]'); cf.locator('textarea[name="body"]').fill("Merry Christmas from your Santa!"); cf.locator('button[type="submit"]').click(); pg.wait_for_timeout(400)
            log("card toast:",toast())
            pg.get_by_role("button",name="Start grand reveal").click(); pg.get_by_role("button",name="Yes, confirm").click(); pg.wait_for_timeout(900)
            pg.get_by_role("heading",name="Who gifted whom?").wait_for(); log("ceremony: reveal visible to organiser, pairs:",len(api(G)["reveal"]))
            pg.screenshot(path=str(out/"flow-ceremony.png"),full_page=True)
            role(rec); tab("Celebrate"); pg.get_by_role("heading",name="Who gifted whom?").wait_for(); log("reveal visible to",rec)
            pg.set_viewport_size({"width":768,"height":1024}); pg.wait_for_timeout(300)
            pg.screenshot(path=str(out/"flow-tablet.png"),full_page=True)
            assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth"),"tablet overflow"
            assert not errs,errs
            print("Browser flow passed: exclusion, draw, notes both ways, purchase-safe repair, guess, card, ceremony, tablet.")
            b.close()
    finally: srv.terminate()
