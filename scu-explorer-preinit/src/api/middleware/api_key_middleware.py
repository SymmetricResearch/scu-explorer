"""
API key authentication middleware for Price-Quote Index API
"""
import logging
from typing import Optional
from fastapi import HTTPException, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

logger = logging.getLogger(__name__)

# HTTP Bearer token security scheme
security = HTTPBearer()


class APIKeyMiddleware:
    """API key authentication middleware"""
    
    def __init__(self, api_keys: Optional[list] = None):
        """
        Initialize API key middleware
        
        Args:
            api_keys: List of valid API keys
        """
        # In production, these would come from environment variables or secure storage
        self.valid_api_keys = api_keys or [
            "scu-dev-key-123",
            "scu-prod-key-456", 
            "scu-test-key-789"
        ]
        
    async def verify_api_key(self, credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
        """
        Verify API key from Authorization header
        
        Args:
            credentials: HTTP authorization credentials
            
        Returns:
            Validated API key
            
        Raises:
            HTTPException: If API key is invalid
        """
        try:
            if not credentials:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Missing API key in Authorization header",
                    headers={"WWW-Authenticate": "Bearer"}
                )
            
            api_key = credentials.credentials
            
            if not api_key:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Empty API key provided",
                    headers={"WWW-Authenticate": "Bearer"}
                )
            
            if api_key not in self.valid_api_keys:
                logger.warning(f"Invalid API key attempted: {api_key[:10]}...")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid API key",
                    headers={"WWW-Authenticate": "Bearer"}
                )
            
            logger.debug(f"Valid API key authenticated: {api_key[:10]}...")
            return api_key
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"API key verification error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Authentication service error"
            )


# Global middleware instance
api_key_middleware = APIKeyMiddleware()


async def require_api_key(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    """
    Dependency function to require API key authentication
    
    Args:
        credentials: HTTP authorization credentials
        
    Returns:
        Validated API key
    """
    return await api_key_middleware.verify_api_key(credentials)


async def optional_api_key(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> Optional[str]:
    """
    Dependency function for optional API key authentication
    
    Args:
        credentials: HTTP authorization credentials (optional)
        
    Returns:
        Validated API key or None
    """
    if not credentials:
        return None
    
    try:
        return await api_key_middleware.verify_api_key(credentials)
    except HTTPException:
        # Return None for optional auth instead of raising exception
        return None