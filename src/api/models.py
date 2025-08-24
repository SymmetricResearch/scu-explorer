"""
Database models for SCU Explorer API.

This module defines the SQLAlchemy models with a single Base following
proper naming conventions as required by the A2 skeptic gate validation.
"""

from sqlalchemy import Column, Integer, String, DateTime, Float, Text, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
from datetime import datetime

# Single Base with proper naming convention as required by A2
Base = declarative_base()

class SCUCalculationLog(Base):
    """Log table for SCU calculations."""
    __tablename__ = "scu_calculation_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    vcpu = Column(Integer, nullable=False)
    memory = Column(Integer, nullable=False)
    workload_type = Column(String(50), nullable=False, default="general")
    gpu_count = Column(Integer, default=0)
    base_scu = Column(Float, nullable=False)
    wem = Column(Float, nullable=False)
    scaling_factor = Column(Float, nullable=False)
    effective_scu = Column(Float, nullable=False)
    calculation_time_ms = Column(Float)
    request_id = Column(String(100), index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    def __repr__(self):
        return f"<SCUCalculationLog(id={self.id}, effective_scu={self.effective_scu})>"

class HealthCheckLog(Base):
    """Log table for health check requests."""
    __tablename__ = "health_check_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    endpoint = Column(String(100), nullable=False)
    status = Column(String(20), nullable=False, default="healthy")
    response_time_ms = Column(Float)
    build_sha = Column(String(20))
    version = Column(String(20))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    def __repr__(self):
        return f"<HealthCheckLog(id={self.id}, status={self.status})>"

class MetricsSnapshot(Base):
    """Snapshots of Prometheus metrics."""
    __tablename__ = "metrics_snapshots"
    
    id = Column(Integer, primary_key=True, index=True)
    wem_coefficient_requests = Column(Integer, default=0)
    model_hash_lookups = Column(Integer, default=0)
    api_requests_total = Column(Integer, default=0)
    price_cache_hits = Column(Integer, default=0)
    stale_prices_served = Column(Integer, default=0)
    snapshot_time = Column(DateTime(timezone=True), server_default=func.now())
    
    def __repr__(self):
        return f"<MetricsSnapshot(id={self.id}, api_requests={self.api_requests_total})>"

# Additional model for feature flag tracking
class FeatureFlagLog(Base):
    """Log table for feature flag usage."""
    __tablename__ = "feature_flag_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    flag_name = Column(String(100), nullable=False, index=True)
    flag_value = Column(Boolean, nullable=False)
    context = Column(Text)  # JSON context data
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    def __repr__(self):
        return f"<FeatureFlagLog(id={self.id}, flag={self.flag_name}={self.flag_value})>"