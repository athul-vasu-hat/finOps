import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export interface Department {
  id: number;
  name: string;
  monthly_budget: number;
  cost_center: string | null;
  total_cost: number;
}

export interface Service {
  id: number;
  name: string;
  service_type: string;
  monthly_cost: number;
  category: string | null;
  percentage_of_total: number;
  resource_count: number;
}

export interface DashboardData {
  total_monthly_spend: number;
  month_over_month_change: number;
  services: Service[];
  departments: Department[];
  top_cost_drivers: {
    name: string;
    cost: number;
    percentage: number;
    resource_count: number;
  }[];
  monthly_trend: {
    month: string;
    total_cost: number;
    EC2?: number;
    RDS?: number;
    S3?: number;
    Lambda?: number;
    Other?: number;
  }[];
  optimization_potential: number;
}

export interface EC2Metrics {
  cpu_utilization: number;
  cpu_credit_usage: number;
  memory_utilization: number;
  network_in: number;
  network_out: number;
  disk_read_ops: number;
  disk_write_ops: number;
  disk_read_bytes: number;
  disk_write_bytes: number;
  status_check_failed: number;
  timestamp: string;
}

export interface RDSMetrics {
  cpu_utilization: number;
  database_connections: number;
  free_storage_space: number;
  freeable_memory: number;
  read_latency: number;
  write_latency: number;
  read_iops: number;
  write_iops: number;
  network_receive_throughput: number;
  network_transmit_throughput: number;
  timestamp: string;
}

export interface S3Metrics {
  bucket_size_bytes: number;
  number_of_objects: number;
  all_requests: number;
  get_requests: number;
  put_requests: number;
  delete_requests: number;
  bytes_downloaded: number;
  bytes_uploaded: number;
  first_byte_latency: number;
  errors_4xx: number;
  errors_5xx: number;
  timestamp: string;
}

export interface LambdaMetrics {
  invocations: number;
  duration_avg: number;
  duration_max: number;
  errors: number;
  throttles: number;
  concurrent_executions: number;
  dead_letter_errors: number;
  iterator_age: number;
  provisioned_concurrency_invocations: number;
  timestamp: string;
}

export interface Resource {
  id: number;
  resource_name: string;
  resource_type: string | null;
  instance_type: string | null;
  monthly_cost: number;
  region: string;
  status: string;
  service_name: string;
  department_name: string | null;
  utilization_status: string;
  ec2_metrics?: EC2Metrics;
  rds_metrics?: RDSMetrics;
  s3_metrics?: S3Metrics;
  lambda_metrics?: LambdaMetrics;
}

export interface ServiceDrilldown {
  service: Service;
  resources: Resource[];
  total_cost: number;
  department_breakdown: {
    department: string;
    cost: number;
  }[];
}

export interface Recommendation {
  id: number;
  service_name: string;
  resource_name: string | null;
  finding_title: string;
  justification_status: string;
  issue_description: string | null;
  recommendation_text: string | null;
  estimated_monthly_savings: number;
  roi_percentage: number;
  implementation_effort_hours: number;
  department_name: string | null;
}

export interface AIReport {
  id: number;
  analysis_date: string;
  total_current_spend: number;
  total_monthly_savings: number;
  optimization_count: number;
  status: string;
  executive_summary: string | null;
  recommendations: Recommendation[];
}

export const getDashboard = async (): Promise<DashboardData> => {
  const response = await api.get('/dashboard')
  console.log(response.data);
  return response.data
  return {
    total_monthly_spend: 15420,
    month_over_month_change: 6.3,
    optimization_potential: 3084,

    services: [
      {
        id: 1,
        name: "EC2",
        service_type: "Compute",
        monthly_cost: 6939,
        category: "Core",
        percentage_of_total: 45.0,
        resource_count: 20,
      },
      {
        id: 2,
        name: "RDS",
        service_type: "Database",
        monthly_cost: 3855,
        category: "Core",
        percentage_of_total: 25.0,
        resource_count: 6,
      },
      {
        id: 3,
        name: "S3",
        service_type: "Storage",
        monthly_cost: 2313,
        category: "Storage",
        percentage_of_total: 15.0,
        resource_count: 10,
      },
      {
        id: 4,
        name: "Lambda",
        service_type: "Compute",
        monthly_cost: 1542,
        category: "Serverless",
        percentage_of_total: 10.0,
        resource_count: 12,
      },
      {
        id: 5,
        name: "Other",
        service_type: "Various",
        monthly_cost: 771,
        category: "Other",
        percentage_of_total: 5.0,
        resource_count: 0,
      },
    ],

    departments: [
      {
        id: 1,
        name: "Engineering",
        monthly_budget: 10000,
        cost_center: "ENG-001",
        total_cost: 4960,
      },
      {
        id: 2,
        name: "Data Science",
        monthly_budget: 5000,
        cost_center: "DS-001",
        total_cost: 3730,
      },
      {
        id: 3,
        name: "Infrastructure",
        monthly_budget: 4000,
        cost_center: "INF-001",
        total_cost: 4400,
      },
      {
        id: 4,
        name: "DevOps",
        monthly_budget: 3000,
        cost_center: "DEV-001",
        total_cost: 2330,
      },
    ],

    top_cost_drivers: [
      { name: "EC2", cost: 6939, percentage: 45.0, resource_count: 20 },
      { name: "RDS", cost: 3855, percentage: 25.0, resource_count: 6 },
      { name: "S3", cost: 2313, percentage: 15.0, resource_count: 10 },
    ],

    monthly_trend: [
      {
        month: "2024-07",
        total_cost: 14200,
        EC2: 6200,
        RDS: 3600,
        S3: 2100,
        Lambda: 1500,
        Other: 800,
      },
      {
        month: "2024-08",
        total_cost: 14800,
        EC2: 6500,
        RDS: 3700,
        S3: 2200,
        Lambda: 1550,
        Other: 850,
      },
      {
        month: "2024-09",
        total_cost: 15100,
        EC2: 6700,
        RDS: 3750,
        S3: 2250,
        Lambda: 1520,
        Other: 880,
      },
      {
        month: "2024-10",
        total_cost: 15300,
        EC2: 6800,
        RDS: 3800,
        S3: 2280,
        Lambda: 1530,
        Other: 890,
      },
      {
        month: "2024-11",
        total_cost: 15420,
        EC2: 6939,
        RDS: 3855,
        S3: 2313,
        Lambda: 1542,
        Other: 771,
      },
    ],
  };
};

export const getServices = async (): Promise<Service[]> => {
  // const response = await api.get('/services')
  return [
    {
      id: 1,
      name: "EC2",
      service_type: "Compute",
      monthly_cost: 6939,
      category: "Core",
      description: "Elastic Compute Cloud instances",
      resource_count: 20,
      percentage_of_total: 45,
    },
    {
      id: 2,
      name: "RDS",
      service_type: "Database",
      monthly_cost: 3855,
      category: "Core",
      description: "Relational Database Service",
      resource_count: 6,
      percentage_of_total: 25,
    },
    {
      id: 3,
      name: "S3",
      service_type: "Storage",
      monthly_cost: 2313,
      category: "Storage",
      description: "Simple Storage Service",
      resource_count: 10,
      percentage_of_total: 15,
    },
    {
      id: 4,
      name: "Lambda",
      service_type: "Compute",
      monthly_cost: 1542,
      category: "Serverless",
      description: "Serverless compute functions",
      resource_count: 12,
      percentage_of_total: 10,
    },
    {
      id: 5,
      name: "Other",
      service_type: "Various",
      monthly_cost: 771,
      category: "Other",
      description: "Other AWS services",
      resource_count: 0,
      percentage_of_total: 5,
    },
  ];
};

export const getServiceDrilldown = async (
  serviceName: string
): Promise<ServiceDrilldown> => {
  const response = await api.get(`/services/${serviceName}`);
  return response.data;
};

export const getResourceMetrics = async (resourceId: number) => {
  // const response = await api.get(`/metrics/${resourceId}`)
  return {
    cpu: [35, 40, 38, 42],
    memory: [70, 75, 72, 80],
    network_in: [10, 20, 30],
    network_out: [5, 15, 25],
  };
};

export const getDepartments = async (): Promise<Department[]> => {
  // const response = await api.get('/departments')
  return [
    {
      id: 1,
      name: "Engineering",
      monthly_budget: 10000,
      cost_center: "ENG-001",
      total_cost: 4960,
    },
    {
      id: 2,
      name: "Data Science",
      monthly_budget: 5000,
      cost_center: "DS-001",
      total_cost: 3730,
    },
    {
      id: 3,
      name: "Infrastructure",
      monthly_budget: 4000,
      cost_center: "INF-001",
      total_cost: 4400,
    },
    {
      id: 4,
      name: "DevOps",
      monthly_budget: 3000,
      cost_center: "DEV-001",
      total_cost: 2330,
    },
  ];
};

export const getDepartmentBreakdown = async (deptId: number) => {
  const response = await api.get(`/departments/${deptId}/breakdown`)
  return response.data
}

export const getReports = async (): Promise<AIReport[]> => {
  // const response = await api.get('/get-recommendation')
  const data = {
    ec2: {
      status_code: 200,
      media_type: "application/json",
      background: null,
      body: '{"summary":"As an AWS FinOps consultant, I am unable to perform a precise analysis of EC2 cost justification and EBS IOPS optimization without the actual \'AWS Usage data\'. The provided data was an empty array. However, I can outline the typical methodology and provide illustrative examples of findings and recommendations I would generate if the data were available, demonstrating my expertise in identifying cost optimization opportunities for EC2 instances and EBS volumes based on usage patterns.","total_cost_analyzed":0.0,"potential_savings":0.0,"savings_percentage":0.0,"findings":[{"issue":"No AWS Usage data was provided for analysis. Therefore, specific EC2 instance cost justification and EBS IOPS analysis cannot be performed.","recommendation":"Please provide the AWS Usage data (e.g., AWS Cost Explorer reports, CloudWatch metrics for CPU utilization, memory utilization, network I/O, EBS Read/Write IOPS, EBS queue length) for a specified period (e.g., last 30 or 90 days). The data should ideally include Instance IDs, Instance Types, CPU Utilization (Average/Max), Memory Utilization (Average/Max), EBS Volume IDs, EBS Type, Provisioned IOPS, Observed IOPS (Average/Max), and associated costs.","justification":"Not Applicable - Data Missing","potential_savings":0.0},{"issue":"Hypothetical: A \'t3.large\' EC2 instance (Instance ID: i-1234567890abcdef0) has an average CPU utilization of 7% and peak utilization of 15% over the last 30 days, indicating significant underutilization for its instance type. Current monthly cost: $75.00.","recommendation":"Right-size the instance type. Based on the low CPU usage, consider downgrading to a \'t3.medium\' or \'t3.small\'. Verify memory usage before making the change. If memory is also low, \'t3.small\' is a strong candidate. For non-critical workloads, consider a Spot instance or a Savings Plan for the new smaller instance type.","justification":"Not Justified","potential_savings":45.0},{"issue":"Hypothetical: A \'m5.xlarge\' EC2 instance (Instance ID: i-0abcdef1234567890) identified as a development server, is running 24/7 but only actively used during business hours (9 AM - 6 PM, Mon-Fri). Current monthly cost: $150.00.","recommendation":"Implement scheduled stop/start for this non-production instance. Utilize AWS Instance Scheduler, AWS Lambda functions, or AWS Systems Manager automation to automatically stop the instance outside business hours and on weekends. This could reduce operational time from ~720 hours/month to ~180 hours/month.","justification":"Partially Justified","potential_savings":112.5},{"issue":"Hypothetical: A \'c5.2xlarge\' EC2 instance (Instance ID: i-abcdef01234567890) shows consistent high CPU (average 85-95%) and memory usage (average 90%) during operational hours, indicating it\'s appropriately sized and heavily utilized for its workload. Current monthly cost: $200.00.","recommendation":"The instance appears to be well-utilized. Consider purchasing a Reserved Instance (RI) or applying a Savings Plan for this instance to reduce its hourly cost, especially if the workload is stable and long-term.","justification":"Justified","potential_savings":60.0},{"issue":"Hypothetical: An \'gp3\' EBS volume (Volume ID: vol-1234567890abcdef0) is provisioned with 10,000 IOPS and 500 MiB/s throughput, but CloudWatch metrics show an average observed IOPS of 600 and peak throughput of 80 MiB/s over 30 days. Current monthly cost: $150.00.","recommendation":"Optimize \'gp3\' provisioning. The base \'gp3\' volume offers 3,000 IOPS and 125 MiB/s throughput for the first 1,000 GiB at no additional charge. Reduce provisioned IOPS to 3,000 and throughput to 125 MiB/s. If the observed peak of 600 IOPS is acceptable without exceeding burst limits, even further reduction (e.g., to 1,000 or 2,000 IOPS) could be considered, incurring minimal additional cost above the base.","justification":"Not Justified","potential_savings":100.0},{"issue":"Hypothetical: An \'io2\' EBS volume (Volume ID: vol-0abcdef1234567890) provisioned with 5,000 IOPS for a critical database, shows peak observed IOPS of 4,800 during daily busy hours, with occasional spikes to 5,000 leading to minor performance degradation alerts. Current monthly cost: $250.00.","recommendation":"The volume is near its provisioned capacity during peak usage. To prevent potential performance bottlenecks and ensure smooth operation of the critical database, consider a slight increase in provisioned IOPS (e.g., to 6,000 IOPS) to provide a comfortable buffer. Alternatively, investigate if application-level optimizations can reduce IOPS demand.","justification":"Partially Justified","potential_savings":-50.0}]}',
      raw_headers: [
        ["content-length", "4657"],
        ["content-type", "application/json"],
      ],
    },
    ebs: {
      status_code: 200,
      media_type: "application/json",
      background: null,
      body: '{"summary":"No AWS usage data was provided for analysis. Therefore, I cannot generate specific, data-driven findings or provide concrete cost optimization recommendations. The examples below are illustrative of the types of analyses and recommendations I would provide if data were available, demonstrating the structure and depth of a typical FinOps assessment.","total_cost_analyzed":0.0,"potential_savings":0.0,"savings_percentage":0.0,"findings":[{"issue":"Illustrative Example: EC2 instance \'dev-app-server-01\' (t3.large, Linux) shows an average CPU utilization of 7% and a peak of 25% over the last 30 days. Costing approximately $69.00/month (on-demand). CloudWatch agent data (if provided) might show memory usage consistently below 2GB out of 8GB.","recommendation":"Rightsizing: Downgrade \'dev-app-server-01\' from t3.large to t3.medium. A t3.medium provides 2 vCPU and 4GB RAM, which is more than sufficient for the observed usage pattern. This instance is likely overprovisioned for its development workload. If memory is not monitored, ensure CloudWatch agent is deployed for comprehensive metrics.","justification":"Not Justified","potential_savings":34.5},{"issue":"Illustrative Example: EBS volume \'prod-db-data\' (gp3, 1000GB, provisioned 10,000 IOPS, 500 MB/s throughput) attached to \'prod-db-instance-02\'. Observed average IOPS are 1,200 (read+write) and throughput is 80 MB/s over a 7-day period. This volume costs approximately $150.00/month.","recommendation":"EBS Optimization: Reduce the provisioned IOPS for \'prod-db-data\' from 10,000 to 2,000 and throughput from 500 MB/s to 150 MB/s. This still provides a significant buffer above peak observed usage while reducing costs. Monitor performance after the change to ensure application stability.","justification":"Not Justified","potential_savings":70.0},{"issue":"Illustrative Example: EC2 instance \'legacy-worker-03\' (m4.xlarge) has been running continuously for 18 months. Average CPU is 15%, but it experiences nightly spikes to 60% for 2 hours due to a batch job. The instance is not covered by any Savings Plan or Reserved Instance.","recommendation":"Instance Modernization & Purchase Option: Migrate \'legacy-worker-03\' to an m5.xlarge or m6i.xlarge for better price-performance. Additionally, given its consistent uptime, purchase a 1-year Convertible Savings Plan for this instance type (or a compute SP if other instance types are also considered). For the nightly spike, consider if the batch job could be containerized and run on AWS Fargate or as an EC2 Spot Instance to further reduce costs, or if the instance could be scaled up/down during the batch window.","justification":"Partially Justified (due to batch spike, but continuous on-demand is inefficient)","potential_savings":95.0},{"issue":"Illustrative Example: An EC2 instance \'test-env-app\' (c5.large) has been in a \'Stopped\' state for 45 days. Its attached EBS root volume (gp2, 30GB) and one data volume (gp2, 100GB) are still incurring costs.","recommendation":"Resource Cleanup: Terminate the \'test-env-app\' EC2 instance and delete its associated EBS volumes if they are no longer required. Ensure no critical data resides on these volumes or has been backed up before deletion. If the environment is needed periodically, consider using AMI backups and launching instances only when needed, or leveraging AWS Backup lifecycle policies.","justification":"Not Justified","potential_savings":12.0}]}',
      raw_headers: [
        ["content-length", "3445"],
        ["content-type", "application/json"],
      ],
    },
  };

   const extractMonthlyCost = (issueText: string): number => {
    const match = issueText.match(/Current monthly cost:\s*\$?(\d+(\.\d+)?)/i);
    return match ? parseFloat(match[1]) : 0;
  };

  const result = Object.entries(data).map(([service, entry], index) => {
    const parsed = JSON.parse(entry.body);

    const findings = parsed.findings || [];

    // 👉 Sum of all “Current monthly cost” extracted from issue text
    const totalCurrentSpend = findings.reduce((sum, f) => {
      return sum + extractMonthlyCost(f.issue);
    }, 0);

    // 👉 Sum of all potential savings
    const totalMonthlySavings = findings.reduce((sum, f) => {
      return sum + (f.potential_savings || 0);
    }, 0);

    return {
      id: index + 1,
      analysis_date: new Date().toISOString(),
      total_current_spend: totalCurrentSpend,
      total_monthly_savings: totalMonthlySavings,
      optimization_count: findings.length,
      executive_summary: parsed.summary || "",
      recommendations: findings.map((f, idx) => ({
        id: idx + 1,
        justification_status: f.justification,
        issue: f.issue,
        recommendation: f.recommendation,
        savings: f.potential_savings
      }))
    };
  });

}

export const getReport = async (reportId: number): Promise<AIReport> => {
  const response = await api.get(`/reports/${reportId}`)
  return response.data
}

export const triggerAnalysis = async (): Promise<AIReport> => {
  const response = await api.post('/analyze')
  return response.data
}

export default api
