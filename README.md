# Priorify – DevOps Project

## 1. Project Overview

Priorify is a web application consisting of a React frontend and a Node.js backend. This project focuses on containerization, CI/CD automation, security scanning, and deployment using AWS infrastructure.

## 2. Technologies Used

- **Frontend:** React
- **Backend:** Node.js
- **Containerization:** Docker and Docker Compose
- **CI/CD:** GitHub Actions
- **Security:** Gitleaks, Snyk, Trivy, Hadolint
- **Code Quality:** ESLint, Prettier, SonarQube
- **Cloud Infrastructure:** AWS EC2, ECR, IAM, Systems Manager
- **Load Balancing:** AWS Application Load Balancer
- **Monitoring:** AWS CloudWatch
- **Deployment Authentication:** GitHub Actions OIDC

## 3. Run the Application Locally

### Prerequisites

- Git
- Docker Desktop
- Docker Compose

### Step 1: Clone the Repository

```bash
git clone https://github.com/DevOpsPriorify/Priorify-DevOps.git
cd Priorify-DevOps
```

### Step 2: Configure Backend Environment

Create the environment file:

`backend/.env`

Add the environment variables required by the backend application. Use the variable names expected by the backend source code.

Do not upload credentials or environment files to GitHub.

### Step 3: Build and Run

Execute:

```bash
docker compose up -d --build
```

### Step 4: Verify Containers

```bash
docker compose ps
```

View logs:

```bash
docker compose logs -f
```

### Application URLs

- Frontend: http://localhost:8080
- Backend health endpoint: http://localhost:5000/health

The backend has a health check, and the frontend starts after the backend becomes healthy.

## 4. Continuous Integration (CI)

The project uses GitHub Actions to automate application checks and security scanning.

The CI pipeline includes:

- Frontend and backend checks
- Prettier for code formatting
- ESLint for code linting
- Backend tests
- Hadolint for Dockerfile linting
- Gitleaks for secret detection
- Snyk for dependency vulnerability scanning
- SonarQube for static code analysis
- Trivy for filesystem and Docker image scanning

The workflow is maintained in:

`.github/workflows/ci.yml`

CI execution results can be viewed under the repository's GitHub Actions tab.

## 5. Continuous Deployment (CD)

The deployment workflow is maintained in:

`.github/workflows/deployment.yml`

It runs after a successful CI workflow on the `main` branch.

### Deployment Process

1. Checks out the successfully tested commit.
2. Authenticates to AWS using GitHub Actions OIDC.
3. Logs in to Amazon ECR.
4. Builds backend and frontend Docker images.
5. Pushes images to their respective ECR repositories.
6. Records the previous ECR image digests.
7. Backs up the currently running application images on both EC2 instances.
8. Uses AWS Systems Manager to deploy the new images.
9. Checks backend and frontend health on both instances.
10. Attempts automatic rollback if deployment or health verification fails.

### AWS Configuration

| Resource | Configuration |
|---|---|
| Region | eu-north-1 |
| Backend ECR | priorify-backend |
| Frontend ECR | priorify-frontend |
| EC2 Instance 1 | i-02875b81e81c2a21b |
| EC2 Instance 2 | i-0b6f84d0b27bd0113 |
| Application directory | /opt/priorify |
| Backend port | 5000 |
| Frontend port | 8080 |

**Live Application:**  
http://priorify-alb-1142854154.eu-north-1.elb.amazonaws.com/Homepage

## 6. Deploy from Scratch

The GitHub Actions deployment workflow deploys the application to existing AWS infrastructure. It does not create the entire AWS infrastructure automatically.

Before deployment, configure the following:

1. Create the AWS VPC, subnets, routing, and security groups.
2. Create the required EC2 instances.
3. Create the backend and frontend ECR repositories.
4. Configure the required EC2 IAM role and Systems Manager access.
5. Install Docker, Docker Compose, and the SSM Agent on the EC2 instances.
6. Configure the `/opt/priorify` directory on both instances.
7. Add the production Docker Compose configuration and backend environment file.
8. Configure the Application Load Balancer and target groups.
9. Configure the GitHub OIDC identity provider and IAM deployment role.
10. Add the required GitHub repository variables and secrets, including AWS role ARN, region, account ID, and security-tool tokens where required.
11. Verify that both EC2 instances are online in Systems Manager and can access ECR.
12. Merge a change into `main` after CI succeeds to trigger the deployment workflow.

For a different AWS account or repository, update the instance IDs, resource names, IAM trust policy, and GitHub configuration accordingly.

## 7. Automatic Rollback

An automatic rollback mechanism is implemented in the CD workflow.

Before deployment, the workflow:

- Records previous backend and frontend ECR image digests.
- Creates local rollback tags for the currently running images on both EC2 instances.

If deployment or health verification fails, the workflow attempts to:

1. Restore the previous backend and frontend images.
2. Restart the application containers.
3. Verify application health.
4. Restore the previous ECR `latest` tags.

The backup and normal deployment processes have been verified successfully on both EC2 instances. Actual failure-triggered rollback execution has not been tested on production.

## 8. Monitoring and Troubleshooting

Useful Docker commands:

```bash
docker compose ps
docker compose logs --tail=100
docker compose logs -f backend
docker compose logs -f frontend
```

For deployment problems:

- Check GitHub Actions logs.
- Check AWS Systems Manager command results.
- Verify EC2 instance status.
- Check ECR access and image availability.
- Review backend and frontend health checks.
- Check CloudWatch monitoring and alarms.

## 9. Stop and Tear Down

### Local Environment

Stop and remove containers and the Compose network:

```bash
docker compose down
```

To also remove Compose-managed volumes:

```bash
docker compose down -v
```

**Warning:** The second command deletes persistent Compose-managed data.

To remove locally built images:

```bash
docker compose down --rmi local
```

### AWS Environment

The CD workflow does not automatically delete AWS infrastructure. To remove the project environment:

1. Disable the deployment workflow to prevent further deployments.
2. Remove the EC2 instances from their target groups and Auto Scaling Group.
3. Set Auto Scaling capacity to zero and delete the group if no longer needed.
4. Terminate the EC2 instances.
5. Delete the Application Load Balancer and target groups.
6. Delete the ECR repositories and their images if no longer required.
7. Remove project-specific CloudWatch alarms and dashboards.
8. Remove project-specific IAM roles and policies if no longer used.
9. Remove project-specific security groups, subnets, and VPC after checking their dependencies.

Before deleting resources, back up required data and confirm that the resources are not shared with other applications. AWS deletion may cause permanent data loss and service downtime.

## 10. Repository Structure

```text
Priorify-DevOps/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deployment.yml
├── backend/
│   ├── Dockerfile
│   └── application files
├── frontend/
│   ├── Dockerfile
│   └── application files
├── docker-compose.yml
└── README.md
```
