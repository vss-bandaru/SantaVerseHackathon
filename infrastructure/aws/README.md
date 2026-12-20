# Optional AWS configuration
Local mode is the default and requires no AWS account. No resources are provisioned automatically.

## DynamoDB Local (no live AWS usage)
Install Docker, AWS CLI, and the project's Python packages. Pulling images requires Internet access.
```sh
docker run --rm -d --name santaverse-dynamodb -p 127.0.0.1:8001:8000 amazon/dynamodb-local
./infrastructure/aws/create-table-local.sh
export AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local AWS_DEFAULT_REGION=ap-south-1
```
In .env set STORAGE_MODE=dynamodb, DYNAMODB_TABLE=santaverse-local, DYNAMODB_ENDPOINT=http://localhost:8001. Keep S3_BUCKET empty. Restart. The container command uses ephemeral data; configure a writable persistent volume separately if desired.

## Actual AWS
Only proceed if the account's Billing dashboard confirms your Free plan or you can verify sufficient credits/quota, including requests, storage and data transfer. Do not upgrade or create extra accounts to bypass eligibility. Cloud usage may incur charges on paid plans. This project does not create resources or guarantee cost-free hosting.
1. In the DynamoDB console, select ap-south-1 (or your region); create a table with partition key **pk**, type String, no sort key. Choose a capacity mode only after checking the current allowance. No GSI, streams, backups or replication are required.
2. In S3 create a private bucket in the same region. Keep all Block Public Access settings enabled, default encryption enabled, ACLs disabled; avoid optional paid features. Bucket name must be globally unique.
3. Use local AWS CLI SSO or an IAM role and least-privilege permissions. Adapt iam-policy.example.json to your actual resources. Never use root account access keys or put AWS credentials in the repo.
4. Set AWS_REGION, STORAGE_MODE=dynamodb, DYNAMODB_TABLE to the actual names; leave DYNAMODB_ENDPOINT blank. Set S3_BUCKET only if the private bucket is configured. Restart.
5. GET /api/health should report dynamodb and s3. Create a disposable test exchange, inspect its one snapshot item in DynamoDB, and upload a non-sensitive sample photo to verify S3. Avoid opening the confidential item in a recording. If not verified, describe the adapters as configured but untested.
6. The SQLite store and the DynamoDB store are separate; switching does not migrate existing data.
7. Clean up test resources before account expiry. Remove objects and then delete the bucket and table only when you no longer need their data. Do not expose a local HTTP session to the public Internet.
DynamoDB snapshot size intentionally capped to 350 KB. This is a small hackathon prototype, not a production data model. Use normalized items and group-level atomic transactions for a future multi-tenant release.

References: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html ; https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html ; https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html
