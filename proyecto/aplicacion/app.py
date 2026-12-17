# -*- coding: utf-8 -*-
"""
Aplicación FarmaTrace (FastAPI independiente).

Para correr en su propia terminal:
    cd proyecto/aplicacion
    ../../.venv/bin/uvicorn app:app --reload --port 8002
"""

import os

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from integracion_api import router as integracion_router

app = FastAPI(
    title="FarmaTrace — Aplicación de Integraciones",
    description="Gestión de conexiones multi-origen (SQL Server, SQLite, HL7 FHIR, API REST, CSV).",
)

app.include_router(integracion_router)

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "frontend")
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
