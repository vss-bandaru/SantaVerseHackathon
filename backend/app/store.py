"""Atomic state repository. SQLite default; optional DynamoDB CAS snapshot."""
import json, os, sqlite3, time
from pathlib import Path
from contextlib import closing

def empty():
    return {"users":{}, "groups":{}, "sessions":{}, "oauth":{}}

class Store:
    def __init__(self):
        self.mode = os.getenv("STORAGE_MODE","sqlite")
        self.path = Path(os.getenv("DATA_DIR","data")) / "santaverse.sqlite3"
        if self.mode == "dynamodb":
            import boto3
            self.table = boto3.resource("dynamodb", region_name=os.getenv("AWS_REGION","ap-south-1"),
                                      endpoint_url=os.getenv("DYNAMODB_ENDPOINT") or None).Table(os.environ["DYNAMODB_TABLE"])
        elif self.mode == "sqlite":
            self.path.parent.mkdir(parents=True,exist_ok=True)
            with closing(sqlite3.connect(self.path)) as con, con:
                con.execute("PRAGMA journal_mode=WAL")
                con.execute("CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)")
                con.execute("INSERT OR IGNORE INTO state VALUES(1,?)",(json.dumps(empty()),))
            self.path.chmod(0o600)
        else: raise ValueError("STORAGE_MODE must be sqlite or dynamodb")

    def read(self):
        if self.mode == "dynamodb":
            item = self.table.get_item(Key={"pk":"santaverse-v1"},ConsistentRead=True).get("Item")
            return (json.loads(item["payload"]),int(item["version"])) if item else (empty(),0)
        with closing(sqlite3.connect(self.path)) as con:
            return json.loads(con.execute("SELECT payload FROM state WHERE id=1").fetchone()[0]),0

    def update(self, fn):
        """Apply a pure state mutation in one transaction. Failing mutations never commit."""
        if self.mode == "sqlite":
            with closing(sqlite3.connect(self.path,timeout=15)) as con, con:
                con.execute("BEGIN IMMEDIATE")
                s = json.loads(con.execute("SELECT payload FROM state WHERE id=1").fetchone()[0])
                result = fn(s)
                con.execute("UPDATE state SET payload=? WHERE id=1",(json.dumps(s,ensure_ascii=False),))
                return result
        from botocore.exceptions import ClientError
        for _ in range(5):
            s, ver = self.read()
            result = fn(s)
            payload = json.dumps(s,ensure_ascii=False,separators=(",",":"))
            if len(payload.encode()) > 350000:
                raise ValueError("Demo cloud database capacity reached. Remove old demo groups or use local mode.")
            kwargs = dict(Item={"pk":"santaverse-v1","version":ver+1,"payload":payload},
                          ConditionExpression="attribute_not_exists(pk)" if not ver else "#v = :old")
            if ver: kwargs.update(ExpressionAttributeNames={"#v":"version"},ExpressionAttributeValues={":old":ver})
            try:
                self.table.put_item(**kwargs)
                return result
            except ClientError as e:
                if e.response["Error"]["Code"] != "ConditionalCheckFailedException": raise
                time.sleep(.015)
        raise RuntimeError("Concurrent update; retry the action.")
