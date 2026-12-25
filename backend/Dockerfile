FROM python:3.13-slim

ARG TERRAFORM_VERSION=1.10.5
ARG TRIVY_VERSION=0.58.1

WORKDIR /app

# Install system dependencies + HashiCorp Terraform & Aqua Trivy binaries
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    unzip \
    ca-certificates \
    && ARCH="$(dpkg --print-architecture)" \
    && case "$ARCH" in \
         amd64) TF_ARCH="amd64"; TRIVY_ARCH="Linux-64bit" ;; \
         arm64) TF_ARCH="arm64"; TRIVY_ARCH="Linux-ARM64" ;; \
         *) echo "Unsupported architecture: $ARCH" && exit 1 ;; \
       esac \
    && curl -fsSL "https://releases.hashicorp.com/terraform/${TERRAFORM_VERSION}/terraform_${TERRAFORM_VERSION}_linux_${TF_ARCH}.zip" -o /tmp/terraform.zip \
    && unzip -q /tmp/terraform.zip -d /usr/local/bin \
    && chmod +x /usr/local/bin/terraform \
    && curl -fsSL "https://github.com/aquasecurity/trivy/releases/download/v${TRIVY_VERSION}/trivy_${TRIVY_VERSION}_${TRIVY_ARCH}.tar.gz" -o /tmp/trivy.tar.gz \
    && tar -xzf /tmp/trivy.tar.gz -C /usr/local/bin trivy \
    && chmod +x /usr/local/bin/trivy \
    && rm -rf /tmp/terraform.zip /tmp/trivy.tar.gz /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Prepare isolated workspace directory and run as non-root user
RUN useradd -m opspilot \
    && mkdir -p /app/terraform_workspaces \
    && chown -R opspilot:opspilot /app
USER opspilot

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
