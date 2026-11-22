# Security Policy

## Supported Versions

Priorify is currently under active development. Security updates are applied to the latest version available in the `main` branch.

| Version | Supported |
|---|---|
| Latest version (`main`) | Yes |
| Older versions | No |

## Reporting a Vulnerability

We take security vulnerabilities seriously and appreciate responsible disclosure.

If you discover a security vulnerability in Priorify:

1. Do not disclose the vulnerability publicly.
2. Report it privately through GitHub's **Private Vulnerability Reporting** feature, if enabled for this repository.
3. Include a clear description of the vulnerability and the steps required to reproduce it.
4. Include any relevant logs, screenshots, or proof-of-concept details that can help us investigate.

Please do not include real passwords, API keys, access tokens, or other sensitive credentials in your report.

We will review reported vulnerabilities, investigate their impact, and work on appropriate fixes. We will communicate with the reporter when possible.

## Security Measures

Priorify uses automated security checks in its CI/CD pipeline to identify potential security issues.

The following tools are integrated into the project:

- **Snyk:** Scans backend and frontend dependencies for known vulnerabilities.
- **Trivy:** Scans repository files, Docker images, dependencies, secrets, and configuration for security issues.
- **Gitleaks:** Detects accidentally committed secrets and credentials.
- **SonarCloud:** Performs code analysis and checks code quality and security-related issues.
- **Dockerfile Lint:** Checks Dockerfiles for common errors and security-related best practices.

## Dependency and Container Security

- Dependencies are installed using lockfiles to maintain consistent installations.
- Production Docker images are scanned for known vulnerabilities.
- Security updates are applied to container operating system packages.
- Production backend containers run as a non-root user.
- High and critical vulnerabilities are configured to fail the relevant Trivy and Snyk security checks.

## Secrets Management

- Sensitive credentials must not be committed to the repository.
- GitHub Actions secrets are used for sensitive CI/CD configuration.
- Environment variables are used to provide application configuration.
- API keys, database credentials, and access tokens must be kept private.

## Responsible Disclosure

We appreciate security researchers and contributors who help improve Priorify's security. Please allow the project maintainers reasonable time to investigate and address reported vulnerabilities before making them public.