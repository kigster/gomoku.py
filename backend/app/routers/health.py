"""
Health check endpoints.
"""

from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Check if the API is running."""
    return {"status": "healthy", "service": "gomoku-backend"}


@router.get("/version")
async def get_version() -> dict[str, str]:
    """Get API version information."""
    return {"version": "0.1.0", "service": "gomoku-backend"}
