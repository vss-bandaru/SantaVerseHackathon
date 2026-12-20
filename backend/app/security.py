"""Password hashing and opaque session tokens; no browser-readable auth secrets."""
import hashlib, hmac, secrets, time

def password_hash(password):
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(),salt=salt,n=2**14,r=8,p=2,dklen=32)
    return salt.hex()+":"+digest.hex()

def verify_password(password, stored):
    try:
        salt,digest = stored.split(":")
        computed=hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=2**14,r=8,p=2,dklen=32)
        return hmac.compare_digest(computed.hex(),digest)
    except (ValueError,TypeError,AttributeError): return False

def token(): return secrets.token_urlsafe(32)
def digest(value): return hashlib.sha256(value.encode()).hexdigest()
def new_id(): return secrets.token_hex(12)
def issue_session(state, uid, demo_group=None, device=""):
    now=time.time()
    state["sessions"]={k:v for k,v in state["sessions"].items() if v["expires"]>now}
    secret = token()
    # "device" is a short browser/OS label (never the full user agent or an IP) for the sessions list.
    state["sessions"][digest(secret)]={"uid":uid,"expires":now+(7200 if demo_group else 7*86400),"demo_group":demo_group,
                                       "device":str(device)[:60],"created":now}
    return secret
