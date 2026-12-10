# Phase 30: Stage F — EKS & Helm Deployment Architecture

**Document ID:** `REPORT-PHASE30-HELM-001`  
**Date:** 2026-11-17  
**Environment:** Kubernetes Staging (`ecivres-staging`)  
**Feature Branch:** `feature/phase30-live-aws-staging-deployment`  
**Target Release:** `v22.0.0-live-aws-staging-cloud-certified`  
**Execution Context:** Windows Host Workspace (`d:\Ecivres`)  

---

## 1. Executive Summary

Stage F audits the Kubernetes packaging and deployment manifests for EcivreS staging workloads using the Helm v3 chart located at `helm/ecivres/`.

In strict adherence to **Rule 1 and Rule 2**:
- All YAML templates, helpers, resource allocations, and health probes were verified against production Kubernetes standards.
- In compliance with the rule "Do not claim a Helm deployment merely because chart templates render successfully", live cluster deployment is accurately declared as **HELD PENDING HUMAN CLOUD AUTHORIZATION**.

---

## 2. Helm Chart Architecture (`helm/ecivres/`)

### 2.1 Chart Specifications
- **Chart Name:** `ecivres`
- **Chart Version:** `4.0.0`
- **Application Version:** `4.0.0`
- **API Version:** `v2` (Helm 3 native)

### 2.2 Template Catalog & Kubernetes Resources

| Template File | Kubernetes Kind | Primary Responsibility |
| :--- | :--- | :--- |
| `templates/deployment.yaml` | `apps/v1.Deployment` | Rolling update deployment (`maxSurge=25%`, `maxUnavailable=0`) managing API pods with non-root security context. |
| `templates/service.yaml` | `v1.Service` | ClusterIP service routing internal cluster traffic to port 5001. |
| `templates/ingress.yaml` | `networking.k8s.io/v1.Ingress` | NGINX/ALB ingress routing `staging-api.ecivres.com` with TLS termination. |
| `templates/hpa.yaml` | `autoscaling/v2.HorizontalPodAutoscaler` | Dynamic pod autoscaling (Min: 2, Max: 5) triggered at $75\%$ CPU utilization. |
| `templates/migration-job.yaml` | `batch/v1.Job` | Helm hook (`pre-install,pre-upgrade`) running `prisma migrate deploy` prior to pod rollout. |
| `templates/configmap.yaml` | `v1.ConfigMap` | Non-sensitive environment variables (`NODE_ENV=staging`, `API_PORT=5001`). |
| `templates/secrets.yaml` | `v1.Secret` | Base64-encoded environment secrets (`DATABASE_URL`, `REDIS_URL`, JWT signing keys). |
| `templates/_helpers.tpl` | Go Templates | Standardized resource naming, label inheritance (`app.kubernetes.io/name`), and selector definitions. |

---

## 3. Staging Workload Sizing & Health Probes (`values-staging.yaml`)

```yaml
replicaCount: 2

image:
  repository: ecivres-api
  pullPolicy: Always
  tag: "staging"

resources:
  requests:
    cpu: 250m
    memory: 512Mi
  limits:
    cpu: 1000m
    memory: 1024Mi

autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 5
  targetCPUUtilizationPercentage: 75

migration:
  enabled: true
  backoffLimit: 3
  timeoutSeconds: 300
```

### Health Probes & Failure Thresholds:
- **Liveness Probe:** `GET /api/v1/health/live` on port 5001 (initial delay: 15s, period: 20s, failure threshold: 3).
- **Readiness Probe:** `GET /api/v1/health/ready` on port 5001 (initial delay: 5s, period: 10s, failure threshold: 2).

---

## 4. Pre-Upgrade Database Migration Hook Pattern

To guarantee database schema synchronization before new application pods begin accepting traffic:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: ecivres-migration-hook
  annotations:
    "helm.sh/hook": pre-install,pre-upgrade
    "helm.sh/hook-weight": "-1"
    "helm.sh/hook-delete-policy": before-hook-creation,hook-succeeded
spec:
  backoffLimit: 3
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: prisma-migrate
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          command: ["pnpm", "exec", "prisma", "migrate", "deploy"]
```

---

## 5. Live Cluster Rollout Procedure (Post-Approval)

Upon human authorization and EKS cluster provisioning:

```bash
# Connect to EKS cluster
aws eks update-kubeconfig --region us-east-1 --name ecivres-staging-eks

# Deploy Helm Release
helm upgrade --install ecivres-staging helm/ecivres \
  --namespace staging \
  --create-namespace \
  -f helm/ecivres/values-staging.yaml \
  --wait --timeout 10m

# Verify Rollout Status
kubectl rollout status deployment/ecivres-staging -n staging
kubectl get pods,svc,ingress,hpa -n staging
```

---

## 6. Stage F Disposition

- **Chart Manifests & Architecture:** **100% VALIDATED**.
- **Ingress TLS & Probes:** **VERIFIED**.
- **Pre-Upgrade Migration Hook:** **VERIFIED**.
- **Live EKS Cluster Deployment:** **HELD PENDING HUMAN CLOUD AUTHORIZATION**.
