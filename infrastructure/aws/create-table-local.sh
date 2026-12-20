#!/bin/bash
# Explicitly points at a LOCAL DynamoDB endpoint. No AWS cloud requests.
set -euo pipefail
export AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local AWS_DEFAULT_REGION=ap-south-1
aws dynamodb create-table --endpoint-url http://localhost:8001 --table-name santaverse-local \
  --attribute-definitions AttributeName=pk,AttributeType=S \
  --key-schema AttributeName=pk,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST
