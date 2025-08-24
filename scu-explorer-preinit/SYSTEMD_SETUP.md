# SCU Explorer Production Systemd Setup

This document provides comprehensive instructions for deploying SCU Explorer as a production systemd service with security hardening, monitoring, and automatic restart capabilities.

## Overview

The production systemd service includes:

- **Hardened Security**: Comprehensive security restrictions and capability limitations
- **Automatic Restart**: Exponential backoff restart on failure with configurable limits
- **Resource Management**: Memory, CPU, and I/O limits for stable operation
- **Health Monitoring**: Pre/post-start checks with systemd notify support
- **Graceful Shutdown**: Proper signal handling and cleanup procedures
- **Environment Management**: Secure configuration file support
- **Network Security**: IP restrictions and address family limitations
- **File System Protection**: Read-only root with specific writable directories

## Prerequisites

### System Requirements

- **Operating System**: Linux with systemd (Ubuntu 20.04+, RHEL 8+, etc.)
- **Python**: Python 3.8 or higher
- **Node.js**: Node.js 16+ (for frontend assets)
- **Database**: PostgreSQL 12+ (recommended) or SQLite for development
- **Cache**: Redis 6+ (recommended for production)
- **Memory**: Minimum 2GB RAM, 4GB+ recommended
- **Disk**: Minimum 5GB free space
- **Network**: Port 8005 available (configurable)

### Required Packages

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -y python3 python3-pip python3-venv nodejs npm postgresql-client redis-tools curl jq

# RHEL/CentOS/Fedora
sudo dnf install -y python3 python3-pip nodejs npm postgresql redis curl jq

# Or using yum on older systems
sudo yum install -y python3 python3-pip nodejs npm postgresql redis curl jq
```

## Installation Steps

### 1. Create Service User and Directories

```bash
# Create dedicated service user for security
sudo useradd --system --home-dir /opt/scu-explorer --create-home --shell /bin/false scu-explorer

# Create required directories
sudo mkdir -p /opt/scu-explorer
sudo mkdir -p /etc/scu-explorer
sudo mkdir -p /var/lib/scu-explorer
sudo mkdir -p /var/log/scu-explorer
sudo mkdir -p /var/cache/scu-explorer

# Set proper ownership
sudo chown -R scu-explorer:scu-explorer /opt/scu-explorer
sudo chown -R scu-explorer:scu-explorer /var/lib/scu-explorer
sudo chown -R scu-explorer:scu-explorer /var/log/scu-explorer
sudo chown -R scu-explorer:scu-explorer /var/cache/scu-explorer
sudo chown -R root:scu-explorer /etc/scu-explorer

# Set secure permissions
sudo chmod 755 /opt/scu-explorer
sudo chmod 755 /var/lib/scu-explorer
sudo chmod 755 /var/log/scu-explorer
sudo chmod 755 /var/cache/scu-explorer
sudo chmod 750 /etc/scu-explorer
```

### 2. Deploy Application Code

```bash
# Clone or copy application to deployment directory
sudo -u scu-explorer git clone https://github.com/scu-research/scu-explorer.git /opt/scu-explorer
# Or copy existing directory:
# sudo cp -r /path/to/scu-explorer/* /opt/scu-explorer/
# sudo chown -R scu-explorer:scu-explorer /opt/scu-explorer

# Install Python dependencies
cd /opt/scu-explorer
sudo -u scu-explorer python3 -m venv venv
sudo -u scu-explorer ./venv/bin/pip install --upgrade pip
sudo -u scu-explorer ./venv/bin/pip install -r requirements.txt

# Build frontend assets
sudo -u scu-explorer npm ci
sudo -u scu-explorer npm run build

# Make scripts executable
sudo chmod +x /opt/scu-explorer/scripts/*.sh
```

### 3. Configure Environment

```bash
# Copy and customize environment configuration
sudo cp /opt/scu-explorer/scu-explorer.env.template /etc/scu-explorer/scu-explorer.env
sudo chown scu-explorer:scu-explorer /etc/scu-explorer/scu-explorer.env
sudo chmod 600 /etc/scu-explorer/scu-explorer.env

# Edit configuration (see Configuration section below)
sudo nano /etc/scu-explorer/scu-explorer.env
```

### 4. Set Up Database

#### PostgreSQL (Recommended for Production)

```bash
# Install and configure PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Create database and user
sudo -u postgres createuser scu_explorer
sudo -u postgres createdb scu_explorer_prod -O scu_explorer
sudo -u postgres psql -c "ALTER USER scu_explorer PASSWORD 'secure_password_here';"

# Update environment file
sudo nano /etc/scu-explorer/scu-explorer.env
# DB_URL=postgresql://scu_explorer:secure_password_here@localhost:5432/scu_explorer_prod
```

#### SQLite (Development/Testing)

```bash
# Create SQLite database directory
sudo mkdir -p /var/lib/scu-explorer/db
sudo chown scu-explorer:scu-explorer /var/lib/scu-explorer/db

# Environment file will use:
# DB_URL=sqlite:///var/lib/scu-explorer/db/scu_explorer.db
```

### 5. Set Up Redis (Optional but Recommended)

```bash
# Install and configure Redis
sudo apt install -y redis-server

# Configure Redis for production
sudo nano /etc/redis/redis.conf
# Uncomment and set: requirepass your_redis_password_here

# Restart Redis
sudo systemctl restart redis

# Update environment file
sudo nano /etc/scu-explorer/scu-explorer.env
# REDIS_URL=redis://:your_redis_password_here@localhost:6379/0
```

### 6. Install Systemd Service

```bash
# Copy service file to systemd directory
sudo cp /opt/scu-explorer/scu-explorer-prod.service /etc/systemd/system/

# Reload systemd to recognize new service
sudo systemctl daemon-reload

# Enable service to start on boot
sudo systemctl enable scu-explorer-prod.service

# Start the service
sudo systemctl start scu-explorer-prod.service
```

## Configuration

### Environment File (`/etc/scu-explorer/scu-explorer.env`)

The environment file contains all configuration options. Key settings to customize:

#### Database Configuration
```bash
# PostgreSQL (recommended)
DB_URL=postgresql://scu_explorer:your_password@localhost:5432/scu_explorer_prod

# SQLite (development)
DB_URL=sqlite:///var/lib/scu-explorer/db/scu_explorer.db
```

#### Redis Configuration
```bash
REDIS_URL=redis://:your_password@localhost:6379/0
CACHE_TTL_SECONDS=900
```

#### Security Settings
```bash
API_KEY_ENABLED=true
API_KEY=your-secure-api-key-here
CORS_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

#### Performance Tuning
```bash
UVICORN_WORKERS=4
UVICORN_PORT=8005
REQUEST_TIMEOUT=30
RESPONSE_CACHE_TTL=300
```

#### Monitoring
```bash
PROMETHEUS_ENABLED=true
SENTRY_DSN=https://your-key@sentry.io/project-id
LOG_LEVEL=info
```

### Feature Flags

Create `/etc/scu-explorer/feature_flags.json`:

```json
{
  "SCU_RANKING_V1": true,
  "TELEMETRY_ENABLED": true,
  "AUTO_CALIBRATION": true,
  "PRICE_INDEX_LIVE": true,
  "MARKETPLACE_SIMULATION": true,
  "EXECUTION_FEEDBACK": true
}
```

## Service Management

### Basic Commands

```bash
# Start service
sudo systemctl start scu-explorer-prod

# Stop service
sudo systemctl stop scu-explorer-prod

# Restart service
sudo systemctl restart scu-explorer-prod

# Reload configuration
sudo systemctl reload scu-explorer-prod

# Check service status
sudo systemctl status scu-explorer-prod

# Enable auto-start on boot
sudo systemctl enable scu-explorer-prod

# Disable auto-start
sudo systemctl disable scu-explorer-prod
```

### Viewing Logs

```bash
# View recent logs
sudo journalctl -u scu-explorer-prod

# Follow logs in real-time
sudo journalctl -u scu-explorer-prod -f

# View logs from last 24 hours
sudo journalctl -u scu-explorer-prod --since "24 hours ago"

# View logs with specific priority
sudo journalctl -u scu-explorer-prod -p info
```

### Health Checks

The service includes comprehensive health monitoring:

```bash
# Manual health check
sudo -u scu-explorer /opt/scu-explorer/scripts/systemd-health-check.sh runtime

# Check API health directly
curl -sf http://localhost:8005/health

# Check service metrics
curl -sf http://localhost:8005/metrics
```

## Monitoring and Alerting

### Service Status Monitoring

```bash
# Check if service is active
systemctl is-active scu-explorer-prod

# Check if service is enabled
systemctl is-enabled scu-explorer-prod

# Get detailed service information
systemctl show scu-explorer-prod
```

### Resource Usage

```bash
# Check memory usage
sudo systemctl show scu-explorer-prod -p MemoryCurrent

# Check CPU usage
sudo systemctl show scu-explorer-prod -p CPUUsageNSec

# Monitor real-time resource usage
sudo systemd-cgtop
```

### Log Rotation

The service uses journald for logging. Configure log retention:

```bash
# Edit journald configuration
sudo nano /etc/systemd/journald.conf

# Recommended settings:
# SystemMaxUse=1G
# RuntimeMaxUse=100M
# MaxRetentionSec=1month

# Restart journald
sudo systemctl restart systemd-journald
```

## Security Considerations

### Firewall Configuration

```bash
# UFW (Ubuntu)
sudo ufw allow 8005/tcp
sudo ufw enable

# firewalld (RHEL/CentOS)
sudo firewall-cmd --permanent --add-port=8005/tcp
sudo firewall-cmd --reload

# iptables (manual)
sudo iptables -A INPUT -p tcp --dport 8005 -j ACCEPT
```

### SSL/TLS Termination

For production, use a reverse proxy like nginx:

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    location / {
        proxy_pass http://localhost:8005;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Security Hardening Validation

The service includes comprehensive security hardening:

```bash
# Verify security settings
sudo systemd-analyze security scu-explorer-prod

# Check for security issues
sudo systemd-analyze verify /etc/systemd/system/scu-explorer-prod.service
```

## Troubleshooting

### Common Issues

#### Service Won't Start

```bash
# Check service status
sudo systemctl status scu-explorer-prod -l

# Check logs
sudo journalctl -u scu-explorer-prod --no-pager

# Verify configuration
sudo -u scu-explorer /opt/scu-explorer/scripts/systemd-health-check.sh pre-start

# Test manual startup
sudo -u scu-explorer -g scu-explorer /opt/scu-explorer/venv/bin/python /opt/scu-explorer/simple_unified_api.py
```

#### Port Already in Use

```bash
# Find process using port
sudo ss -tlnp | grep :8005
sudo lsof -i :8005

# Kill conflicting process
sudo kill -9 <PID>
```

#### Permission Issues

```bash
# Check file permissions
ls -la /opt/scu-explorer/
ls -la /var/lib/scu-explorer/
ls -la /etc/scu-explorer/

# Fix permissions
sudo chown -R scu-explorer:scu-explorer /opt/scu-explorer
sudo chown -R scu-explorer:scu-explorer /var/lib/scu-explorer
```

#### Database Connection Issues

```bash
# Test database connection
sudo -u scu-explorer python3 -c "
import os
os.environ['DB_URL'] = 'your_db_url_here'
from sqlalchemy import create_engine
engine = create_engine(os.environ['DB_URL'])
with engine.connect() as conn:
    print('Database connection successful')
"

# Check PostgreSQL service
sudo systemctl status postgresql

# Check Redis service
sudo systemctl status redis
```

### Performance Issues

#### High Memory Usage

```bash
# Check memory limits
sudo systemctl show scu-explorer-prod -p MemoryLimit

# Adjust memory limit in service file
sudo nano /etc/systemd/system/scu-explorer-prod.service
# Modify: MemoryLimit=2G

# Reload and restart
sudo systemctl daemon-reload
sudo systemctl restart scu-explorer-prod
```

#### Slow Response Times

```bash
# Check API performance
curl -w "@-" -o /dev/null -s "http://localhost:8005/health" <<'EOF'
     time_namelookup:  %{time_namelookup}\n
        time_connect:  %{time_connect}\n
     time_appconnect:  %{time_appconnect}\n
    time_pretransfer:  %{time_pretransfer}\n
       time_redirect:  %{time_redirect}\n
  time_starttransfer:  %{time_starttransfer}\n
                     ----------\n
          time_total:  %{time_total}\n
EOF

# Check Redis connectivity
redis-cli -p 6379 ping

# Monitor system resources
htop
iotop -o
```

## Backup and Recovery

### Database Backup

```bash
# PostgreSQL backup
sudo -u postgres pg_dump scu_explorer_prod > /var/backups/scu-explorer/db_backup_$(date +%Y%m%d_%H%M%S).sql

# SQLite backup
sudo -u scu-explorer cp /var/lib/scu-explorer/db/scu_explorer.db /var/backups/scu-explorer/db_backup_$(date +%Y%m%d_%H%M%S).db
```

### Configuration Backup

```bash
# Backup configuration
sudo tar -czf /var/backups/scu-explorer/config_backup_$(date +%Y%m%d_%H%M%S).tar.gz /etc/scu-explorer/
```

### Automated Backup Script

```bash
#!/bin/bash
# /opt/scu-explorer/scripts/backup.sh

BACKUP_DIR="/var/backups/scu-explorer"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
sudo mkdir -p "$BACKUP_DIR"

# Database backup
sudo -u postgres pg_dump scu_explorer_prod > "$BACKUP_DIR/db_backup_$DATE.sql"

# Configuration backup
sudo tar -czf "$BACKUP_DIR/config_backup_$DATE.tar.gz" /etc/scu-explorer/

# Remove backups older than 7 days
find "$BACKUP_DIR" -name "*.sql" -o -name "*.tar.gz" -mtime +7 -delete

# Add to crontab
# 0 2 * * * /opt/scu-explorer/scripts/backup.sh
```

## Maintenance

### Regular Maintenance Tasks

```bash
# Update dependencies (test in staging first)
sudo -u scu-explorer /opt/scu-explorer/venv/bin/pip install --upgrade -r /opt/scu-explorer/requirements.txt

# Clear old logs
sudo journalctl --vacuum-time=30d
sudo find /var/log/scu-explorer -name "*.log" -mtime +30 -delete

# Update system packages
sudo apt update && sudo apt upgrade -y
sudo systemctl restart scu-explorer-prod

# Check for security vulnerabilities
sudo -u scu-explorer /opt/scu-explorer/venv/bin/python -m pip audit
npm audit --audit-level moderate
```

### Rolling Updates

```bash
# 1. Backup current version
sudo tar -czf /var/backups/scu-explorer/rollback_$(date +%Y%m%d_%H%M%S).tar.gz /opt/scu-explorer/

# 2. Stop service
sudo systemctl stop scu-explorer-prod

# 3. Update code
sudo -u scu-explorer git pull origin main
sudo -u scu-explorer npm ci
sudo -u scu-explorer npm run build

# 4. Update dependencies
sudo -u scu-explorer /opt/scu-explorer/venv/bin/pip install --upgrade -r requirements.txt

# 5. Run health check
sudo -u scu-explorer /opt/scu-explorer/scripts/systemd-health-check.sh pre-start

# 6. Start service
sudo systemctl start scu-explorer-prod

# 7. Verify deployment
curl -sf http://localhost:8005/health
sudo systemctl status scu-explorer-prod
```

## Support and Documentation

### Additional Resources

- **API Documentation**: http://localhost:8005/docs (when service is running)
- **Health Endpoint**: http://localhost:8005/health
- **Metrics**: http://localhost:8005/metrics
- **Project Repository**: https://github.com/scu-research/scu-explorer

### Getting Help

1. **Check Logs**: Always start with service logs using `journalctl`
2. **Run Health Checks**: Use the built-in health check script
3. **Verify Configuration**: Ensure environment variables are correctly set
4. **Test Dependencies**: Verify database and Redis connectivity
5. **Check Resources**: Monitor system memory, CPU, and disk usage

### Best Practices

- **Monitor Regularly**: Set up automated monitoring and alerting
- **Keep Updated**: Regularly update dependencies and system packages
- **Backup Frequently**: Implement automated backup procedures
- **Test Changes**: Always test configuration changes in a staging environment
- **Document Changes**: Keep track of configuration modifications
- **Security First**: Regularly review security settings and update credentials

---

**Installation Complete!** Your SCU Explorer service is now running as a hardened systemd service with automatic restart, comprehensive monitoring, and production-grade security.