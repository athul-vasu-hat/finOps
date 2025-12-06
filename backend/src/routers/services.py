from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List, Optional
from src.database import get_db
from src.models import AwsCost, Metric, Resource, EC2CPUUtilization, AwsServiceTagCost ,EBSWriteOps , EBSReadOps
from src.schemas import ServiceSummary, ServiceDetail, ResourceSchema, MetricSchema
from src.aws_service import aws_service
from dateutil.relativedelta import relativedelta
from datetime import date
import boto3
import json 
import google.generativeai as genai
from fastapi.responses import JSONResponse
import re
from sqlalchemy.orm import Session

from src.config import GEMINI_API_KEY


router = APIRouter()

@router.get("/api/services", response_model=List[ServiceSummary])
def list_services(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    prev_start_date = start_date - timedelta(days=days)
    
    current_query = db.query(
        AwsCost.service_name,
        func.sum(AwsCost.cost).label('total_cost'),
        func.count(func.distinct(AwsCost.resource_id)).label('resource_count')
    ).filter(
        AwsCost.start_date >= start_date,
        AwsCost.end_date <= end_date
    ).group_by(AwsCost.service_name).all()
    
    prev_costs = {}
    prev_query = db.query(
        AwsCost.service_name,
        func.sum(AwsCost.cost).label('total_cost')
    ).filter(
        AwsCost.start_date >= prev_start_date,
        AwsCost.end_date <= start_date
    ).group_by(AwsCost.service_name).all()
    
    for p in prev_query:
        prev_costs[p.service_name] = float(p.total_cost)
    
    services = []
    for s in current_query:
        cost_change = None
        if s.service_name in prev_costs and prev_costs[s.service_name] > 0:
            prev_cost = prev_costs[s.service_name]
            cost_change = ((float(s.total_cost) - prev_cost) / prev_cost) * 100
        
        services.append(ServiceSummary(
            service_name=s.service_name,
            total_cost=float(s.total_cost),
            resource_count=s.resource_count,
            cost_change_percent=cost_change
        ))
    
    return sorted(services, key=lambda x: x.total_cost, reverse=True)

@router.get("/api/services/{name}", response_model=ServiceDetail)
def get_service_detail(
    name: str,
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    costs = db.query(AwsCost).filter(
        AwsCost.service_name == name,
        AwsCost.start_date >= start_date,
        AwsCost.end_date <= end_date
    ).all()
    
    if not costs:
        raise HTTPException(status_code=404, detail=f"Service '{name}' not found")
    
    total_cost = sum(c.cost for c in costs)
    
    resources = db.query(Resource).filter(Resource.service_name == name).all()
    
    daily_breakdown = {}
    for c in costs:
        date_key = c.start_date.strftime('%Y-%m-%d')
        if date_key not in daily_breakdown:
            daily_breakdown[date_key] = 0
        daily_breakdown[date_key] += c.cost
    
    cost_breakdown = [
        {"date": k, "cost": v}
        for k, v in sorted(daily_breakdown.items())
    ]
    
    return ServiceDetail(
        service_name=name,
        total_cost=total_cost,
        resources=[ResourceSchema.model_validate(r) for r in resources],
        cost_breakdown=cost_breakdown,
        period_start=start_date,
        period_end=end_date
    )

@router.get("/api/services/{name}/resources", response_model=List[dict])
def get_service_resources(
    name: str,
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    resource_costs = db.query(
        AwsCost.resource_id,
        func.sum(AwsCost.cost).label('total_cost'),
        func.sum(AwsCost.usage_quantity).label('total_usage')
    ).filter(
        AwsCost.service_name == name,
        AwsCost.start_date >= start_date,
        AwsCost.end_date <= end_date,
        AwsCost.resource_id.isnot(None)
    ).group_by(AwsCost.resource_id).all()
    
    result = []
    for rc in resource_costs:
        resource = db.query(Resource).filter(Resource.resource_id == rc.resource_id).first()
        
        result.append({
            "resource_id": rc.resource_id,
            "total_cost": float(rc.total_cost),
            "total_usage": float(rc.total_usage) if rc.total_usage else None,
            "resource_type": resource.resource_type if resource else None,
            "region": resource.region if resource else None,
            "tags": resource.tags if resource else None
        })
    
    return sorted(result, key=lambda x: x['total_cost'], reverse=True)

@router.get("/api/services/{name}/metrics")
def get_service_metrics(
    name: str,
    resource_id: Optional[str] = Query(None),
    days: int = Query(7, ge=1, le=30),
    db: Session = Depends(get_db)
):
    end_date = datetime.now()
    start_date = end_date - timedelta(days=days)
    
    query = db.query(Metric).filter(
        Metric.service_name == name,
        Metric.timestamp >= start_date,
        Metric.timestamp <= end_date
    )
    
    if resource_id:
        query = query.filter(Metric.resource_id == resource_id)
    
    metrics = query.order_by(Metric.timestamp).all()
    
    grouped_metrics = {}
    for m in metrics:
        key = f"{m.resource_id}:{m.metric_name}"
        if key not in grouped_metrics:
            grouped_metrics[key] = {
                "resource_id": m.resource_id,
                "metric_name": m.metric_name,
                "unit": m.unit,
                "data_points": []
            }
        grouped_metrics[key]["data_points"].append({
            "timestamp": m.timestamp.isoformat(),
            "value": m.value,
            "dimensions": m.dimensions
        })
    
    return {
        "service_name": name,
        "period_start": start_date.isoformat(),
        "period_end": end_date.isoformat(),
        "metrics": list(grouped_metrics.values())
    }

@router.post("/api/services/{name}/sync-metrics")
def sync_service_metrics(
    name: str,
    resource_id: str = Query(..., description="Resource ID to sync metrics for"),
    days: int = Query(7, ge=1, le=30),
    db: Session = Depends(get_db)
):
    try:
        count = aws_service.sync_metrics_for_resource(db, name, resource_id, days)
        return {
            "status": "success",
            "message": f"Synced {count} metric records for {resource_id}",
            "service_name": name,
            "resource_id": resource_id
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def get_instance_type(instance_id, region="us-east-1"):
    try:
        ec2 = boto3.client("ec2", region_name=region)
        response = ec2.describe_instances(InstanceIds=[instance_id])
        return response["Reservations"][0]["Instances"][0]["InstanceType"]
    except Exception as e:
        print(f"Error getting instance type for {instance_id}: {str(e)}")
        return None

def get_volume_iops(volume_id, region="us-east-1"):
    try:
        ec2 = boto3.client("ec2", region_name=region)
        response = ec2.describe_volumes(VolumeIds=[volume_id])

        volume = response["Volumes"][0]
        iops = volume.get("Iops")  # Returns None if not provisioned IOPS volume

        return iops
    except Exception as e:
        print(f"Error getting IOPS for volume {volume_id}: {str(e)}")
        return None

def get_ebs_ops_recommendation(db):
    first_day_prev_month = date.today().replace(day=1) - relativedelta(months=1)
    first_day_this_month = date.today().replace(day=1)
    query = (
        db.query(
            EBSReadOps.resource_id.label("volume_id"),
            EBSReadOps.instance_name.label("instance_name"),
            func.sum(EBSReadOps.value).label("read_ops"),
            func.sum(EBSWriteOps.value).label("write_ops"),
            (func.sum(EBSReadOps.value) + func.sum(EBSWriteOps.value)).label("total_iops")
        )
        .join(
            EBSWriteOps,
            (EBSReadOps.resource_id == EBSWriteOps.resource_id)
        )
        .filter(
            EBSReadOps.timestamp >= first_day_prev_month,
            EBSReadOps.timestamp < first_day_this_month,
            EBSWriteOps.timestamp >= first_day_prev_month,
            EBSWriteOps.timestamp < first_day_this_month
        )
        .group_by(
            EBSReadOps.resource_id,
            EBSReadOps.instance_name
        )
    )

    rows = query.all()

    # -----------------------------
    # Add volume IOPS to results
    # -----------------------------
    result = []

    print('rows', rows)

    for r in rows:
        volume_id = r.volume_id
        # FIX 1: Changed variable name from get_volume_iops to volume_iops
        volume_iops = get_volume_iops(volume_id)

        result.append({
            "volume_id": volume_id,
            "instance_name": r.instance_name,
            # FIX 2: Use the correct variable name
            "volume_iops": volume_iops,
            "total_iops": float(r.total_iops) if r.total_iops else 0.0,
            # FIX 3: Remove avg_iops since it's not in the query
            # "avg_iops": float(r.avg_iops) if r.avg_iops else 0.0,
        })

    # FIX 4: Return the result
    return result

def get_gemini_result(result):
    system_prompt = f"""You are an expert AWS FinOps consultant specializing in cloud cost optimization. 
    Your task is to analyze AWS EC2 cost and usage data, compare it with Instance cost and find if cost is justified
    or analyse observed vs provisioned IOPS for EBS volumes, and provide actionable recommendations.
    If cost is NOT justified, provide concrete steps to reduce cost

    Always structure your response as valid JSON with the following format:
    ```json
    {{
        "summary": "Executive summary of findings",
        "total_cost_analyzed": 0.00,
        "potential_savings": 0.00,
        "savings_percentage": 0.00,
        "findings": [
            {{
                "issue": "what the issue is - t3 large instance running at 8%",
                "recommendation": "recommendation to solve",
                "justification": "Not Justified or Partially Justified or Justified",
                "potential_savings": 0.00
            }},
            {{
                "issue": "t3 micro memory usage spike",
                "recommendation": "upside memory",
                "justification": "Not Justified or Partially Justified or Justified",
                "potential_savings": 0.00
            }}
        ]
    }}

    AWS Usage data:
    {result}
    """

    genai.configure(api_key=GEMINI_API_KEY)
    client = genai.GenerativeModel('gemini-2.5-flash')    
    response = client.generate_content(system_prompt)

    # Extract pure JSON from AI output
    raw_text = response.text
    cleaned = re.sub(r"```json|```", "", raw_text).strip()

    # Parse JSON safely
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError:
        # fallback: return raw cleaned content (but still as JSON)
        return JSONResponse(
            content={"error": "AI returned invalid JSON", "raw": cleaned},
            status_code=500
        )

    # Pretty JSON formatting before sending response
    pretty_json = json.dumps(data, indent=4)
    return pretty_json

@router.get("/api/get-recommendation")
def get_recommendation(
    db: Session = Depends(get_db)
):

    first_day_prev_month = date.today().replace(day=1) - relativedelta(months=1)
    first_day_this_month = date.today().replace(day=1)

    query = (
        db.query(
            EC2CPUUtilization.resource_id.label("instance_id"),
            AwsServiceTagCost.tag_value.label("instance_name"),
            func.max(AwsServiceTagCost.cost).label("total_cost"),
            func.avg(EC2CPUUtilization.value).label("avg_cpu"),
        )
        .join(
            AwsServiceTagCost,
            AwsServiceTagCost.tag_value == EC2CPUUtilization.instance_name,
        )
        .filter(
            AwsServiceTagCost.activity_date == first_day_prev_month,
            EC2CPUUtilization.timestamp >= first_day_prev_month,
            EC2CPUUtilization.timestamp < first_day_this_month,
        )
        .group_by(EC2CPUUtilization.resource_id, AwsServiceTagCost.tag_value)
    )

    rows = query.all()

    # -----------------------------
    # Add instance type to results
    # -----------------------------
    result = []

    for r in rows:
        instance_id = r.instance_id
        instance_type = get_instance_type(instance_id)

        result.append({
            "instance_id": instance_id,
            "instance_name": r.instance_name,
            "instance_type": instance_type,
            "total_cost": float(r.total_cost) if r.total_cost else 0.0,
            "avg_cpu": float(r.avg_cpu) if r.avg_cpu else 0.0,
        })

    print(result)
    ec2_result = get_gemini_result(result)

    # FIX 5: Changed variable name from 'results' to 'ebs_results'
    ebs_results = get_ebs_ops_recommendation(db)
    ebs_gemini_result = get_gemini_result(ebs_results)
    # FIX 6: Fixed typo - was printing 'result' instead of 'ebs_results'
    print('ebs', ebs_results)

    ec2_json = JSONResponse(
        content=json.loads(ec2_result),
        media_type="application/json"
    )
    # FIX 7: Use correct variable name
    ebs_json = JSONResponse(
        content=json.loads(ebs_gemini_result),
        media_type="application/json"
    )
    return {
        "ec2": ec2_json,
        "ebs": ebs_json
    }