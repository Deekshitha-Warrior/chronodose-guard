"""ASGI entry point for Vercel, with a same-origin API prefix."""
from fastapi import FastAPI
from backend.main import app as audit_api

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/api", audit_api)
app.mount("/", audit_api)
