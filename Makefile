# Makefile for Gomoku-Py
#
# Top-level Makefile for common development tasks

.PHONY: help install install-dev install-frontend test test-backend lint format clean dev dev-backend dev-frontend build run

# Default target
help:						## Show available commands
	@echo "Available targets:"
	@echo "  help              - Show this help message"
	@echo "  install           - Install Python dependencies"
	@echo "  install-dev       - Install Python dev dependencies"
	@echo "  install-frontend  - Install frontend dependencies"
	@echo "  test              - Run all tests"
	@echo "  test-backend      - Run backend tests only"
	@echo "  lint              - Run linting (ruff, mypy)"
	@echo "  format            - Format code (black, isort)"
	@echo "  clean             - Clean build artifacts"
	@echo "  dev               - Start both backend and frontend in development mode"
	@echo "  dev-backend       - Start backend development server"
	@echo "  dev-frontend      - Start frontend development server"
	@echo "  build             - Build the application"
	@echo "  run               - Run the application"

# Python dependencies
install:					## Install Python dependencies
	uv sync

install-dev:				## Install Python dev dependencies
	uv sync --extra dev

# Frontend dependencies
install-frontend:			## Install frontend dependencies
	cd frontend && npm install

# Testing
test: test-backend			## Run all tests
	@echo "All tests completed"

test-backend:				## Run backend tests only
	cd backend && uv run pytest tests/ -v

# Code quality
lint:						## Run linting (ruff, mypy)
	cd backend && uv run ruff check .
	cd backend && uv run mypy app/

format:						## Format code (black, isort)
	cd backend && uv run black app/ tests/
	cd backend && uv run isort app/ tests/

# Cleanup
clean:						## Clean build artifacts
	find . -type d -name "__pycache__" -delete
	find . -type f -name "*.pyc" -delete
	find . -type d -name ".pytest_cache" -delete
	find . -type d -name "*.egg-info" -delete
	cd frontend && rm -rf node_modules build dist
	cd backend && rm -rf dist

# Development servers
dev:						## Start both backend and frontend in development mode
	@echo "Stopping any existing processes..."
	@-pkill -f "uvicorn.*app.main:app" || true
	@-pkill -f "react-scripts start" || true
	@sleep 2
	@echo "Starting backend and frontend development servers..."
	@echo "Backend will be available at http://localhost:8000"
	@echo "Frontend will be available at http://localhost:3000"
	@echo "Press Ctrl+C to stop both servers"
	@trap 'pkill -f "uvicorn.*app.main:app"; pkill -f "react-scripts start"; exit 0' INT; \
	make dev-backend & \
	sleep 3 && make dev-frontend & \
	wait

dev-backend:				## Start backend development server
	cd backend && uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

dev-frontend:				## Start frontend development server
	cd frontend && npm start

# Production build and run
build:						## Build the application
	@echo "Building frontend..."
	cd frontend && npm run build
	@echo "Build completed"

run:						## Run the application
	python main.py



		
