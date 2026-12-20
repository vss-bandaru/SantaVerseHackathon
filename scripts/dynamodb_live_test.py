import argparse
import json
import sqlite3
from pathlib import Path

import boto3
from botocore.exceptions import ClientError

REGION = "ap-south-1"
TABLE_NAME = "SantaVerseState"
STATE_KEY = "santaverse-v1"

BACKUP_PATH = (
    Path.home() / "santaverse-before-dynamodb.sqlite3"
)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--migrate", action="store_true")
    args = parser.parse_args()

    table = boto3.resource(
        "dynamodb",
        region_name=REGION
    ).Table(TABLE_NAME)

    print("DynamoDB connection established.")
    print("Table:", TABLE_NAME)
    print("Region:", REGION)
    print("Status:", table.table_status)

    existing = table.get_item(
        Key={"pk": STATE_KEY},
        ConsistentRead=True
    ).get("Item")

    if existing:
        print("Existing cloud data found.")
        print("Cloud version:", existing["version"])
        print("No data overwritten.")
        return

    print("No existing cloud snapshot found.")

    if not args.migrate:
        print("Read-only connection test successful.")
        return

    if not BACKUP_PATH.is_file():
        raise SystemExit("SQLite backup not found.")

    with sqlite3.connect(
        BACKUP_PATH.as_uri() + "?mode=ro",
        uri=True
    ) as connection:
        row = connection.execute(
            "SELECT payload FROM state WHERE id = 1"
        ).fetchone()

    if row is None:
        raise SystemExit("No SQLite snapshot found.")

    state = json.loads(row[0])

    for key in ("users", "groups", "sessions", "oauth"):
        if not isinstance(state.get(key), dict):
            raise SystemExit(
                f"Invalid snapshot field: {key}"
            )

    # Do not transfer active authentication sessions
    # or incomplete OAuth requests to the cloud.
    state["sessions"] = {}
    state["oauth"] = {}

    payload = json.dumps(
        state,
        ensure_ascii=False,
        separators=(",", ":")
    )

    size = len(payload.encode("utf-8"))

    if size > 350000:
        raise SystemExit("Snapshot exceeds safe size.")

    print("Users:", len(state["users"]))
    print("Groups:", len(state["groups"]))
    print("Sessions transferred: 0")
    print("Payload size:", size, "bytes")

    try:
        table.put_item(
            Item={
                "pk": STATE_KEY,
                "version": 1,
                "payload": payload
            },
            ConditionExpression="attribute_not_exists(pk)"
        )

    except ClientError as exc:
        if (
            exc.response["Error"]["Code"]
            == "ConditionalCheckFailedException"
        ):
            raise SystemExit(
                "Cloud snapshot already exists. "
                "Migration cancelled to prevent overwrite."
            )
        raise

    saved = table.get_item(
        Key={"pk": STATE_KEY},
        ConsistentRead=True
    )["Item"]

    if json.loads(saved["payload"]) != state:
        raise SystemExit("Data verification failed.")

    print("\nMigration successful!")
    print("Cloud read-back verification: PASSED")
    print("Version:", saved["version"])
    print("Local SQLite backup preserved.")


if __name__ == "__main__":
    main()
