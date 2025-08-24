#!/usr/bin/env python3
"""
Quick proxy server to handle /v1/sf_curve_params endpoint
This intercepts the 404 request and provides fallback SF curve parameters
"""

import json
import logging
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import requests

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class SFCurveProxyHandler(BaseHTTPRequestHandler):
    """Handles SF curve parameter requests with fallback data"""
    
    def do_POST(self):
        """Handle POST requests"""
        path = urlparse(self.path).path
        
        if path == '/v1/sf_curve_params':
            self.handle_sf_curve_params()
        else:
            # Proxy to the main API server
            self.proxy_to_main_server()
    
    def do_GET(self):
        """Handle GET requests"""
        # Proxy all GET requests to the main server
        self.proxy_to_main_server()
    
    def handle_sf_curve_params(self):
        """Handle SF curve parameters request with fallback data"""
        try:
            # Read request body
            content_length = int(self.headers.get('Content-Length', 0))
            request_body = self.rfile.read(content_length).decode('utf-8')
            
            if request_body:
                request_data = json.loads(request_body)
            else:
                request_data = {}
            
            workload_type = request_data.get('workload_type', 'general')
            topology = request_data.get('topology', 'fat-tree')
            nodes = request_data.get('nodes', 1)
            
            # SF curve parameter database
            sf_params = {
                'ai.training': {'k': 1.8, 'C': 4.5, 'baseline': 0.92},
                'ai.inference': {'k': 1.5, 'C': 3.2, 'baseline': 0.88},
                'hpc.simulation': {'k': 2.1, 'C': 7.2, 'baseline': 0.87},
                'hpc.modeling': {'k': 1.9, 'C': 5.8, 'baseline': 0.89},
                'data.analytics': {'k': 1.6, 'C': 4.1, 'baseline': 0.90},
                'web.serving': {'k': 1.3, 'C': 2.8, 'baseline': 0.95},
                'general': {'k': 1.7, 'C': 4.0, 'baseline': 0.91}
            }
            
            # Get base parameters
            base_params = sf_params.get(workload_type, sf_params['general'])
            
            # Adjust for node count and topology
            k = base_params['k']
            C = base_params['C'] * (1 + 0.015 * (nodes - 1))  # Slight increase for more nodes
            baseline = base_params['baseline'] * (1 - 0.002 * (nodes - 1))  # Slight decrease for more nodes
            
            # Topology adjustments
            topology_factors = {
                'fat-tree': {'k_mult': 1.0, 'C_mult': 1.0, 'baseline_mult': 1.0},
                'mesh': {'k_mult': 1.1, 'C_mult': 1.2, 'baseline_mult': 0.95},
                'torus': {'k_mult': 1.05, 'C_mult': 1.15, 'baseline_mult': 0.97},
                'dragonfly': {'k_mult': 0.95, 'C_mult': 0.9, 'baseline_mult': 1.02},
                'custom': {'k_mult': 1.0, 'C_mult': 1.0, 'baseline_mult': 1.0},
            }
            
            factors = topology_factors.get(topology, topology_factors['fat-tree'])
            k *= factors['k_mult']
            C *= factors['C_mult']
            baseline *= factors['baseline_mult']
            
            # Prepare response
            response_data = {
                'status': 'success',
                'message': f'SF curve parameters retrieved for {workload_type}',
                'k': round(k, 3),
                'C': round(C, 5),
                'baseline': round(baseline, 6),
                'workload_type': workload_type,
                'topology': topology,
                'nodes': nodes,
                'metadata': {
                    'model_version': 'v1.0.0',
                    'source': 'fallback_proxy',
                    'timestamp': '2025-08-04T15:00:00Z'
                }
            }
            
            # Send response
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.end_headers()
            
            response_json = json.dumps(response_data, indent=2)
            self.wfile.write(response_json.encode('utf-8'))
            
            logger.info(f"Served SF curve params for {workload_type}/{topology}: k={k:.3f}, C={C:.5f}, baseline={baseline:.6f}")
            
        except Exception as e:
            logger.error(f"Error handling SF curve params: {e}")
            self.send_error(500, f"Internal server error: {e}")
    
    def proxy_to_main_server(self):
        """Proxy request to the main API server on port 3001"""
        try:
            # Get request data
            content_length = int(self.headers.get('Content-Length', 0))
            request_body = self.rfile.read(content_length) if content_length > 0 else b''
            
            # Forward to main server
            url = f"http://localhost:3001{self.path}"
            headers = {k: v for k, v in self.headers.items() if k.lower() not in ['host', 'content-length']}
            
            if self.command == 'GET':
                response = requests.get(url, headers=headers)
            elif self.command == 'POST':
                headers['Content-Type'] = self.headers.get('Content-Type', 'application/json')
                response = requests.post(url, data=request_body, headers=headers)
            else:
                self.send_error(405, "Method not allowed")
                return
            
            # Send response back
            self.send_response(response.status_code)
            for header, value in response.headers.items():
                if header.lower() not in ['transfer-encoding', 'connection']:
                    self.send_header(header, value)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            self.wfile.write(response.content)
            
        except Exception as e:
            logger.error(f"Error proxying request: {e}")
            self.send_error(502, f"Bad gateway: {e}")
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def log_message(self, format, *args):
        """Override to use our logger"""
        logger.info(f"{self.address_string()} - {format % args}")


def run_proxy_server():
    """Run the SF curve proxy server"""
    port = 3002
    server = HTTPServer(('localhost', port), SFCurveProxyHandler)
    
    logger.info(f"🚀 SF Curve Proxy Server starting on http://localhost:{port}")
    logger.info("📊 Intercepting /v1/sf_curve_params requests with fallback data")
    logger.info("🔄 Proxying all other requests to http://localhost:3001")
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("🛑 Proxy server stopped")
        server.shutdown()


if __name__ == '__main__':
    run_proxy_server()