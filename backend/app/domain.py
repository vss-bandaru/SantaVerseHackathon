"""Domain mutations and privacy-filtered projections."""
from datetime import datetime, timezone, timedelta
from decimal import Decimal, InvalidOperation
import secrets, time
from fastapi import HTTPException
from .security import new_id
from .matching import match_people, ImpossibleMatch

CURRENCIES=["INR","USD","EUR","GBP","CAD","AUD","JPY","SGD","AED","CHF","NZD"]
# Avatars are icon identifiers rendered as vector medallions in the frontend (no emoji).
AVATARS=["gift","tree-pine","star","snowflake","candy-cane","bell-ring","cookie","sparkles","heart","crown","moon-star","music",
         # Character avatars drawn by the festive redesign (frontend/redesign).
         "av-elf","av-deer","av-snow","av-penguin","av-ginger","av-bear","av-santa","av-owl"]
AVATAR_BGS=["#FDE2EA","#DDF5E6","#DCEBFF","#EDE3FF","#FFF1C9","#FFE1D2"]
CODE_ALPHABET="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O or 1/I look-alikes
def join_code(): return "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
# Accounts created before v1.1 stored emoji avatars; map them so old data still renders.
LEGACY_AVATARS={"\U0001F385":"gift","\U0001F98C":"tree-pine","\u26C4":"snowflake","\U0001F9DD":"star","\U0001F43B":"cookie","\U0001F427":"bell-ring","\U0001F98A":"sparkles","\U0001F384":"tree-pine","\u2B50":"star","\U0001F381":"gift","\U0001F36A":"cookie","\U0001F9F8":"heart"}
def avatar_id(value): return value if value in AVATARS else LEGACY_AVATARS.get(value,"gift")
def fail(msg,code=400): raise HTTPException(code,msg)
def text(data,key,maxlen=120,required=True,default=""):
    v=data.get(key,default)
    if not isinstance(v,str): fail(f"{key} must be text.")
    v=v.strip()
    if (required and not v) or len(v)>maxlen: fail(f"{key} must be {'1–' if required else 'at most '}{maxlen} characters.")
    return v
def datefield(data,key,default):
    v=text(data,key,40,False,default)
    try:
        d=datetime.fromisoformat(v.replace("Z","+00:00"))
        if d.tzinfo is None: raise ValueError()
        return d.astimezone(timezone.utc).isoformat()
    except ValueError: fail(f"{key} must be a date with timezone.")
def stamp(): return datetime.now(timezone.utc).isoformat()
def reveal_time(g):
    event=datetime.fromisoformat(g["event_date"].replace("Z","+00:00"))
    return datetime(event.year,12,25,tzinfo=timezone.utc)
def make_group(owner,data, demo=False):
    now=datetime.now(timezone.utc)
    g={"id":new_id(),"owner":owner,"code":join_code(),"members":[owner],"demo":demo,"organiser_plays":True,
       "exclusions":[],"previous":[],"avoid_previous":True,"assignments":{},"opened":[],"phase":"waiting",
       "wishlists":{},"tracking":{},"messages":[],"reports":[],"guesses":{},"cards":[],"gallery":[],
       "activity":[],"created":stamp(),"updated":stamp(),"round":1}
    settings(g,data)
    event(g,"Exchange created!")
    return g
def settings(g,data):
    name=text(data,"name",70,True,g.get("name",""))
    kind=text(data,"kind",25,True,g.get("kind","Friends"))
    if kind not in ["Friends","Family","College","Work","Other"]: fail("Choose a valid group type.")
    currency=text(data,"currency",3,True,g.get("currency","INR"))
    if currency not in CURRENCIES: fail("Unsupported currency.")
    try:
        amount=Decimal(str(data.get("budget",g.get("budget",1000))))
        if not amount.is_finite() or not Decimal("1")<=amount<=Decimal("1000000"): raise ValueError()
        amount=float(amount.quantize(Decimal(".01")))
    except (ValueError,InvalidOperation): fail("Budget must be between 1 and 1,000,000.")
    now=datetime.now(timezone.utc)
    event_date=datefield(data,"event_date",g.get("event_date",(now+timedelta(days=7)).isoformat()))
    deadline=datefield(data,"deadline",g.get("deadline",(now+timedelta(days=3)).isoformat()))
    if deadline>event_date: fail("Gift deadline must be on or before the event.")
    g.update(name=name,kind=kind,currency=currency,budget=amount,event_date=event_date,deadline=deadline,
             description=text(data,"description",250,False,g.get("description","")))
    if "participating" in data:
        # Organise-only: the organiser runs the exchange without giving or receiving a gift.
        g["organiser_plays"]=data.get("participating") is not False
        if not g["organiser_plays"]:
            g["exclusions"]=[p for p in g.get("exclusions",[]) if g["owner"] not in p]
def players(g):
    """Members who give and receive gifts. An organise-only organiser is a member but not a player."""
    if g.get("organiser_plays",True): return list(g["members"])
    return [m for m in g["members"] if m!=g["owner"]]
def event(g,summary):
    g["activity"].append({"id":new_id(),"text":summary,"time":stamp()})
    g["activity"]=g["activity"][-35:]
    g["updated"]=stamp()
def member(s,gid,uid):
    g=s["groups"].get(gid)
    if not g or uid not in g["members"]: fail("Exchange not found.",404)
    return g
def organizer(g,uid):
    if g["owner"]!=uid: fail("Only the organiser can do that.",403)
def user_public(s,uid):
    u=s["users"].get(uid,{})
    return {"id":uid,"name":u.get("name","Former participant"),"avatar":avatar_id(u.get("avatar","gift")),"avatar_bg":u.get("avatar_bg","")}
def me_view(s,uid):
    u=s["users"][uid]
    return {**user_public(s,uid),"email":u.get("email",""),"demo":bool(u.get("demo"))}
def group_summary(g,uid):
    return {k:g[k] for k in ["id","name","kind","budget","currency","event_date","deadline","phase","updated"]}|{"role":"organiser" if uid==g["owner"] else "participant","count":len(players(g)),"organiser_plays":g.get("organiser_plays",True),"avatar": {"Friends":"gift","Family":"house","College":"graduation-cap","Work":"briefcase"}.get(g["kind"],"tree-pine")}
def group_view(s,g,uid):
    own_recipient=g["assignments"].get(uid)
    revealed=uid in g["opened"] or g["phase"]=="revealed"
    messages=[]
    for m in g["messages"]:
        if uid in (m["sender"],m["recipient"]):
            sent=m["sender"]==uid
            # Which conversation this belongs to, from the viewer's side, without naming the other person:
            # "giftee" = with the person you give to; "santa" = with your own Secret Santa.
            to_role=m.get("to_role") or ("giftee" if g["assignments"].get(m["sender"])==m["recipient"] else "santa")
            thread=to_role if sent else ("santa" if to_role=="giftee" else "giftee")
            messages.append({"id":m["id"],"body":m["body"],"time":m["time"],"direction":"sent" if sent else "received",
                             "kind":m["kind"],"thread":thread,"reported":m["id"] in g["reports"]})
    reveal_at=reveal_time(g)
    view=group_summary(g,uid)|{
        "description":g["description"],"code":g["code"],"members":[user_public(s,m) for m in g["members"]],
        "wishlist":g["wishlists"].get(uid,{"interests":"","likes":"","avoid":"","share_ai":False}),
        "has_assignment":bool(own_recipient),"recipient":user_public(s,own_recipient) if own_recipient and revealed else None,
        "recipient_wishlist":{k:v for k,v in g["wishlists"].get(own_recipient,{}).items() if k!="share_ai"} if own_recipient and revealed else None,
        "recipient_ai_opt_in":bool(g["wishlists"].get(own_recipient,{}).get("share_ai")) if revealed else False,
        "tracking":g["tracking"].get(uid,"Not started"),"ready":sum(g["tracking"].get(p) in ("Purchased","Wrapped","Delivered") for p in players(g)),
        "owner":g["owner"],"players":players(g),"plays":uid in players(g),
        "messages":messages[-80:],"activity":g["activity"],
        "guess":g["guesses"].get(uid),"cards":[{"text":c["text"],"theme":c["theme"],"time":c["time"]} for c in g["cards"] if c["recipient"]==uid],
        "gallery":g["gallery"],"round":g["round"],"organiser":g["owner"]==uid,
        "reveal_at":reveal_at.isoformat(),"reveal_locked":g["phase"]!="revealed" and datetime.now(timezone.utc)<reveal_at
    }
    if g["owner"]==uid:
        view.update(exclusions=g["exclusions"],avoid_previous=g["avoid_previous"],
                    previous_count=len(g["previous"]),reports=[{"id":m["id"],"body":m["body"],"time":m["time"]} for m in g["messages"] if m["id"] in g["reports"]])
    if g["phase"]=="revealed":
        view["reveal"]=[{"giver":user_public(s,a),"recipient":user_public(s,b)} for a,b in g["assignments"].items()]
        view["guess_correct"]=g["assignments"].get(g["guesses"].get(uid))==uid if g["guesses"].get(uid) else None
    return view
def restrictions(g):
    return g["exclusions"]+(g["previous"] if g["avoid_previous"] else [])
def solve(g,people,repair=False):
    try:
        return match_people(people,restrictions(g),g["assignments"],[p for p in people if g["tracking"].get(p) in ("Purchased","Wrapped","Delivered")],repair)
    except ImpossibleMatch as e: fail(str(e),409)
def remove(g,target):
    if target==g["owner"]: fail("The organiser cannot be removed.")
    if target not in g["members"]: fail("Participant not found.",404)
    remaining=[p for p in players(g) if p!=target]
    if g["phase"]=="revealed": fail("The ceremony is complete. Start a new round before removing someone.")
    changes=0
    if g["phase"]=="matched":
        replacement=solve(g,remaining,True)
        changed=[p for p in remaining if replacement[p]!=g["assignments"].get(p)]
        if any(g["tracking"].get(p) in ("Purchased","Wrapped","Delivered") for p in changed):
            fail("Repair would affect an already purchased gift. Resolve purchased gifts before trying again.",409)
        changes=len(changed)
        g["assignments"]=replacement
        g["opened"]=[p for p in g["opened"] if p not in changed and p!=target]
        for p in changed: g["tracking"].pop(p,None)
        # Clear conversation history after a draw changes; prevents old thread leakage.
        g["messages"]=[m for m in g["messages"] if m["sender"] not in changed and m["recipient"] not in changed and target not in (m["sender"],m["recipient"])]
        g["cards"]=[c for c in g["cards"] if target not in (c["sender"],c["recipient"]) and c["sender"] not in changed]
        g["guesses"]={}
    g["members"]=[p for p in g["members"] if p!=target]
    g["wishlists"].pop(target,None); g["tracking"].pop(target,None)
    g["exclusions"]=[p for p in g["exclusions"] if target not in p]
    g["previous"]=[p for p in g["previous"] if target not in p]
    g["messages"]=[m for m in g["messages"] if target not in (m["sender"],m["recipient"])]
    g["cards"]=[c for c in g["cards"] if target not in (c["sender"],c["recipient"])]
    event(g,f"Participant removed. {changes} remaining assignment(s) changed.")
    return changes

def apply(s,g,uid,d):
    action=text(d,"action",30)
    org=g["owner"]==uid
    if action=="settings":
        organizer(g,uid)
        if g["phase"]!="waiting": fail("Settings are locked after drawing. Reset the draw first.")
        settings(g,d); event(g,"Exchange settings updated.")
    elif action=="wishlist":
        g["wishlists"][uid]={k:text(d,k,250,False) for k in ["interests","likes","avoid"]}|{"share_ai":d.get("share_ai") is True}
        event(g,"A wishlist was updated.")
    elif action=="exclude":
        organizer(g,uid)
        if g["phase"]!="waiting": fail("Exclusions are locked after drawing.")
        a,b=text(d,"giver",40),text(d,"recipient",40)
        if a==b or not {a,b}.issubset(players(g)): fail("Choose two different participants.")
        pairs=[[a,b]] + ([[b,a]] if d.get("both") else [])
        for pair in pairs:
            if d.get("remove"):
                if pair in g["exclusions"]: g["exclusions"].remove(pair)
            elif pair not in g["exclusions"]: g["exclusions"].append(pair)
        event(g,"Pairing rules updated.")
    elif action=="avoid_previous":
        organizer(g,uid)
        if g["phase"]!="waiting": fail("Reset the draw before changing rules.")
        g["avoid_previous"]=d.get("enabled") is True
        event(g,"History rule updated.")
    elif action=="draw":
        organizer(g,uid)
        if g["phase"]!="waiting": fail("Assignments already exist.")
        g["assignments"]=solve(g,players(g)); g["phase"]="matched"; event(g,"The secret draw is ready!")
    elif action=="unwrap":
        if uid not in g["assignments"]: fail("The draw has not happened yet.")
        if uid not in g["opened"]: g["opened"].append(uid); event(g,"A participant unwrapped a secret.")
    elif action=="remove":
        organizer(g,uid)
        if d.get("confirm") is not True: fail("Confirm participant removal.")
        remove(g,text(d,"target",40))
    elif action in ("reset","new_round"):
        organizer(g,uid)
        if d.get("confirm") is not True: fail("Please confirm this action.")
        if action=="new_round":
            if g["phase"]!="revealed": fail("Finish the reveal ceremony first.")
            g["previous"]=[[a,b] for a,b in g["assignments"].items()]
            g["round"]+=1
        elif g["phase"]=="revealed": fail("Start a new round instead of resetting a finished event.")
        g.update(assignments={},opened=[],tracking={},messages=[],reports=[],guesses={},cards=[],phase="waiting")
        event(g,"A new round is ready." if action=="new_round" else "Assignments reset.")
    elif action=="tracking":
        if uid not in g["assignments"] or uid not in g["opened"]: fail("Unwrap your secret first.")
        status=text(d,"status",20)
        if status not in ["Not started","Shopping","Purchased","Wrapped","Delivered"]: fail("Invalid gift status.")
        g["tracking"][uid]=status; event(g,"A gift status changed.")
    elif action in ("message","thank_you","card"):
        if uid not in g["assignments"] or uid not in g["opened"]: fail("Unwrap your secret first.")
        recipient=g["assignments"][uid]
        if action=="thank_you":
            recipient=next((a for a,b in g["assignments"].items() if b==uid),None)
        if not recipient: fail("No matching recipient.")
        if action=="card":
            target=text(d,"target",40,False,recipient)
            if target==uid or target not in players(g): fail("Choose another participant to receive the card.")
            recipient=target
            if len(g["cards"])>=80: fail("Card limit reached.")
            g["cards"].append({"sender":uid,"recipient":recipient,"text":text(d,"body",300),"theme":text(d,"theme",20,False,"Candy"),"time":stamp()})
            event(g,"A greeting card was sent!")
        else:
            # reply goes toward the anonymous giver; identity never returned.
            if action=="message" and d.get("direction")=="giver":
                recipient=next((a for a,b in g["assignments"].items() if b==uid),None)
            to_role="santa" if action=="thank_you" or (action=="message" and d.get("direction")=="giver") else "giftee"
            if len(g["messages"])>=250: fail("Message limit reached.")
            recent=[m for m in g["messages"] if m["sender"]==uid and (datetime.now(timezone.utc)-datetime.fromisoformat(m["time"])).total_seconds()<60]
            if len(recent)>=5: fail("Please wait before sending another message.",429)
            g["messages"].append({"id":new_id(),"sender":uid,"recipient":recipient,"body":text(d,"body",400),"kind":"Thank you" if action=="thank_you" else "Secret note","to_role":to_role,"time":stamp()})
            event(g,"A secret note was delivered.")
    elif action=="report":
        mid=text(d,"message_id",40)
        if not any(m["id"]==mid and m["recipient"]==uid for m in g["messages"]): fail("Message not found.",404)
        if mid not in g["reports"]: g["reports"].append(mid)
        event(g,"A message was reported for review.")
    elif action=="dismiss_report":
        organizer(g,uid)
        mid=text(d,"message_id",40)
        if mid in g["reports"]: g["reports"].remove(mid)
        event(g,"A reported message was reviewed.")
    elif action=="guess":
        if g["phase"]!="matched": fail("Guess before the grand reveal.")
        if uid not in g["assignments"]: fail("Only people taking part can guess.")
        target=text(d,"target",40)
        if target==uid or target not in players(g): fail("Choose another participant.")
        g["guesses"][uid]=target; event(g,"Someone made a Santa guess!")
    elif action=="ceremony":
        organizer(g,uid)
        if g["phase"]!="matched": fail("Run the secret draw first.")
        if datetime.now(timezone.utc)<reveal_time(g): fail("The grand reveal opens on Christmas Day.",409)
        if d.get("confirm") is not True: fail("Confirm the public-to-group identity reveal.")
        g["phase"]="revealed"; g["opened"]=players(g); event(g,"The grand identity reveal is live!")
    elif action=="new_code":
        organizer(g,uid)
        if g["demo"]: fail("The fictional demo keeps its code.")
        taken={x["code"] for x in s["groups"].values()}
        code=join_code()
        while code in taken: code=join_code()
        g["code"]=code; event(g,"A fresh invitation code was made.")
    elif action=="remind":
        organizer(g,uid); event(g,"Organiser reminder: check your wishlist, gift status and deadlines!")
    else: fail("Unknown action.")
    return group_view(s,g,uid)
