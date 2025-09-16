"""
Main entry point for the Gomoku game application.
"""

import uvicorn
from backend.app.main import app


def main():
    """Run the Gomoku game server."""
    print("🎯 Starting Gomoku Python Game Server...")
    print("📖 Documentation: See README.md for usage instructions")
    print("🌐 Backend API will be available at: http://localhost:8000")
    print("📝 API Documentation: http://localhost:8000/docs")
    print("🎮 Frontend (if running): http://localhost:3000")
    print("💡 Use 'make dev' to start both backend and frontend")
    print("🛑 Press Ctrl+C to stop the server")
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info",
        access_log=True
    )


if __name__ == "__main__":
    main()
