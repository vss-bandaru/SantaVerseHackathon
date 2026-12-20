"""SantaVerse HTTP API and single-origin static web application."""
import os
from pathlib import Path
# Read simple .env KEY=value configuration without overriding shell variables.
ROOT=Path(__file__).resolve().parents[2]
for line in (ROOT/".env").read_text().splitlines() if (ROOT/".env").exists() else []:
    if line.strip() and not line.lstrip().startswith("#") and "=" in line:
        k,v=line.split("=",1); os.environ.setdefault(k.strip(),v.strip().strip('"').strip("'"))
import json, re, time, hashlib, base64, urllib.parse, urllib.request
from collections import defaultdict, deque
from threading import Lock
from fastapi import FastAPI, Request, Response, Body, HTTPException
from fastapi.responses import JSONResponse, FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from .store import Store
from .security import token, digest, new_id, issue_session, password_hash, verify_password
from .domain import *
from .ai import get_ideas
from . import media

app=FastAPI(title="SantaVerse",version="1.0.0")
db=Store()
COOKIE="sv_session"
SECURE=os.getenv("SECURE_COOKIES","false")=="true"
ORIGIN=os.getenv("APP_ORIGIN","http://localhost:8000").rstrip("/")
rates=defaultdict(deque)
rate_lock=Lock()
def rate(key,limit=15,window=60):
    now=time.monotonic()
    with rate_lock:
        queue=rates[key]
        while queue and queue[0]<=now-window: queue.popleft()
        if len(queue)>=limit: fail("Too many requests. Try again shortly.",429)
        queue.append(now)
        if len(rates)>5000:
            for k in list(rates):
                if not rates[k] or rates[k][-1]<now-3600: rates.pop(k,None)
def ip(request): return request.client.host if request.client else "unknown"
def device(request):
    """Short, non-identifying label for the sessions list, e.g. "Mac · Chrome"."""
    ua=request.headers.get("user-agent","")
    os_name=next((n for k,n in (("iPhone","iPhone"),("iPad","iPad"),("Android","Android"),("Mac OS X","Mac"),("Windows","Windows"),("Linux","Linux")) if k in ua),"Device")
    browser=next((n for k,n in (("Edg/","Edge"),("OPR/","Opera"),("Firefox/","Firefox"),("Chrome/","Chrome"),("Safari/","Safari")) if k in ua),"Browser")
    return os_name+" · "+browser
def fresh_code(s):
    taken={g["code"] for g in s["groups"].values()}
    code=join_code()
    while code in taken: code=join_code()
    return code
def session(s,request):
    raw=request.cookies.get(COOKIE,"")
    record=s["sessions"].get(digest(raw))
    if not record or record["expires"]<=time.time() or record["uid"] not in s["users"]: fail("Please sign in.",401)
    return record
def auth(s,r): return session(s,r)["uid"]
def set_cookie(response,secret,demo=False):
    response.set_cookie(COOKIE,secret,httponly=True,secure=SECURE,samesite="lax",max_age=7200 if demo else 604800,path="/")
def sign_in_response(secret,uid,s,demo=False):
    res=JSONResponse(me_view(s,uid)); set_cookie(res,secret,demo); return res

@app.middleware("http")
async def safeguards(request,call_next):
    if request.url.path.startswith("/api/") and request.method not in ("GET","HEAD","OPTIONS"):
        origin=request.headers.get("origin")
        valid={ORIGIN,str(request.base_url).rstrip("/")}
        if origin and origin not in valid: return JSONResponse({"detail":"Invalid request origin."},403)
        if request.headers.get("sec-fetch-site")=="cross-site": return JSONResponse({"detail":"Cross-site request forbidden."},403)
        if not request.headers.get("content-type","").startswith("application/json"):
            return JSONResponse({"detail":"Use application/json."},415)
        try:
            if int(request.headers.get("content-length","0"))>1600000: return JSONResponse({"detail":"Request too large."},413)
        except ValueError: return JSONResponse({"detail":"Invalid request length."},400)
    res=await call_next(request)
    res.headers["X-Content-Type-Options"]="nosniff"
    res.headers["Referrer-Policy"]="same-origin"
    res.headers["X-Frame-Options"]="DENY"
    res.headers["Content-Security-Policy"]="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    if request.url.path in ("/docs","/redoc"):
        res.headers["Content-Security-Policy"]="default-src 'self'; script-src 'self' https://cdn.jsdelivr.net 'unsafe-inline'; style-src 'self' https://cdn.jsdelivr.net 'unsafe-inline'; img-src 'self' data: https://fastapi.tiangolo.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; frame-ancestors 'none'"
    elif request.url.path in ("/redesign", "/redesign/"):
        # The isolated Claude prototype uses Vue's in-browser template compiler.
        # Keep unsafe-eval scoped to this HTML response; the main app and APIs
        # retain the stricter policy above. Remove this when the template is precompiled.
        res.headers["Content-Security-Policy"]="default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    if request.url.path.startswith("/api/"): res.headers["Cache-Control"]="no-store"
    return res

@app.exception_handler(ValueError)
def value_error(request,exc): return JSONResponse({"detail":str(exc)[:200]},400)

@app.get("/api/health")
def health(): return {"ok":True,"storage":db.mode,"google":bool(os.getenv("GOOGLE_CLIENT_ID") and os.getenv("GOOGLE_CLIENT_SECRET")),"gemini":bool(os.getenv("GEMINI_API_KEY") and os.getenv("ENABLE_GEMINI")=="true"),"photos":"s3" if os.getenv("S3_BUCKET") else "local"}

@app.post("/api/register")
def register(request:Request,d:dict=Body(...)):
    rate("register:"+ip(request),8,300)
    name=text(d,"name",60); email=text(d,"email",160).lower()
    password=text(d,"password",128)
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+",email) or len(password)<8: fail("Use a valid email and a password of at least 8 characters.")
    uid=new_id(); pw=password_hash(password)
    def mutate(s):
        if any(u.get("email")==email for u in s["users"].values()): fail("Account already exists. Sign in instead.",409)
        s["users"][uid]={"name":name,"email":email,"password":pw,"avatar":"gift"}
        s["sessions"].pop(digest(request.cookies.get(COOKIE,"")),None)
        secret=issue_session(s,uid,device=device(request)); return sign_in_response(secret,uid,s)
    return db.update(mutate)
@app.post("/api/login")
def login(request:Request,d:dict=Body(...)):
    email=text(d,"email",160).lower(); pw=text(d,"password",128)
    rate("login:"+ip(request),12,300)
    s,_=db.read()
    found=next(((uid,u) for uid,u in s["users"].items() if u.get("email")==email and not u.get("demo")),None)
    if not found or not verify_password(pw,found[1].get("password")): fail("Email or password is incorrect.",401)
    uid=found[0]
    def mutate(s):
        if uid not in s["users"]: fail("Account not found.",401)
        s["sessions"].pop(digest(request.cookies.get(COOKIE,"")),None)
        return sign_in_response(issue_session(s,uid,device=device(request)),uid,s)
    return db.update(mutate)
@app.post("/api/logout")
def logout(request:Request,d:dict=Body(default={})):
    raw=request.cookies.get(COOKIE,"")
    db.update(lambda s:s["sessions"].pop(digest(raw),None))
    res=JSONResponse({"ok":True}); res.delete_cookie(COOKIE,path="/"); return res
@app.get("/api/me")
def whoami(request:Request):
    s,_=db.read(); uid=auth(s,request); return me_view(s,uid)
@app.post("/api/profile")
def profile(request:Request,d:dict=Body(...)):
    def mutate(s):
        uid=auth(s,request); avatar=text(d,"avatar",12)
        if avatar not in AVATARS: fail("Choose a festive avatar.")
        bg=text(d,"avatar_bg",7,False,s["users"][uid].get("avatar_bg",""))
        if bg and bg not in AVATAR_BGS: fail("Choose one of the avatar backgrounds.")
        s["users"][uid].update(name=text(d,"name",60),avatar=avatar,avatar_bg=bg); return me_view(s,uid)
    return db.update(mutate)
@app.post("/api/demo")
def demo(request:Request,d:dict=Body(default={})):
    rate("demo:"+ip(request),8,300)
    def mutate(s):
        # Demo groups and identities are isolated; clean expired demo sessions on demand.
        active={v["demo_group"] for v in s["sessions"].values() if v.get("demo_group") and v["expires"]>time.time()}
        for gid,g in list(s["groups"].items()):
            if g.get("demo") and gid not in active:
                if g["gallery"]: continue # preserve media metadata for explicit cleanup
                for uid in list(s["users"]):
                    if s["users"][uid].get("demo_group")==gid: s["users"].pop(uid,None)
                del s["groups"][gid]
        names=["Aarav","Ananya","Rahul","Priya","Neha","Rohan"]
        likes=["coding, coffee","books, art","sports, games","plants, music","journaling, tea","photography, travel"]
        ids=[new_id() for _ in names]
        for i,uid in enumerate(ids): s["users"][uid]={"name":names[i],"avatar":AVATARS[i],"demo":True}
        g=make_group(ids[0],{"name":"The Christmas Crew","kind":"College","budget":1000,"currency":"INR"},True)
        g["members"]=ids
        for uid in ids: s["users"][uid]["demo_group"]=g["id"]
        for i,uid in enumerate(ids): g["wishlists"][uid]={"interests":likes[i],"likes":"Thoughtful, useful gifts","avoid":"No oversized items","share_ai":False}
        event(g,"Six fictional friends joined the workshop.")
        s["groups"][g["id"]]=g
        g["code"]=fresh_code(s)
        secret=issue_session(s,ids[0],g["id"],device(request))
        return sign_in_response(secret,ids[0],s,True)
    return db.update(mutate)
@app.post("/api/demo/switch")
def switch(request:Request,d:dict=Body(...)):
    def mutate(s):
        record=session(s,request); gid=record.get("demo_group")
        if not gid: fail("Role switching is available only in your fictional demo.",403)
        g=s["groups"].get(gid); uid=text(d,"uid",40)
        if not g or uid not in g["members"]: fail("Demo participant not found.",404)
        record["uid"]=uid; return me_view(s,uid)
    return db.update(mutate)

@app.get("/api/sessions")
def list_sessions(request:Request):
    """The caller's own signed-in devices. Ids are a prefix of the stored hash, never the cookie secret."""
    s,_=db.read(); current=session(s,request); uid=current["uid"]
    mine=digest(request.cookies.get(COOKIE,""))
    now=time.time()
    rows=[{"id":k[:16],"device":v.get("device") or "Earlier sign-in","created":v.get("created"),"current":k==mine}
          for k,v in s["sessions"].items() if v["uid"]==uid and v["expires"]>now and v.get("demo_group")==current.get("demo_group")]
    return sorted(rows,key=lambda r:(not r["current"],-(r["created"] or 0)))
@app.post("/api/sessions/revoke")
def revoke_sessions(request:Request,d:dict=Body(...)):
    def mutate(s):
        record=session(s,request); uid=record["uid"]; mine=digest(request.cookies.get(COOKIE,""))
        target=text(d,"id",16,False); others=d.get("others") is True
        if not target and not others: fail("Choose a session to sign out.")
        gone=[k for k,v in s["sessions"].items() if v["uid"]==uid and k!=mine and (others or k.startswith(target))]
        if target and not gone: fail("Session not found.",404)
        for k in gone: s["sessions"].pop(k,None)
        return {"signed_out":len(gone)}
    return db.update(mutate)

@app.get("/api/auth/google")
def google_start(request:Request):
    client=os.getenv("GOOGLE_CLIENT_ID")
    if not client or not os.getenv("GOOGLE_CLIENT_SECRET"): fail("Google sign-in is not configured.",503)
    rate("oauth:"+ip(request),10,300)
    state=token(); verifier=token()+token()
    challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    def mutate(s):
        s["oauth"]={k:v for k,v in s["oauth"].items() if v["expires"]>time.time()}
        s["oauth"][digest(state)]={"verifier":verifier,"expires":time.time()+600}
    db.update(mutate)
    params={"client_id":client,"redirect_uri":ORIGIN+"/api/auth/google/callback","response_type":"code","scope":"openid email profile","state":state,"code_challenge":challenge,"code_challenge_method":"S256","prompt":"select_account"}
    res=RedirectResponse("https://accounts.google.com/o/oauth2/v2/auth?"+urllib.parse.urlencode(params),302)
    res.set_cookie("sv_oauth",state,max_age=600,httponly=True,secure=SECURE,samesite="lax")
    return res
@app.get("/api/auth/google/callback")
def google_callback(request:Request,code:str="",state:str=""):
    if not state or not code or request.cookies.get("sv_oauth")!=state: fail("Invalid OAuth request.")
    record=db.update(lambda s:s["oauth"].pop(digest(state),None))
    if not record or record["expires"]<time.time(): fail("Google sign-in expired.")
    try:
        payload=urllib.parse.urlencode({"code":code,"client_id":os.environ["GOOGLE_CLIENT_ID"],"client_secret":os.environ["GOOGLE_CLIENT_SECRET"],"redirect_uri":ORIGIN+"/api/auth/google/callback","grant_type":"authorization_code","code_verifier":record["verifier"]}).encode()
        with urllib.request.urlopen("https://oauth2.googleapis.com/token",data=payload,timeout=12) as r: access=json.load(r)["access_token"]
        req=urllib.request.Request("https://openidconnect.googleapis.com/v1/userinfo",headers={"Authorization":"Bearer "+access})
        with urllib.request.urlopen(req,timeout=12) as r: info=json.load(r)
        if not info.get("email_verified") or not info.get("sub") or not info.get("email"): raise ValueError()
    except Exception: fail("Google sign-in failed. Please retry.",502)
    email=info["email"].lower()
    def mutate(s):
        uid=next((id for id,u in s["users"].items() if u.get("google_sub")==info["sub"]),None)
        if not uid:
            if any(u.get("email")==email for u in s["users"].values()): fail("This email already has a password account. Use email sign-in.",409)
            uid=new_id(); s["users"][uid]={"name":str(info.get("name") or email.split("@")[0])[:60],"email":email,"google_sub":info["sub"],"avatar":"gift"}
        s["sessions"].pop(digest(request.cookies.get(COOKIE,"")),None)
        secret=issue_session(s,uid,device=device(request))
        res=RedirectResponse("/redesign/?page=exchange",303); set_cookie(res,secret); res.delete_cookie("sv_oauth"); return res
    return db.update(mutate)

@app.get("/api/groups")
def groups(request:Request):
    s,_=db.read(); uid=auth(s,request)
    return [group_summary(g,uid) for g in s["groups"].values() if uid in g["members"]]
@app.post("/api/groups")
def create(request:Request,d:dict=Body(...)):
    def mutate(s):
        uid=auth(s,request)
        if s["users"][uid].get("demo"): fail("Demo mode uses one fictional exchange. Sign in to create your own.")
        if sum(g["owner"]==uid for g in s["groups"].values())>=12: fail("Group limit reached.")
        g=make_group(uid,d); g["code"]=fresh_code(s); s["groups"][g["id"]]=g; return group_view(s,g,uid)
    return db.update(mutate)
@app.post("/api/join")
def join(request:Request,d:dict=Body(...)):
    rate("join:"+ip(request),15,300)
    code=text(d,"code",20).upper()
    def mutate(s):
        uid=auth(s,request)
        if s["users"][uid].get("demo"): fail("Sign in with your own account to join real exchanges.")
        g=next((g for g in s["groups"].values() if g["code"]==code and not g["demo"]),None)
        if not g: fail("Invitation code not found.",404)
        if uid not in g["members"]:
            if g["phase"]!="waiting": fail("This exchange has already drawn names.",409)
            if len(g["members"])>=60: fail("This exchange is full.")
            g["members"].append(uid); event(g,"A participant joined the exchange.")
        return group_view(s,g,uid)
    return db.update(mutate)
@app.get("/api/groups/{gid}")
def detail(gid:str,request:Request):
    s,_=db.read(); uid=auth(s,request); return group_view(s,member(s,gid,uid),uid)
@app.post("/api/groups/{gid}/action")
def action(gid:str,request:Request,d:dict=Body(...)):
    def mutate(s):
        uid=auth(s,request); return apply(s,member(s,gid,uid),uid,d)
    return db.update(mutate)
@app.post("/api/groups/{gid}/delete")
def delete_group(gid:str,request:Request,d:dict=Body(...)):
    def mutate(s):
        uid=auth(s,request); g=member(s,gid,uid); organizer(g,uid)
        if d.get("confirm")!=g["name"]: fail("Type the exchange name to confirm.")
        if g["demo"]: fail("Use Exit Demo instead.")
        keys=[p["key"] for p in g["gallery"]]
        del s["groups"][gid]; return keys
    for key in db.update(mutate): media.delete(key)
    return {"ok":True}
@app.post("/api/account/delete")
def delete_account(request:Request,d:dict=Body(...)):
    def mutate(s):
        uid=auth(s,request)
        if d.get("confirm")!="DELETE": fail("Type DELETE to confirm.")
        if s["users"][uid].get("demo"): fail("Exit your demo instead.")
        keys=[]
        for gid,g in list(s["groups"].items()):
            if uid not in g["members"]: continue
            if g["owner"]==uid:
                others=[m for m in g["members"] if m!=uid]
                if not others:
                    keys += [p["key"] for p in g["gallery"]]; del s["groups"][gid]; continue
                # Hand the exchange to the next member so it survives the organiser leaving.
                played=uid in players(g)
                g["owner"]=others[0]; g["organiser_plays"]=True
                event(g,"The organiser left. "+s["users"].get(others[0],{}).get("name","Another member")+" now runs this exchange.")
                if not played:
                    g["members"]=others
                    keys += [p["key"] for p in g["gallery"] if p["author"]==uid]
                    g["gallery"]=[p for p in g["gallery"] if p["author"]!=uid]
                    continue
            # Explicit account deletion: do not leave invalid assignment state.
            if g["phase"]!="waiting":
                g.update(assignments={},opened=[],tracking={},messages=[],reports=[],guesses={},cards=[],phase="waiting")
                event(g,"Exchange reset because a participant deleted their account.")
            remove(g,uid)
            keys += [p["key"] for p in g["gallery"] if p["author"]==uid]
            g["gallery"]=[p for p in g["gallery"] if p["author"]!=uid]
        s["users"].pop(uid,None)
        s["sessions"]={k:v for k,v in s["sessions"].items() if v["uid"]!=uid}
        return keys
    for key in db.update(mutate): media.delete(key)
    res=JSONResponse({"ok":True}); res.delete_cookie(COOKIE); return res
@app.post("/api/groups/{gid}/ai")
def ai(gid:str,request:Request,d:dict=Body(...)):
    s,_=db.read(); uid=auth(s,request); g=member(s,gid,uid)
    rate("ai:"+uid,8,60)
    if uid not in g["opened"]: fail("Unwrap your recipient first.")
    recipient=g["assignments"].get(uid)
    w=g["wishlists"].get(recipient,{})
    question=text(d,"question",400,False)
    # Interests the giver picked themselves (chips in Room 5): short words only.
    picked=d.get("interests") if isinstance(d.get("interests"),list) else []
    picked=[x.strip()[:20] for x in picked if isinstance(x,str) and x.strip()][:9]
    # The giver may aim below the group budget, never above it.
    try: budget=float(d.get("budget",g["budget"]))
    except (TypeError,ValueError): budget=float(g["budget"])
    budget=max(1.0,min(float(g["budget"]),budget))
    # User consent permits sending a question; recipient opt-in permits sending their wishlist text.
    optin=w.get("share_ai") is True
    preferences=" ".join(w.get(k,"") for k in ("interests","likes"))
    avoided=w.get("avoid","")
    external=d.get("external") is True
    if external and not optin:
        # Only the giver's own words may leave the server.
        preferences,avoided="",""
    result=get_ideas((preferences+" "+" ".join(picked)).strip(),budget,g["currency"],question,d.get("concise") is True,external,avoided)
    result["recipient_opt_in"]=optin
    return result
@app.get("/api/groups/{gid}/qr")
def qr(gid:str,request:Request,format:str="svg"):
    s,_=db.read(); uid=auth(s,request); g=member(s,gid,uid)
    from reportlab.graphics.barcode.qr import QrCodeWidget
    from reportlab.graphics.shapes import Drawing
    from reportlab.graphics import renderSVG
    url=ORIGIN+"/?join="+g["code"]
    code=QrCodeWidget(url)
    if format=="path":
        # Module matrix as one SVG path, so the redesign can draw it inside its own frame.
        code.qr.make(); rows=code.qr.modules
        path="".join(f"M{c} {r}h1v1h-1z" for r,row in enumerate(rows) for c,dark in enumerate(row) if dark)
        return {"size":len(rows),"path":path,"url":url}
    x,y,x2,y2=code.getBounds()
    scale=200/(x2-x); drawing=Drawing(200,200,transform=[scale,0,0,scale,0,0]); drawing.add(code)
    return Response(renderSVG.drawToString(drawing),media_type="image/svg+xml")
@app.get("/api/groups/{gid}/pairs")
def pairs(gid:str,request:Request):
    """The full giver-to-recipient list. Refused for everyone, organiser included, until the grand reveal."""
    s,_=db.read(); uid=auth(s,request); g=member(s,gid,uid)
    if g["phase"]!="revealed": fail("Assignments stay secret until the grand reveal. Not even the organiser can list them.",403)
    return [{"giver":user_public(s,a),"recipient":user_public(s,b)} for a,b in g["assignments"].items()]
@app.post("/api/groups/{gid}/photo")
def add_photo(gid:str,request:Request,d:dict=Body(...)):
    s,_=db.read(); uid=auth(s,request); g=member(s,gid,uid)
    if g["demo"]: fail("Photo uploads are disabled in the fictional demo.")
    rate("photo:"+uid,6,60)
    data,typ=media.validate(d.get("data"))
    caption=text(d,"caption",100,False)
    key=media.put(data,typ)
    try:
        def mutate(s):
            uid2=auth(s,request); g2=member(s,gid,uid2)
            if len(g2["gallery"])>=30: fail("Gallery is full.")
            g2["gallery"].append({"key":key,"type":typ,"author":uid2,"caption":caption,"time":stamp()})
            event(g2,"A Christmas memory was added."); return group_view(s,g2,uid2)
        return db.update(mutate)
    except Exception:
        media.delete(key); raise
@app.get("/api/groups/{gid}/photo/{key}")
def photo(gid:str,key:str,request:Request):
    s,_=db.read(); uid=auth(s,request); g=member(s,gid,uid)
    record=next((p for p in g["gallery"] if p["key"]==key),None)
    if not record: fail("Photo not found.",404)
    return Response(media.get(key),media_type=record["type"],headers={"Content-Disposition":"inline"})
@app.post("/api/groups/{gid}/photo/{key}/delete")
def delete_photo(gid:str,key:str,request:Request,d:dict=Body(...)):
    def mutate(s):
        uid=auth(s,request); g=member(s,gid,uid)
        record=next((p for p in g["gallery"] if p["key"]==key),None)
        if not record: fail("Photo not found.",404)
        if uid not in (record["author"],g["owner"]): fail("Cannot remove this memory.",403)
        g["gallery"].remove(record); event(g,"A memory was removed."); return group_view(s,g,uid)
    result=db.update(mutate); media.delete(key); return result

@app.get("/",include_in_schema=False)
def redesigned_home(request:Request):
    """Make the approved redesign the default local entry point, keeping ?join=CODE invitations."""
    query=request.url.query
    return RedirectResponse("/redesign/"+("?"+query if query else ""),status_code=307)

app.mount("/",StaticFiles(directory=ROOT/"frontend",html=True),name="frontend")
