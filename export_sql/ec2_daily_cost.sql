
CREATE TABLE IF NOT EXISTS ec2_daily_cost (
    instance_id TEXT,
    instance_name TEXT,
    instance_type TEXT,
    date DATE,
    cost DOUBLE PRECISION
);

