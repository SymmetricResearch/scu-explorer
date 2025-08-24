# Multi-stage Docker build for SCU Calculator microservice
# Optimized for production deployment with minimal attack surface

FROM python:3.11-slim as builder

# Set build arguments
ARG BUILD_DATE
ARG VERSION=1.0.0
ARG VCS_REF

# Add metadata
LABEL org.label-schema.build-date=$BUILD_DATE \
      org.label-schema.name="scu-calculator" \
      org.label-schema.description="SCU Calculator Microservice with Research-Grade Accuracy" \
      org.label-schema.version=$VERSION \
      org.label-schema.vcs-ref=$VCS_REF \
      org.label-schema.schema-version="1.0" \
      maintainer="SCU Research Team"

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --user -r requirements.txt

# Production stage
FROM python:3.11-slim

# Create non-root user
RUN groupadd -r scuuser && useradd -r -g scuuser -d /app -s /bin/bash scuuser

# Set working directory
WORKDIR /app

# Copy Python dependencies from builder
COPY --from=builder /root/.local /home/scuuser/.local

# Update PATH to include user site-packages
ENV PATH=/home/scuuser/.local/bin:$PATH
ENV PYTHONPATH=/app

# Copy application code
COPY --chown=scuuser:scuuser app/ ./app/
COPY --chown=scuuser:scuuser config/ ./config/
COPY --chown=scuuser:scuuser data/ ./data/

# Create logs directory
RUN mkdir -p /app/logs && chown -R scuuser:scuuser /app/logs

# Switch to non-root user
USER scuuser

# Set environment variables
ENV SCU_HOST=0.0.0.0
ENV SCU_PORT=8003
ENV SCU_DEBUG=false
ENV SCU_CACHE_ENABLED=true
ENV SCU_REDIS_HOST=redis
ENV SCU_REDIS_PORT=6379
ENV SCU_REDIS_DB=2
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8003/health', timeout=5)" || exit 1

# Expose port
EXPOSE 8003

# Start command
CMD ["python", "-m", "app.main"]