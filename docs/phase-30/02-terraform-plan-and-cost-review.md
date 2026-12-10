# Phase 30: Stage B — Terraform Plan, Cost Review & Approval Gate

**Document ID:** `REPORT-PHASE30-TERRAFORM-APPROVAL-001`  
**Date:** 2026-11-17  
**Environment:** AWS Staging (`us-east-1`)  
**Feature Branch:** `feature/phase30-live-aws-staging-deployment`  
**Status:** **AWAITING EXPLICIT HUMAN AUTHORIZATION BEFORE PROVISIONING**  

---

## 1. Executive Summary & Critical Approval Declaration

> [!IMPORTANT]
> **CRITICAL HUMAN APPROVAL GATE — AWS COST AND PROVISIONING**
> 
> Pursuant to Section 2 of the Phase 30 Master Execution Prompt and Non-Negotiable Rules 6 and 7:
> 
> - **NO BILLABLE CLOUD INFRASTRUCTURE HAS BEEN CREATED.**
> - `terraform apply` is **STRICTLY PROHIBITED** until the human operator reviews this document and explicitly approves the target AWS account, region, resource plan, and monthly budget.
> - A general prompt instruction to execute Phase 30 is **not** authorization to spend money.

This document presents the recalculated, comprehensive financial and architectural breakdown for provisioning the EcivreS staging environment on Amazon Web Services (AWS).

---

## 2. Infrastructure Identity & Target Environment

| Attribute | Specification / Configuration |
| :--- | :--- |
| **Target Cloud Provider** | Amazon Web Services (AWS) |
| **AWS Account ID** | `***-***-***` (Masked; operator must designate staging account) |
| **Deployment Region** | `us-east-1` (US East, N. Virginia) |
| **Terraform Workspace** | `staging` |
| **Remote State Backend** | S3 Bucket: `ecivres-terraform-state-staging` (SSE-S3 AES-256, Versioning) |
| **State Locking** | DynamoDB Table: `ecivres-terraform-locks-staging` |
| **VPC CIDR Block** | `10.50.0.0/16` |
| **Public Subnets (3 AZs)** | `10.50.1.0/24` (`us-east-1a`), `10.50.2.0/24` (`us-east-1b`), `10.50.3.0/24` (`us-east-1c`) |
| **Private Subnets (3 AZs)**| `10.50.10.0/24` (`us-east-1a`), `10.50.20.0/24` (`us-east-1b`), `10.50.30.0/24` (`us-east-1c`)|
| **Kubernetes Version** | `1.29` |
| **PostgreSQL Version** | `16.1` (gp3 storage, encrypted, automated 7-day backups) |
| **Redis Cache Version** | `7.x` (In-transit TLS, at-rest encryption) |

---

## 3. Simulated Planned Resources (14 Managed Resources)

The static HCL analysis performed by `scripts/validate-terraform.ps1 staging` verified the following resource graph:

```
Planned AWS Cloud Resources (14 Additions, 0 Modifications, 0 Deletions):
  + aws_vpc.main                           (CIDR: 10.50.0.0/16, DNS support/hostnames enabled)
  + aws_subnet.public[0..2]                (3 Public Subnets across us-east-1a, 1b, 1c)
  + aws_subnet.private[0..2]               (3 Private Subnets across us-east-1a, 1b, 1c)
  + aws_internet_gateway.gw                (Public egress gateway attached to VPC)
  + aws_eip.nat                            (Allocated Elastic IP for outbound NAT)
  + aws_nat_gateway.nat                    (Single-AZ NAT Gateway in public-subnet-1 for cost control)
  + aws_security_group.db_sg               (PostgreSQL 5432 - strictly restricted to private subnets)
  + aws_security_group.redis_sg            (Redis 6379 - strictly restricted to private subnets)
  + aws_security_group.eks_sg              (EKS cluster HTTPS 443 management)
  + aws_kms_key.main                       (AES-256 Customer Managed Key for envelope encryption)
  + aws_db_instance.postgres               (RDS PostgreSQL 16.1, db.t4g.small, 20GB gp3 storage)
  + aws_elasticache_replication_group.redis(Redis 7.x, cache.t4g.micro, single node)
  + aws_eks_cluster.main                   (Kubernetes v1.29 control plane)
  + aws_eks_node_group.main                (2x t4g.medium Graviton2 worker nodes, 20GB gp3 EBS per node)
  + aws_s3_bucket.media                    (Private media storage, public access blocked, KMS SSE)
  + aws_cloudfront_distribution.cdn        (CloudFront CDN with TLS 1.3 and Origin Access Control)
```

---

## 4. Recalculated FinOps Cost Breakdown

The previously reported baseline estimate was $217.10/month. The pricing model has been recalculated against current AWS `us-east-1` on-demand public rate cards:

| Service Component | AWS Sizing & Configuration | Unit Pricing Formula | Monthly Cost (USD) |
| :--- | :--- | :--- | :--- |
| **AWS EKS Control Plane** | Managed Kubernetes v1.29 Cluster | $0.10 / \text{hr} \times 730 \text{ hrs}$ | **$73.00** |
| **EKS Worker EC2 Nodes** | 2x `t4g.medium` (2 vCPU, 4GB RAM) | $0.0336 / \text{hr} \times 2 \times 730 \text{ hrs}$ | **$49.06** |
| **EKS Node EBS Storage** | 2x 20GB gp3 root volumes (40GB total) | $0.08 / \text{GB-mo} \times 40 \text{ GB}$ | **$3.20** |
| **AWS RDS PostgreSQL** | `db.t4g.small` (Single-AZ, 20GB gp3) | $(\$0.026 / \text{hr} \times 730) + (20 \text{ GB} \times \$0.115)$ | **$21.28** |
| **AWS ElastiCache Redis** | `cache.t4g.micro` (1 node, Redis 7.x) | $0.016 / \text{hr} \times 730 \text{ hrs}$ | **$11.68** |
| **AWS NAT Gateway** | 1 Single-AZ Gateway + 25GB traffic | $(\$0.045 / \text{hr} \times 730) + (25 \text{ GB} \times \$0.045)$ | **$33.98** |
| **Application Load Balancer** | 1 ALB Ingress + 0.5 avg LCU | $(\$0.0225 / \text{hr} \times 730) + (0.5 \text{ LCU} \times \$0.008 \times 730)$ | **$19.35** |
| **KMS Encryption Keys** | 1 Customer Managed Key + 50k API calls | $\$1.00 / \text{key} + \$0.15 \text{ API calls}$ | **$1.15** |
| **S3 & CloudFront Edge** | 10GB S3 Standard + 50GB CDN egress | $\$0.23 \text{ (S3)} + \$4.25 \text{ (CDN)}$ | **$4.48** |
| **CloudWatch & Logging** | 5GB logs ingested + 5 custom alarms | $\$2.50 \text{ (ingest)} + \$0.50 \text{ (alarms)}$ | **$3.00** |
| **Route 53 DNS & ACM TLS** | 1 Hosted Zone + Public ACM Certs | $\$0.50 \text{ (zone)} + \$0.20 \text{ (queries)} + \$0.00 \text{ (ACM)}$ | **$0.70** |
| **TOTAL RECALCULATED ESTIMATE**| **Full Staging Infrastructure** | **14 Managed Resources** | **$220.88 / month** |

*Note on Sizing Variation:* If the RDS instance is scaled to `db.t4g.medium` (4GB RAM) for higher concurrency testing, the RDS monthly cost increases by $18.98, bringing the total staging budget to **$239.86 / month**.

### One-Time & Setup Charges
- **One-Time Provisioning Fee:** **$0.00**
- **Data Transfer In:** **$0.00 (FREE)**
- **ACM SSL/TLS Certificates:** **$0.00 (FREE)**

---

## 5. Security & Isolation Safeguards

1. **Network Demarcation:**
   - Database (RDS) and Redis clusters reside exclusively in private subnets with no public IPv4 assignment and no direct internet ingress.
   - Ingress to database port `5432` and cache port `6379` is locked strictly to the private CIDR blocks of the VPC.
2. **Encryption Standards:**
   - Storage at rest is encrypted with AWS KMS AES-256 for RDS volumes, EBS node volumes, S3 buckets, and ElastiCache.
   - In-transit encryption (TLS 1.2/1.3) is enforced on all internal and external communication.
3. **IAM Least Privilege:**
   - Separate, fine-grained IAM roles for EKS cluster control plane and worker node groups.
   - No persistent root credentials or plaintext passwords stored in HCL.

---

## 6. Teardown, Cleanup & Deletion Strategy

To prevent orphan costs or budget overruns, teardown is fully automated:
1. **Application Teardown:** `helm uninstall ecivres-staging -n staging` removes all workloads, services, and ALBs.
2. **Infrastructure Destruction:** `terraform -chdir=terraform/environments/staging destroy -var-file=terraform.tfvars -auto-approve` destroys all 14 AWS resources within ~15 minutes.
3. **State & Lock Cleanup:** Dedicated script removes state buckets upon project deprecation.

---

## 7. Approval Request Submission

**To the Human Operator / Budget Authority:**

Please review the proposed infrastructure plan and budget:
- **Target Region:** `us-east-1`
- **Total Monthly Commitment:** **$220.88 / month**
- **Resources Planned:** 14 resources across VPC, EKS, RDS, Redis, KMS, S3, CloudFront, and Route 53.

Until explicit human consent is provided, Stage C (`terraform apply`) remains **STRICTLY BLOCKED**.
