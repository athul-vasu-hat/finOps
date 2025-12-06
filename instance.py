import boto3
from datetime import datetime, timedelta
import os

PROFILE_NAME = "finops"
REGION = "us-east-1"
SQL_FILE = "ec2_daily_cost.sql"

# Initialize AWS session
session = boto3.Session(profile_name=PROFILE_NAME)
ec2 = session.client("ec2", region_name=REGION)
ce = session.client("ce", region_name="us-east-1")  # Only available in us-east-1

# Date range (yesterday)
end_date = datetime.utcnow().date()
start_date = end_date - timedelta(days=1)

# Prepare SQL file
with open(SQL_FILE, "w") as f:
    f.write("""
CREATE TABLE IF NOT EXISTS ec2_daily_cost (
    instance_id TEXT,
    instance_name TEXT,
    instance_type TEXT,
    date DATE,
    cost DOUBLE PRECISION
);
\n""")

def get_instance_name(tags):
    if not tags:
        return None
    for t in tags:
        if t["Key"] == "Name":
            return t["Value"]
    return None

# Fetch EC2 instance metadata
response = ec2.describe_instances()

sql_inserts = []

for reservation in response['Reservations']:
    for inst in reservation['Instances']:
        iid = inst["InstanceId"]
        itype = inst["InstanceType"]
        name = get_instance_name(inst.get("Tags"))

        # Query Cost Explorer by Instance ID
        cost_res = ce.get_cost_and_usage(
            TimePeriod={
                'Start': start_date.strftime('%Y-%m-%d'),
                'End': end_date.strftime('%Y-%m-%d')
            },
            Granularity='DAILY',
            Filter={
                "Dimensions": {
                    "Key": "RESOURCE_ID",
                    "Values": [iid]
                }
            },
            Metrics=["UnblendedCost"]
        )

        cost = 0.0
        if cost_res["ResultsByTime"]:
            total = cost_res["ResultsByTime"][0]["Total"]
            if "UnblendedCost" in total:
                cost = float(total["UnblendedCost"]["Amount"])

        # SQL INSERT statement
        sql_inserts.append(
            f"INSERT INTO ec2_daily_cost VALUES ('{iid}', '{name}', '{itype}', '{start_date}', {cost});"
        )

# Write all inserts to .sql file
with open(SQL_FILE, "a") as f:
    for row in sql_inserts:
        f.write(row + "\n")

print("\n🎯 SQL Export Complete!")
print(f"📁 File saved: {os.path.abspath(SQL_FILE)}")
