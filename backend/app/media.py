"""Private photo storage; caller must authorize before retrieval."""
import os, base64, binascii
from pathlib import Path
from .domain import fail
from .security import new_id

def validate(encoded):
    if not isinstance(encoded,str) or len(encoded)>1400000: fail("Choose a JPEG or PNG under 1 MB.",413)
    try: data=base64.b64decode(encoded,validate=True)
    except (ValueError,binascii.Error): fail("Invalid image encoding.")
    if not data or len(data)>1000000: fail("Choose a photo under 1 MB.",413)
    if data.startswith(b"\x89PNG\r\n\x1a\n"): typ="image/png"
    elif data.startswith(b"\xff\xd8\xff"): typ="image/jpeg"
    else: fail("Only JPEG and PNG are supported.")
    return data,typ
def storage():
    if os.getenv("S3_BUCKET"):
        import boto3
        return boto3.client("s3",region_name=os.getenv("AWS_REGION","ap-south-1"))
def put(data,typ):
    key=new_id()
    client=storage()
    if client: client.put_object(Bucket=os.environ["S3_BUCKET"], Key="private/"+key, Body=data, ContentType=typ, ServerSideEncryption="AES256")
    else:
        p=Path(os.getenv("DATA_DIR","data"))/"photos"
        p.mkdir(parents=True,exist_ok=True); (p/key).write_bytes(data); (p/key).chmod(0o600)
    return key
def get(key):
    client=storage()
    if client: return client.get_object(Bucket=os.environ["S3_BUCKET"],Key="private/"+key)["Body"].read()
    return (Path(os.getenv("DATA_DIR","data"))/"photos"/key).read_bytes()
def delete(key):
    client=storage()
    if client: client.delete_object(Bucket=os.environ["S3_BUCKET"],Key="private/"+key)
    else: (Path(os.getenv("DATA_DIR","data"))/"photos"/key).unlink(missing_ok=True)
