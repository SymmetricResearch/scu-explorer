"""
Airflow DAG for 5-minute price ingestion pipeline
"""
import logging
from datetime import datetime, timedelta
from typing import Dict, Any

from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator
from airflow.sensors.s3_key_sensor import S3KeySensor
from airflow.providers.postgres.operators.postgres import PostgresOperator
from airflow.providers.redis.hooks.redis import RedisHook
from airflow.utils.dates import days_ago
from airflow.utils.task_group import TaskGroup

# Configure logging
logger = logging.getLogger(__name__)

# Default DAG arguments
default_args = {
    'owner': 'scu-pricing-team',
    'depends_on_past': False,
    'start_date': days_ago(1),
    'email_on_failure': True,
    'email_on_retry': False,
    'retries': 2,
    'retry_delay': timedelta(minutes=1),
    'catchup': False
}

# DAG definition
dag = DAG(
    'price_ingestion_pipeline',
    default_args=default_args,
    description='5-minute price ingestion pipeline for SCU Price-Quote Index',
    schedule_interval=timedelta(minutes=5),
    max_active_runs=1,
    tags=['pricing', 'scu', 'ingestion']
)


def fetch_aws_pricing(**context) -> Dict[str, Any]:
    """Fetch current pricing from AWS"""
    import sys
    import os
    sys.path.append('/opt/airflow/dags')
    
    from src.api.providers.aws_adapter import AWSAdapter
    
    try:
        # Initialize AWS adapter
        aws_config = {
            'aws_access_key_id': os.getenv('AWS_ACCESS_KEY_ID'),
            'aws_secret_access_key': os.getenv('AWS_SECRET_ACCESS_KEY'),
            'aws_default_region': 'us-east-1'
        }
        
        adapter = AWSAdapter(aws_config)
        
        # Fetch current pricing
        price_points = await adapter.get_current_pricing()
        
        logger.info(f"Fetched {len(price_points)} price points from AWS")
        
        # Convert to serializable format
        pricing_data = [point.to_dict() for point in price_points]
        
        # Store in XCom for downstream tasks
        return {
            'provider': 'aws',
            'timestamp': datetime.utcnow().isoformat(),
            'price_count': len(pricing_data),
            'pricing_data': pricing_data
        }
        
    except Exception as e:
        logger.error(f"Error fetching AWS pricing: {e}")
        raise


def fetch_azure_pricing(**context) -> Dict[str, Any]:
    """Fetch current pricing from Azure"""
    import sys
    import os
    sys.path.append('/opt/airflow/dags')
    
    from src.api.providers.azure_adapter import AzureAdapter
    
    try:
        # Initialize Azure adapter
        azure_config = {
            'azure_subscription_id': os.getenv('AZURE_SUBSCRIPTION_ID'),
            'azure_client_id': os.getenv('AZURE_CLIENT_ID'),
            'azure_client_secret': os.getenv('AZURE_CLIENT_SECRET'),
            'azure_tenant_id': os.getenv('AZURE_TENANT_ID')
        }
        
        adapter = AzureAdapter(azure_config)
        
        # Fetch current pricing
        price_points = await adapter.get_current_pricing()
        
        logger.info(f"Fetched {len(price_points)} price points from Azure")
        
        # Convert to serializable format
        pricing_data = [point.to_dict() for point in price_points]
        
        return {
            'provider': 'azure',
            'timestamp': datetime.utcnow().isoformat(),
            'price_count': len(pricing_data),
            'pricing_data': pricing_data
        }
        
    except Exception as e:
        logger.error(f"Error fetching Azure pricing: {e}")
        raise


def fetch_gcp_pricing(**context) -> Dict[str, Any]:
    """Fetch current pricing from GCP"""
    import sys
    import os
    sys.path.append('/opt/airflow/dags')
    
    from src.api.providers.gcp_adapter import GCPAdapter
    
    try:
        # Initialize GCP adapter
        gcp_config = {
            'gcp_project_id': os.getenv('GCP_PROJECT_ID'),
            'gcp_credentials_path': os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
        }
        
        adapter = GCPAdapter(gcp_config)
        
        # Fetch current pricing
        price_points = await adapter.get_current_pricing()
        
        logger.info(f"Fetched {len(price_points)} price points from GCP")
        
        # Convert to serializable format
        pricing_data = [point.to_dict() for point in price_points]
        
        return {
            'provider': 'gcp',
            'timestamp': datetime.utcnow().isoformat(),
            'price_count': len(pricing_data),
            'pricing_data': pricing_data
        }
        
    except Exception as e:
        logger.error(f"Error fetching GCP pricing: {e}")
        raise


def fetch_fx_rates(**context) -> Dict[str, float]:
    """Fetch current foreign exchange rates"""
    import requests
    
    try:
        # Use a free FX API (in production, use a reliable service)
        response = requests.get(
            'https://api.exchangerate-api.com/v4/latest/USD',
            timeout=10
        )
        response.raise_for_status()
        
        fx_data = response.json()
        
        # Extract rates we care about
        fx_rates = {
            'EUR': 1 / fx_data['rates']['EUR'],
            'GBP': 1 / fx_data['rates']['GBP'],
            'JPY': 1 / fx_data['rates']['JPY'],
            'CAD': 1 / fx_data['rates']['CAD'],
            'AUD': 1 / fx_data['rates']['AUD']
        }
        
        logger.info(f"Fetched FX rates: {fx_rates}")
        return fx_rates
        
    except Exception as e:
        logger.warning(f"Error fetching FX rates, using defaults: {e}")
        # Return default rates if API fails
        return {
            'EUR': 1.08,
            'GBP': 1.26,
            'JPY': 0.0067,
            'CAD': 0.74,
            'AUD': 0.66
        }


def normalize_pricing_data(**context) -> Dict[str, Any]:
    """Normalize pricing data to SCU values across domains"""
    import sys
    sys.path.append('/opt/airflow/dags')
    
    from src.api.services.normalization_service import NormalizationService
    
    try:
        # Get pricing data from upstream tasks
        aws_data = context['task_instance'].xcom_pull(task_ids='fetch_providers.fetch_aws_pricing')
        azure_data = context['task_instance'].xcom_pull(task_ids='fetch_providers.fetch_azure_pricing')
        gcp_data = context['task_instance'].xcom_pull(task_ids='fetch_providers.fetch_gcp_pricing')
        fx_rates = context['task_instance'].xcom_pull(task_ids='fetch_fx_rates')
        
        # Initialize normalization service
        normalization_service = NormalizationService()
        
        # Combine all provider data
        all_pricing_data = {}
        if aws_data and aws_data['pricing_data']:
            all_pricing_data['aws'] = aws_data['pricing_data']
        if azure_data and azure_data['pricing_data']:
            all_pricing_data['azure'] = azure_data['pricing_data']
        if gcp_data and gcp_data['pricing_data']:
            all_pricing_data['gcp'] = gcp_data['pricing_data']
        
        # Normalize for each domain
        normalized_results = {}
        domains = ['ml-training', 'hpc', 'web-service', 'general']
        
        for domain in domains:
            domain_results = await normalization_service.normalize_to_scu(
                pricing_data=all_pricing_data,
                domain=domain
            )
            normalized_results[domain] = domain_results
        
        result = {
            'timestamp': datetime.utcnow().isoformat(),
            'domains': normalized_results,
            'fx_rates': fx_rates,
            'total_price_points': sum(
                len(data.get('pricing_data', []))
                for data in [aws_data, azure_data, gcp_data]
                if data
            )
        }
        
        logger.info(f"Normalized pricing for {len(domains)} domains with {result['total_price_points']} price points")
        return result
        
    except Exception as e:
        logger.error(f"Error normalizing pricing data: {e}")
        raise


def update_redis_cache(**context) -> None:
    """Update Redis cache with normalized pricing data"""
    try:
        # Get normalized data from upstream task
        normalized_data = context['task_instance'].xcom_pull(task_ids='normalize_pricing')
        
        if not normalized_data:
            logger.warning("No normalized data to cache")
            return
        
        # Connect to Redis
        redis_hook = RedisHook(redis_conn_id='redis_default')
        redis_conn = redis_hook.get_conn()
        
        # Update cache for each domain
        timestamp = normalized_data['timestamp']
        
        for domain, domain_data in normalized_data['domains'].items():
            # Create cache entries for different query patterns
            cache_keys = [
                f"scu_price_index:price_index:{domain}:global:",
                f"scu_price_index:latest_pricing:{domain}"
            ]
            
            cache_data = {
                'domain': domain,
                'timestamp': timestamp,
                'spotIndexUsdPerScuH': 0.0,  # Will be calculated
                'ondemandIndexUsdPerScuH': 0.0,  # Will be calculated
                'providers': domain_data,
                'coeff_sha': '',  # Will be filled by normalization service
                'dataset_sha': '',  # Will be filled by price service
                'cache_ttl_seconds': 900,
                'data_freshness_minutes': 0
            }
            
            # Calculate aggregated indices
            spot_prices = []
            ondemand_prices = []
            
            for provider, prices in domain_data.items():
                if prices.get('spot', 0) > 0:
                    spot_prices.append(prices['spot'])
                if prices.get('ondemand', 0) > 0:
                    ondemand_prices.append(prices['ondemand'])
            
            if spot_prices:
                cache_data['spotIndexUsdPerScuH'] = sum(spot_prices) / len(spot_prices)
            if ondemand_prices:
                cache_data['ondemandIndexUsdPerScuH'] = sum(ondemand_prices) / len(ondemand_prices)
            
            # Store in Redis with 15-minute TTL
            for cache_key in cache_keys:
                redis_conn.setex(
                    cache_key,
                    900,  # 15 minutes
                    str(cache_data)
                )
        
        # Update global metrics
        metrics_data = {
            'last_update': timestamp,
            'total_domains': len(normalized_data['domains']),
            'total_providers': 3,  # AWS, Azure, GCP
            'total_price_points': normalized_data['total_price_points']
        }
        
        redis_conn.setex(
            'scu_price_index:pipeline_metrics',
            3600,  # 1 hour TTL
            str(metrics_data)
        )
        
        logger.info(f"Updated Redis cache for {len(normalized_data['domains'])} domains")
        
    except Exception as e:
        logger.error(f"Error updating Redis cache: {e}")
        raise


def validate_data_quality(**context) -> None:
    """Validate data quality and completeness"""
    try:
        normalized_data = context['task_instance'].xcom_pull(task_ids='normalize_pricing')
        
        if not normalized_data:
            raise ValueError("No normalized data to validate")
        
        # Validation checks
        validation_results = {
            'timestamp': datetime.utcnow().isoformat(),
            'checks': {}
        }
        
        # Check 1: All domains present
        expected_domains = ['ml-training', 'hpc', 'web-service', 'general']
        actual_domains = list(normalized_data.get('domains', {}).keys())
        validation_results['checks']['domains_complete'] = set(expected_domains) <= set(actual_domains)
        
        # Check 2: All providers have data
        expected_providers = ['aws', 'azure', 'gcp']
        providers_with_data = set()
        
        for domain_data in normalized_data.get('domains', {}).values():
            providers_with_data.update(domain_data.keys())
        
        validation_results['checks']['providers_complete'] = set(expected_providers) <= providers_with_data
        
        # Check 3: Price ranges are reasonable
        price_ranges_valid = True
        for domain, domain_data in normalized_data.get('domains', {}).items():
            for provider, prices in domain_data.items():
                spot_price = prices.get('spot', 0)
                ondemand_price = prices.get('ondemand', 0)
                
                # Reasonable price range: $0.001 to $10 per SCU-hour
                if not (0.001 <= spot_price <= 10.0) or not (0.001 <= ondemand_price <= 10.0):
                    price_ranges_valid = False
                    logger.warning(f"Price out of range: {domain}.{provider} spot={spot_price}, ondemand={ondemand_price}")
        
        validation_results['checks']['price_ranges_valid'] = price_ranges_valid
        
        # Check 4: Data freshness
        data_timestamp = datetime.fromisoformat(normalized_data['timestamp'])
        age_minutes = (datetime.utcnow() - data_timestamp).total_seconds() / 60
        validation_results['checks']['data_fresh'] = age_minutes < 10  # Within 10 minutes
        
        # Overall validation
        all_checks_passed = all(validation_results['checks'].values())
        validation_results['overall_status'] = 'PASS' if all_checks_passed else 'FAIL'
        
        logger.info(f"Data validation: {validation_results['overall_status']}")
        logger.info(f"Validation details: {validation_results['checks']}")
        
        if not all_checks_passed:
            raise ValueError(f"Data validation failed: {validation_results}")
        
        return validation_results
        
    except Exception as e:
        logger.error(f"Data validation error: {e}")
        raise


def send_alert_on_failure(**context) -> None:
    """Send alert when pipeline fails"""
    try:
        # In production, this would integrate with alerting systems
        # like PagerDuty, Slack, email, etc.
        
        task_instance = context['task_instance']
        dag_run = context['dag_run']
        
        alert_message = {
            'alert_type': 'PIPELINE_FAILURE',
            'timestamp': datetime.utcnow().isoformat(),
            'dag_id': dag_run.dag_id,
            'run_id': dag_run.run_id,
            'task_id': task_instance.task_id,
            'execution_date': dag_run.execution_date.isoformat(),
            'message': f"Price ingestion pipeline failed at task: {task_instance.task_id}"
        }
        
        logger.error(f"ALERT: {alert_message}")
        
        # Here you would send to your alerting system
        # Example: send_to_slack(alert_message)
        # Example: send_to_pagerduty(alert_message)
        
    except Exception as e:
        logger.error(f"Error sending failure alert: {e}")


# Task group for fetching data from providers
with TaskGroup(group_id='fetch_providers', dag=dag) as fetch_providers_group:
    
    fetch_aws_task = PythonOperator(
        task_id='fetch_aws_pricing',
        python_callable=fetch_aws_pricing,
        retries=3,
        retry_delay=timedelta(seconds=30)
    )
    
    fetch_azure_task = PythonOperator(
        task_id='fetch_azure_pricing',
        python_callable=fetch_azure_pricing,
        retries=3,
        retry_delay=timedelta(seconds=30)
    )
    
    fetch_gcp_task = PythonOperator(
        task_id='fetch_gcp_pricing',
        python_callable=fetch_gcp_pricing,
        retries=3,
        retry_delay=timedelta(seconds=30)
    )

# FX rates task (runs in parallel with providers)
fetch_fx_task = PythonOperator(
    task_id='fetch_fx_rates',
    python_callable=fetch_fx_rates,
    dag=dag
)

# Normalization task (depends on all provider tasks)
normalize_task = PythonOperator(
    task_id='normalize_pricing',
    python_callable=normalize_pricing_data,
    dag=dag
)

# Cache update task
cache_update_task = PythonOperator(
    task_id='update_redis_cache',
    python_callable=update_redis_cache,
    dag=dag
)

# Data validation task
validation_task = PythonOperator(
    task_id='validate_data_quality',
    python_callable=validate_data_quality,
    dag=dag
)

# Failure alert task
failure_alert_task = PythonOperator(
    task_id='send_failure_alert',
    python_callable=send_alert_on_failure,
    dag=dag,
    trigger_rule='one_failed'
)

# Health check task
health_check_task = BashOperator(
    task_id='health_check_api',
    bash_command='curl -f http://localhost:8000/v1/health || exit 1',
    dag=dag
)

# Task dependencies
[fetch_providers_group, fetch_fx_task] >> normalize_task
normalize_task >> validation_task >> cache_update_task >> health_check_task
[fetch_providers_group, normalize_task, validation_task, cache_update_task] >> failure_alert_task