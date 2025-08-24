#!/usr/bin/env python3
"""
OpenAPI Schema Hash Validation Script
Requirements: D1 - Generate /openapi.json hash validation system
"""

import json
import hashlib
import sys
import os
from pathlib import Path

# Configuration
PROJECT_ROOT = Path(__file__).parent.parent
SNAPSHOT_PATH = PROJECT_ROOT / "tests/contracts/openapi-snapshot.json"
HASH_FILE = PROJECT_ROOT / "tests/contracts/openapi-hash.txt"

def calculate_schema_hash(schema_data):
    """Calculate SHA-256 hash of OpenAPI schema."""
    # Sort keys for deterministic hashing
    normalized_schema = json.dumps(schema_data, sort_keys=True, separators=(',', ':'))
    return hashlib.sha256(normalized_schema.encode('utf-8')).hexdigest()

def load_schema_snapshot():
    """Load the stored OpenAPI schema snapshot."""
    if not SNAPSHOT_PATH.exists():
        print(f"❌ OpenAPI snapshot not found at {SNAPSHOT_PATH}")
        return None
    
    try:
        with open(SNAPSHOT_PATH, 'r') as f:
            return json.load(f)
    except Exception as e:
        print(f"❌ Failed to load OpenAPI snapshot: {e}")
        return None

def load_expected_hash():
    """Load the expected schema hash."""
    if not HASH_FILE.exists():
        return None
    
    try:
        with open(HASH_FILE, 'r') as f:
            return f.read().strip()
    except Exception as e:
        print(f"❌ Failed to load expected hash: {e}")
        return None

def save_hash(schema_hash):
    """Save the schema hash to file."""
    try:
        HASH_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(HASH_FILE, 'w') as f:
            f.write(schema_hash)
        print(f"✅ Schema hash saved to {HASH_FILE}")
    except Exception as e:
        print(f"❌ Failed to save hash: {e}")

def fetch_current_schema(server_url="http://localhost:8008"):
    """Fetch current OpenAPI schema from running server."""
    import requests
    
    try:
        response = requests.get(f"{server_url}/openapi.json", timeout=5)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f"❌ Failed to fetch current schema from {server_url}: {e}")
        return None

def validate_schema_structure(schema):
    """Validate that schema has required OpenAPI structure."""
    required_fields = ['openapi', 'info', 'paths']
    
    for field in required_fields:
        if field not in schema:
            print(f"❌ Schema missing required field: {field}")
            return False
    
    # Validate specific endpoints exist
    required_endpoints = [
        '/health',
        '/v1/sf_curve_params',  
        '/v1/wem_coefficients',
        '/v0.9/scu_breakdown',
        '/v1/price-index',
        '/metrics'
    ]
    
    paths = schema.get('paths', {})
    for endpoint in required_endpoints:
        if endpoint not in paths:
            print(f"❌ Schema missing required endpoint: {endpoint}")
            return False
    
    print("✅ Schema structure validation passed")
    return True

def main():
    """Main validation function."""
    print("OpenAPI Schema Hash Validation")
    print("=" * 40)
    
    if len(sys.argv) > 1:
        command = sys.argv[1]
        
        if command == "update":
            # Update the snapshot from running server
            print("Updating OpenAPI schema snapshot...")
            current_schema = fetch_current_schema()
            
            if current_schema is None:
                print("❌ Failed to fetch current schema")
                return 1
            
            if not validate_schema_structure(current_schema):
                return 1
            
            # Save the new snapshot
            try:
                SNAPSHOT_PATH.parent.mkdir(parents=True, exist_ok=True)
                with open(SNAPSHOT_PATH, 'w') as f:
                    json.dump(current_schema, f, indent=2, sort_keys=True)
                print(f"✅ Snapshot updated at {SNAPSHOT_PATH}")
            except Exception as e:
                print(f"❌ Failed to save snapshot: {e}")
                return 1
            
            # Calculate and save new hash
            new_hash = calculate_schema_hash(current_schema)
            save_hash(new_hash)
            print(f"✅ New schema hash: {new_hash}")
            return 0
            
        elif command == "validate":
            # Validate current schema against snapshot
            print("Validating current schema against snapshot...")
            
            # Load snapshot
            snapshot_schema = load_schema_snapshot()
            if snapshot_schema is None:
                return 1
            
            # Fetch current schema
            current_schema = fetch_current_schema()
            if current_schema is None:
                return 1
            
            # Validate structure
            if not validate_schema_structure(current_schema):
                return 1
            
            # Calculate hashes
            snapshot_hash = calculate_schema_hash(snapshot_schema)
            current_hash = calculate_schema_hash(current_schema)
            
            print(f"Snapshot hash: {snapshot_hash}")
            print(f"Current hash:  {current_hash}")
            
            if snapshot_hash == current_hash:
                print("✅ Schema validation passed - no changes detected")
                return 0
            else:
                print("❌ Schema validation failed - breaking changes detected!")
                print("   - Run 'python3 scripts/validate_openapi_schema.py update' to update snapshot")
                print("   - Or review changes to ensure they are intentional")
                return 1
        
        elif command == "init":
            # Initialize hash file from existing snapshot
            print("Initializing hash file from snapshot...")
            snapshot_schema = load_schema_snapshot()
            if snapshot_schema is None:
                return 1
            
            schema_hash = calculate_schema_hash(snapshot_schema)
            save_hash(schema_hash)
            print(f"✅ Hash initialized: {schema_hash}")
            return 0
    
    else:
        # Default: just show current status
        print("Current status:")
        
        snapshot_schema = load_schema_snapshot()
        if snapshot_schema:
            snapshot_hash = calculate_schema_hash(snapshot_schema)
            print(f"Snapshot hash: {snapshot_hash}")
            
            expected_hash = load_expected_hash()
            if expected_hash:
                print(f"Expected hash: {expected_hash}")
                
                if snapshot_hash == expected_hash:
                    print("✅ Snapshot hash matches expected")
                else:
                    print("❌ Snapshot hash mismatch!")
            else:
                print("⚠️  No expected hash file found")
                print(f"   Run 'python3 {sys.argv[0]} init' to initialize")
        else:
            print("❌ No snapshot found")
            print(f"   Run 'python3 {sys.argv[0]} update' to create snapshot")
    
    print("\nUsage:")
    print(f"  python3 {sys.argv[0]} update   - Update snapshot from running server")
    print(f"  python3 {sys.argv[0]} validate - Validate current vs snapshot")  
    print(f"  python3 {sys.argv[0]} init     - Initialize hash from snapshot")
    print(f"  python3 {sys.argv[0]}          - Show current status")
    
    return 0

if __name__ == "__main__":
    sys.exit(main())