"""Optional browser smoke test. Run from repository root after installing Playwright."""
import os, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory(dir=root) as tmp:
    env=dict(os.environ,DATA_DIR=tmp,STORAGE_MODE="sqlite",S3_BUCKET="",ENABLE_GEMINI="false",APP_ORIGIN="http://localhost:8765")
    server=subprocess.Popen([sys.executable,"-m","uvicorn","--app-dir","backend","app.main:app","--host","127.0.0.1","--port","8765"],cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(75):
            try: urllib.request.urlopen("http://localhost:8765/api/health",timeout=1); break
            except Exception: time.sleep(.2)
        else: raise SystemExit("Server did not start on port 8765.")
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox"])
            page=browser.new_page(viewport={"width":1440,"height":1000},device_scale_factor=1)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto("http://localhost:8765/")
            page.get_by_role("heading",name="Make gifting magical.").wait_for()
            page.screenshot(path=str(root.parent/"landing-test.png"),full_page=True,animations="disabled")
            page.get_by_role("button",name="Try demo").click()
            page.get_by_role("heading",name="The Christmas Crew").wait_for()
            page.get_by_role("button",name="Organiser controls").click()
            page.get_by_role("button",name="Draw secret names").click()
            page.get_by_role("button",name="Yes, confirm").click()
            page.get_by_text("The secret draw is ready!",exact=True).wait_for()
            page.get_by_role("button",name="My secret").click()
            page.get_by_role("button",name="Unwrap my surprise").click()
            page.get_by_text("YOU’RE GIFTING TO").wait_for()
            page.screenshot(path=str(root.parent/"reveal-test.png"),animations="disabled")
            page.get_by_role("button",name="Find gift ideas").click()
            page.get_by_role("button",name="Ask Santa").click()
            page.get_by_role("heading",name="Santa’s suggestions").wait_for()
            page.screenshot(path=str(root.parent/"ai-test.png"),animations="disabled")
            page.locator("#demo-role").select_option(index=1)
            page.get_by_role("heading",name="The Christmas Crew").wait_for()
            assert page.get_by_role("button",name="Organiser controls").count()==0
            page.set_viewport_size({"width":390,"height":844})
            page.screenshot(path=str(root.parent/"mobile-test.png"),full_page=True,animations="disabled")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.get_by_role("button",name="Exit demo").click()
            page.get_by_role("heading",name="Make gifting magical.").wait_for()
            page.screenshot(path=str(root.parent/"mobile-landing-test.png"),full_page=True,animations="disabled")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors,errors
            print("Browser smoke passed: desktop landing, demo, draw, gift reveal, AI fallback, role switch, mobile layout and logout.")
            browser.close()
    finally:
        server.terminate(); server.wait(timeout=10)
