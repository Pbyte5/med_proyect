# -*- coding: utf-8 -*-
"""
Endpoints FastAPI para probar y administrar múltiples fuentes de integración de FarmaTrace
(SQLite, Microsoft SQL Server, HL7 FHIR, API REST y CSV), cada una con su propio mapeo
de campos y normalización de estados hacia el modelo canónico.
"""

import csv
import json
import os
import re
import sqlite3
import time
import urllib.error
import urllib.request
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/integracion/api", tags=["Integración - FarmaTrace"])

APP_DB_PATH = os.path.join(os.path.dirname(__file__), "farmatrace.db")
PROYECTO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SIMULADOR_DB_PATH = os.path.join(PROYECTO_DIR, "simulador", "simulador", "simulador.db")
SIMULADOR_URL = os.environ.get("SIMULADOR_URL", "http://127.0.0.1:8000")
SIMULADOR_API_KEY = os.environ.get("SIMULADOR_API_KEY", "clave-dev-simulador")


def _get_app_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(APP_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

_SAFE_IDENT_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$")

DEFAULT_MAPEO_COLUMNAS = {
    "codigo_cum": "cod_medicamento_cum",
    "cantidad_solicitada": "cant_sol",
    "cantidad_despachada": "cant_desp",
    "cantidad_aplicada": "cant_apl",
    "lote": "num_lote",
    "fecha_vencimiento": "fec_vence",
    "estado_origen": "estado_aplicacion",
}

DEFAULT_MAPEO_ESTADOS = {
    "Se Realizó": "aplicada",
    "No Se Realizó": "no_aplicada",
    "Rechazó": "rechazada",
}


def _ensure_sqlite_view(ruta_db: Optional[str] = None):
    """Crea o actualiza la vista de prueba vw_farma_trazabilidad en simulador.db."""
    target = ruta_db or SIMULADOR_DB_PATH
    if not os.path.exists(target):
        return
    conn = sqlite3.connect(target)
    tiene_formulas = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='formulas'"
    ).fetchone()
    if not tiene_formulas:
        conn.close()
        return
    conn.execute("DROP VIEW IF EXISTS vw_farma_trazabilidad")
    conn.execute("""
        CREATE VIEW vw_farma_trazabilidad AS
        SELECT
            f.id AS formula_id,
            c.documento AS paciente_documento,
            json_extract(m.value, '$.cum') AS cod_medicamento_cum,
            json_extract(m.value, '$.nombre') AS nombre_medicamento,
            CAST(json_extract(m.value, '$.cantidad') AS REAL) AS cant_sol,
            CASE
                WHEN a.id IS NOT NULL AND a.estado = 'total' THEN CAST(json_extract(m.value, '$.cantidad') AS REAL)
                WHEN a.id IS NOT NULL AND a.estado = 'parcial' THEN ROUND(CAST(json_extract(m.value, '$.cantidad') AS REAL) * 0.5, 0)
                ELSE 0
            END AS cant_desp,
            CASE
                WHEN a.id IS NOT NULL THEN CAST(json_extract(m.value, '$.cantidad') AS REAL)
                ELSE 0
            END AS cant_apl,
            'LOT-' || UPPER(substr(f.id, 1, 6)) AS num_lote,
            f.fecha_vencimiento AS fec_vence,
            CASE f.estado
                WHEN 'dispensada_total' THEN 'Se Realizó'
                WHEN 'dispensada_parcial' THEN 'Se Realizó'
                WHEN 'vencida' THEN 'Rechazó'
                ELSE 'No Se Realizó'
            END AS estado_aplicacion,
            COALESCE(a.fecha, f.fecha) AS fecha_actualizacion
        FROM formulas f
        JOIN diagnosticos d ON d.id = f.diagnostico_id
        JOIN citas c ON c.id = d.cita_id
        JOIN json_each(f.medicamentos_json) m
        LEFT JOIN actas a ON a.formula_id = f.id
    """)
    conn.commit()
    conn.close()


def _ensure_fuentes_table():
    conn = _get_app_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS integracion_fuentes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            centro TEXT NOT NULL,
            entidad_tipo TEXT NOT NULL DEFAULT 'IPS',
            dominio TEXT NOT NULL DEFAULT 'trazabilidad',
            tipo TEXT NOT NULL,
            host TEXT NOT NULL DEFAULT '',
            port INTEGER NOT NULL DEFAULT 1433,
            db_name TEXT NOT NULL DEFAULT '',
            vista TEXT NOT NULL DEFAULT '',
            usuario TEXT NOT NULL DEFAULT '',
            secreto TEXT NOT NULL DEFAULT '',
            freq INTEGER NOT NULL DEFAULT 5,
            campo_inc TEXT NOT NULL DEFAULT 'fecha_actualizacion',
            activa INTEGER NOT NULL DEFAULT 1,
            mapeo_columnas_json TEXT NOT NULL,
            mapeo_estados_json TEXT NOT NULL,
            ultimo_estado TEXT DEFAULT NULL,
            ultima_prueba TEXT DEFAULT NULL
        )
    """)
    count = conn.execute("SELECT COUNT(*) AS n FROM integracion_fuentes").fetchone()["n"]
    if count == 0:
        cols_json = json.dumps(DEFAULT_MAPEO_COLUMNAS, ensure_ascii=False)
        est_json = json.dumps(DEFAULT_MAPEO_ESTADOS, ensure_ascii=False)
        fhir_cols = json.dumps({
            "codigo_cum": "codigo_cum",
            "cantidad_solicitada": "cantidad",
            "cantidad_despachada": "cantidad_despachada",
            "cantidad_aplicada": "cantidad_aplicada",
            "lote": "lote",
            "fecha_vencimiento": "fecha",
            "estado_origen": "status",
        }, ensure_ascii=False)
        fhir_est = json.dumps({
            "completed": "aplicada",
            "active": "pendiente",
            "stopped": "rechazada",
            "finished": "aplicada",
        }, ensure_ascii=False)

        seeds = [
            (
                "IPS Norte — Fórmulas",
                "IPS Ejemplo — Sede Norte",
                "IPS",
                "formulas",
                "sqlite",
                "../simulador/simulador/simulador.db",
                1433,
                "simulador.db",
                "vw_farma_trazabilidad",
                "",
                "",
                5,
                "fecha_actualizacion",
                1,
                cols_json,
                est_json,
            ),
            (
                "EPS — Historia Clínica",
                "EPS Ejemplo — Red Central",
                "EPS",
                "citas",
                "fhir",
                "http://127.0.0.1:8000/simulador/pacientes/123456789/historial",
                443,
                "",
                "",
                "",
                "clave-dev-simulador",
                15,
                "authoredOn",
                1,
                fhir_cols,
                fhir_est,
            ),
            (
                "Bodega / Farmacia — DGW",
                "IPS Ejemplo — Sede Norte",
                "IPS",
                "dispensacion",
                "mssql",
                "localhost",
                1433,
                "DGW_Simulador",
                "api_vistas.vw_integracion_trazabilidad",
                "app_reader",
                "AppReader#Dev2026",
                5,
                "seq",
                1,
                cols_json,
                est_json,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO integracion_fuentes (
                nombre, centro, entidad_tipo, dominio, tipo, host, port, db_name, vista,
                usuario, secreto, freq, campo_inc, activa, mapeo_columnas_json, mapeo_estados_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            seeds,
        )
    conn.commit()
    conn.close()


def _row_to_fuente(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "nombre": row["nombre"],
        "centro": row["centro"],
        "entidad_tipo": row["entidad_tipo"],
        "dominio": row["dominio"],
        "tipo": row["tipo"],
        "host": row["host"],
        "port": row["port"],
        "db": row["db_name"],
        "vista": row["vista"],
        "user": row["usuario"],
        "has_secret": bool(row["secreto"]),
        "freq": row["freq"],
        "campo_inc": row["campo_inc"],
        "activa": bool(row["activa"]),
        "mapeo_columnas": json.loads(row["mapeo_columnas_json"]),
        "mapeo_estados": json.loads(row["mapeo_estados_json"]),
        "ultimo_estado": row["ultimo_estado"],
        "ultima_prueba": row["ultima_prueba"],
    }


def _validar_identificador_sql(nombre: str) -> str:
    limpio = nombre.strip()
    if not _SAFE_IDENT_RE.match(limpio):
        raise HTTPException(
            status_code=400,
            detail=f"Nombre de vista/tabla inválido: '{nombre}'. Usa solo letras, números, '_' y opcionalmente 'esquema.vista'.",
        )
    return limpio


def _aplicar_mapeo(
    filas: List[Dict[str, Any]],
    mapeo_columnas: Dict[str, str],
    mapeo_estados: Dict[str, str],
) -> List[Dict[str, Any]]:
    normalizadas: List[Dict[str, Any]] = []
    for fila in filas:
        item: Dict[str, Any] = {}
        for campo_ft, col_origen in mapeo_columnas.items():
            valor = fila.get(col_origen)
            if campo_ft == "estado_origen" and valor is not None:
                item["estado_origen"] = valor
                item["estado_normalizado"] = mapeo_estados.get(str(valor), "pendiente")
            else:
                item[campo_ft] = valor
        normalizadas.append(item)
    return normalizadas


class FuenteIn(BaseModel):
    nombre: str
    centro: str = "IPS Ejemplo — Sede Norte"
    entidad_tipo: str = "IPS"
    dominio: str = "trazabilidad"
    tipo: str
    host: str = ""
    port: int = 1433
    db: str = ""
    vista: str = ""
    user: str = ""
    secret: str = ""
    freq: int = 5
    campo_inc: str = "fecha_actualizacion"
    activa: bool = True
    mapeo_columnas: Optional[Dict[str, str]] = None
    mapeo_estados: Optional[Dict[str, str]] = None


class MapeoIn(BaseModel):
    mapeo_columnas: Dict[str, str]
    mapeo_estados: Dict[str, str]


class ProbarConexionIn(BaseModel):
    fuente_id: Optional[int] = None
    tipo: str
    host: str = ""
    port: int = 1433
    db: str = ""
    vista: str = "vw_farma_trazabilidad"
    user: str = ""
    secret: str = ""
    mapeo_columnas: Optional[Dict[str, str]] = None
    mapeo_estados: Optional[Dict[str, str]] = None


@router.get("/config")
def obtener_config_legacy():
    """Compatibilidad: devuelve la primera fuente registrada."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    row = conn.execute("SELECT * FROM integracion_fuentes ORDER BY id LIMIT 1").fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="No hay fuentes configuradas.")
    return _row_to_fuente(row)


@router.get("/fuentes")
def listar_fuentes():
    """Lista todas las fuentes configuradas (SQL, FHIR, API, CSV) sin exponer secretos."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    rows = conn.execute("SELECT * FROM integracion_fuentes ORDER BY id").fetchall()
    conn.close()
    return {"fuentes": [_row_to_fuente(r) for r in rows]}


@router.post("/fuentes")
def crear_fuente(body: FuenteIn):
    """Crea una nueva fuente de integración independiente."""
    _ensure_fuentes_table()
    cols = json.dumps(body.mapeo_columnas or DEFAULT_MAPEO_COLUMNAS, ensure_ascii=False)
    est = json.dumps(body.mapeo_estados or DEFAULT_MAPEO_ESTADOS, ensure_ascii=False)
    conn = _get_app_conn()
    cur = conn.execute(
        """
        INSERT INTO integracion_fuentes (
            nombre, centro, entidad_tipo, dominio, tipo, host, port, db_name, vista,
            usuario, secreto, freq, campo_inc, activa, mapeo_columnas_json, mapeo_estados_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            body.nombre.strip(),
            body.centro.strip(),
            body.entidad_tipo.strip(),
            body.dominio.strip(),
            body.tipo.strip(),
            body.host.strip(),
            body.port,
            body.db.strip(),
            body.vista.strip(),
            body.user.strip(),
            body.secret,
            body.freq,
            body.campo_inc.strip(),
            1 if body.activa else 0,
            cols,
            est,
        ),
    )
    new_id = cur.lastrowid
    conn.commit()
    row = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (new_id,)).fetchone()
    conn.close()
    return {"ok": True, "fuente": _row_to_fuente(row)}


@router.put("/fuentes/{fuente_id}")
def actualizar_fuente(fuente_id: int, body: FuenteIn):
    """Actualiza una fuente existente (conserva el secreto previo si viene vacío)."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    prev = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (fuente_id,)).fetchone()
    if prev is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Fuente no encontrada.")
    secreto_final = body.secret if body.secret else prev["secreto"]
    cols = json.dumps(body.mapeo_columnas, ensure_ascii=False) if body.mapeo_columnas is not None else prev["mapeo_columnas_json"]
    est = json.dumps(body.mapeo_estados, ensure_ascii=False) if body.mapeo_estados is not None else prev["mapeo_estados_json"]
    conn.execute(
        """
        UPDATE integracion_fuentes
        SET nombre = ?, centro = ?, entidad_tipo = ?, dominio = ?, tipo = ?, host = ?, port = ?,
            db_name = ?, vista = ?, usuario = ?, secreto = ?, freq = ?, campo_inc = ?, activa = ?,
            mapeo_columnas_json = ?, mapeo_estados_json = ?
        WHERE id = ?
        """,
        (
            body.nombre.strip(),
            body.centro.strip(),
            body.entidad_tipo.strip(),
            body.dominio.strip(),
            body.tipo.strip(),
            body.host.strip(),
            body.port,
            body.db.strip(),
            body.vista.strip(),
            body.user.strip(),
            secreto_final,
            body.freq,
            body.campo_inc.strip(),
            1 if body.activa else 0,
            cols,
            est,
            fuente_id,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (fuente_id,)).fetchone()
    conn.close()
    return {"ok": True, "fuente": _row_to_fuente(row)}


@router.put("/fuentes/{fuente_id}/mapeo")
def actualizar_mapeo_fuente(fuente_id: int, body: MapeoIn):
    """Guarda únicamente el mapeo de columnas y estados de una fuente puntual."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    cur = conn.execute(
        """
        UPDATE integracion_fuentes
        SET mapeo_columnas_json = ?, mapeo_estados_json = ?
        WHERE id = ?
        """,
        (
            json.dumps(body.mapeo_columnas, ensure_ascii=False),
            json.dumps(body.mapeo_estados, ensure_ascii=False),
            fuente_id,
        ),
    )
    if cur.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Fuente no encontrada.")
    conn.commit()
    conn.close()
    return {"ok": True}


@router.delete("/fuentes/{fuente_id}")
def eliminar_fuente(fuente_id: int):
    """Elimina una fuente de integración."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    cur = conn.execute("DELETE FROM integracion_fuentes WHERE id = ?", (fuente_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Fuente no encontrada.")
    return {"ok": True}


@router.post("/poblar-prueba")
def poblar_datos_prueba(documento: str = "123456789", cantidad: int = 4):
    """Pide al Simulador (puerto 8000) generar datos de prueba y crea la vista vw_farma_trazabilidad en simulador.db."""
    generados = 0
    for _ in range(max(1, min(cantidad, 10))):
        req = urllib.request.Request(
            f"{SIMULADOR_URL}/simulador/pacientes/{documento}/avanzar",
            headers={"X-API-Key": SIMULADOR_API_KEY},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                resp.read()
                generados += 1
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail=f"No se pudo contactar al Simulador en {SIMULADOR_URL} ({exc}). Inicia primero el Simulador en su terminal.",
            )

    _ensure_sqlite_view()
    if not os.path.exists(SIMULADOR_DB_PATH):
        raise HTTPException(status_code=404, detail=f"No se encontró la BD del simulador en {SIMULADOR_DB_PATH}")
    conn = sqlite3.connect(SIMULADOR_DB_PATH)
    total = conn.execute("SELECT COUNT(*) AS n FROM vw_farma_trazabilidad").fetchone()[0]
    conn.close()
    return {
        "ok": True,
        "documento": documento,
        "citas_generadas": generados,
        "formulas_reclamadas": 0,
        "total_filas_vista": total,
    }


def _registrar_resultado_fuente(fuente_id: int, estado_texto: str):
    conn = _get_app_conn()
    conn.execute(
        "UPDATE integracion_fuentes SET ultimo_estado = ?, ultima_prueba = ? WHERE id = ?",
        (estado_texto, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), fuente_id),
    )
    conn.commit()
    conn.close()


def _ejecutar_prueba(body: ProbarConexionIn) -> Dict[str, Any]:
    mapeo_cols = body.mapeo_columnas or DEFAULT_MAPEO_COLUMNAS
    mapeo_est = body.mapeo_estados or DEFAULT_MAPEO_ESTADOS
    inicio = time.perf_counter()

    # Si viene fuente_id y no se envió secreto, recuperarlo del servidor.
    if body.fuente_id and not body.secret:
        conn = _get_app_conn()
        row = conn.execute("SELECT secreto FROM integracion_fuentes WHERE id = ?", (body.fuente_id,)).fetchone()
        conn.close()
        if row:
            body.secret = row["secreto"]

    if body.tipo == "sqlite":
        return _probar_sqlite(body, mapeo_cols, mapeo_est, inicio)
    if body.tipo == "mssql":
        return _probar_mssql(body, mapeo_cols, mapeo_est, inicio)
    if body.tipo == "fhir":
        return _probar_fhir(body, mapeo_cols, mapeo_est, inicio)
    if body.tipo == "api":
        return _probar_api(body, mapeo_cols, mapeo_est, inicio)
    if body.tipo == "csv":
        return _probar_csv(body, mapeo_cols, mapeo_est, inicio)
    raise HTTPException(status_code=400, detail=f"Tipo de origen no soportado: {body.tipo}")


@router.post("/probar-conexion")
def probar_conexion(body: ProbarConexionIn):
    """Prueba una conexión real contra SQLite, SQL Server, HL7 FHIR, API REST o CSV."""
    _ensure_fuentes_table()
    res = _ejecutar_prueba(body)
    if body.fuente_id:
        resumen = (
            f"OK ({res['latencia_ms']} ms · {res['columnas_verificadas']}/{res['columnas_esperadas']} cols)"
            if res.get("ok")
            else res.get("detail", "Error")
        )
        _registrar_resultado_fuente(body.fuente_id, resumen[:120])
    return res


@router.post("/fuentes/{fuente_id}/probar")
def probar_fuente_guardada(fuente_id: int):
    """Prueba una fuente ya guardada usando su configuración y mapeo propios."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    row = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (fuente_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="Fuente no encontrada.")
    f = _row_to_fuente(row)
    body = ProbarConexionIn(
        fuente_id=f["id"],
        tipo=f["tipo"],
        host=f["host"],
        port=f["port"],
        db=f["db"],
        vista=f["vista"],
        user=f["user"],
        secret=row["secreto"],
        mapeo_columnas=f["mapeo_columnas"],
        mapeo_estados=f["mapeo_estados"],
    )
    res = _ejecutar_prueba(body)
    resumen = (
        f"OK ({res['latencia_ms']} ms · {res['columnas_verificadas']}/{res['columnas_esperadas']} cols)"
        if res.get("ok")
        else res.get("detail", "Error")
    )
    _registrar_resultado_fuente(fuente_id, resumen[:120])
    res["fuente_id"] = fuente_id
    res["nombre"] = f["nombre"]
    return res


@router.post("/probar-todas")
def probar_todas_las_fuentes():
    """Prueba en lote todas las fuentes activas sin que el fallo de una detenga las demás."""
    _ensure_fuentes_table()
    conn = _get_app_conn()
    rows = conn.execute("SELECT * FROM integracion_fuentes WHERE activa = 1 ORDER BY id").fetchall()
    conn.close()

    resultados = []
    for row in rows:
        f = _row_to_fuente(row)
        body = ProbarConexionIn(
            fuente_id=f["id"],
            tipo=f["tipo"],
            host=f["host"],
            port=f["port"],
            db=f["db"],
            vista=f["vista"],
            user=f["user"],
            secret=row["secreto"],
            mapeo_columnas=f["mapeo_columnas"],
            mapeo_estados=f["mapeo_estados"],
        )
        try:
            res = _ejecutar_prueba(body)
            ok = bool(res.get("ok"))
            resumen = (
                f"OK ({res['latencia_ms']} ms · {res['columnas_verificadas']}/{res['columnas_esperadas']} cols)"
                if ok
                else res.get("detail", "Fallo")
            )
            _registrar_resultado_fuente(f["id"], resumen[:120])
            resultados.append({
                "id": f["id"],
                "nombre": f["nombre"],
                "tipo": f["tipo"],
                "dominio": f["dominio"],
                "ok": ok,
                "latencia_ms": res.get("latencia_ms"),
                "total_filas": res.get("total_filas"),
                "columnas_verificadas": res.get("columnas_verificadas"),
                "columnas_esperadas": res.get("columnas_esperadas"),
                "detalle": resumen,
            })
        except HTTPException as exc:
            _registrar_resultado_fuente(f["id"], f"Error: {exc.detail}"[:120])
            resultados.append({
                "id": f["id"],
                "nombre": f["nombre"],
                "tipo": f["tipo"],
                "dominio": f["dominio"],
                "ok": False,
                "latencia_ms": None,
                "total_filas": None,
                "columnas_verificadas": 0,
                "columnas_esperadas": len(f["mapeo_columnas"]),
                "detalle": exc.detail,
            })
    return {"total": len(resultados), "resultados": resultados}


def _resultado_verificacion(
    tipo: str,
    destino: str,
    columnas_origen: List[str],
    muestra_origen: List[Dict[str, Any]],
    total_filas: Optional[int],
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    inicio: float,
    extras: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    latencia_ms = round((time.perf_counter() - inicio) * 1000, 1)
    set_cols = set(columnas_origen)
    encontradas = [col for col in mapeo_cols.values() if col in set_cols]
    faltantes = [col for col in mapeo_cols.values() if col not in set_cols]
    res = {
        "ok": True,
        "tipo": tipo,
        "destino": destino,
        "latencia_ms": latencia_ms,
        "total_filas": total_filas,
        "columnas_origen": columnas_origen,
        "columnas_verificadas": len(encontradas),
        "columnas_esperadas": len(mapeo_cols),
        "columnas_faltantes": faltantes,
        "muestra_origen": muestra_origen,
        "muestra_normalizada": _aplicar_mapeo(muestra_origen, mapeo_cols, mapeo_est),
    }
    if extras:
        res.update(extras)
    return res


def _probar_sqlite(
    body: ProbarConexionIn,
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    inicio: float,
) -> Dict[str, Any]:
    vista = _validar_identificador_sql(body.vista or "vw_farma_trazabilidad")

    ruta_req = (body.host or "").strip()
    if not ruta_req or ruta_req in ("simulador.db", "simulador/simulador.db", "../simulador/simulador/simulador.db"):
        ruta_db = SIMULADOR_DB_PATH
        if not os.path.exists(ruta_db):
            raise HTTPException(status_code=404, detail="Aún no existe simulador.db. Inicia el Simulador o usa 'Poblar BD'.")
    else:
        ruta_abs = os.path.abspath(ruta_req)
        if not ruta_abs.startswith(PROYECTO_DIR):
            raise HTTPException(status_code=400, detail="Por seguridad, la ruta SQLite debe estar dentro de proyecto/.")
        if not os.path.exists(ruta_abs):
            raise HTTPException(status_code=404, detail=f"No existe el archivo SQLite: {ruta_req}")
        ruta_db = ruta_abs
    _ensure_sqlite_view(ruta_db)

    conn = sqlite3.connect(ruta_db)
    conn.row_factory = sqlite3.Row
    try:
        objetos = [
            r["name"]
            for r in conn.execute(
                "SELECT name FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY name"
            ).fetchall()
        ]
        cur = conn.execute(f"SELECT * FROM {vista} LIMIT 5")
        filas = [dict(r) for r in cur.fetchall()]
        cols = [d[0] for d in cur.description] if cur.description else []
        total = conn.execute(f"SELECT COUNT(*) AS n FROM {vista}").fetchone()["n"]
    except sqlite3.Error as exc:
        raise HTTPException(status_code=400, detail=f"Error consultando SQLite ({vista}): {exc}")
    finally:
        conn.close()

    return _resultado_verificacion(
        tipo="sqlite",
        destino=f"{os.path.basename(ruta_db)} → {vista}",
        columnas_origen=cols,
        muestra_origen=filas,
        total_filas=total,
        mapeo_cols=mapeo_cols,
        mapeo_est=mapeo_est,
        inicio=inicio,
        extras={"objetos_disponibles": objetos},
    )


def _probar_mssql(
    body: ProbarConexionIn,
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    inicio: float,
) -> Dict[str, Any]:
    if not body.host.strip():
        raise HTTPException(status_code=400, detail="Ingresa el servidor/host antes de probar la conexión.")
    vista = _validar_identificador_sql(body.vista or "api_vistas.vw_integracion_trazabilidad")

    try:
        import pymssql  # type: ignore
    except ImportError:
        return {
            "ok": False,
            "driver_missing": True,
            "tipo": "mssql",
            "latencia_ms": round((time.perf_counter() - inicio) * 1000, 1),
            "detail": (
                "El paquete 'pymssql' no está instalado en este entorno Python. "
                "Instala 'pip install -r requirements-sqlserver.txt' o levanta con "
                "'docker compose -f docker-compose.sqlserver.yml up --build'."
            ),
        }

    try:
        conn = pymssql.connect(
            server=body.host.strip(),
            port=int(body.port),
            user=body.user.strip(),
            password=body.secret,
            database=body.db.strip() or "DGW_Simulador",
            as_dict=True,
            login_timeout=5,
            timeout=5,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"No se pudo conectar a SQL Server ({body.host}:{body.port}): {exc}")

    try:
        cur = conn.cursor()
        cur.execute(f"SELECT TOP 5 * FROM {vista}")
        filas = cur.fetchall()
        cols = [d[0] for d in cur.description] if cur.description else []
        if not cols and "." in vista:
            esq, nom = vista.split(".", 1)
            cur.execute(
                "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s ORDER BY ORDINAL_POSITION",
                (esq, nom),
            )
            cols = [r["COLUMN_NAME"] for r in cur.fetchall()]
        cur.execute(f"SELECT COUNT(*) AS n FROM {vista}")
        total = cur.fetchone()["n"]
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Conectó a SQL Server, pero falló la consulta a '{vista}': {exc}")
    finally:
        conn.close()

    return _resultado_verificacion(
        tipo="mssql",
        destino=f"{body.host}:{body.port}/{body.db or 'DGW_Simulador'} → {vista}",
        columnas_origen=cols,
        muestra_origen=filas,
        total_filas=total,
        mapeo_cols=mapeo_cols,
        mapeo_est=mapeo_est,
        inicio=inicio,
    )


def _probar_fhir(
    body: ProbarConexionIn,
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    inicio: float,
) -> Dict[str, Any]:
    url = body.host.strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="Para HL7 FHIR ingresa una URL válida (http:// o https://).")

    req = urllib.request.Request(url)
    if body.secret:
        req.add_header("X-API-Key", body.secret)

    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"El servidor FHIR respondió HTTP {exc.code}: {exc.reason}")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Error conectando al servidor FHIR: {exc}")

    entries = data.get("entry", []) if isinstance(data, dict) else []
    filas: List[Dict[str, Any]] = []
    for entry in entries:
        res = entry.get("resource", {}) if isinstance(entry, dict) else {}
        rtype = res.get("resourceType", "")
        if rtype in ("MedicationRequest", "MedicationDispense", "Encounter", "Condition"):
            coding = (
                res.get("medicationCodeableConcept", {}).get("coding", [{}])[0]
                or res.get("code", {}).get("coding", [{}])[0]
            )
            qty = res.get("dosageInstruction", [{}])[0].get("doseAndRate", [{}])[0].get("doseQuantity", {}).get("value")
            if qty is None:
                qty = res.get("quantity", {}).get("value")
            filas.append({
                "resourceType": rtype,
                "id": res.get("id"),
                "codigo_cum": coding.get("code") if isinstance(coding, dict) else None,
                "descripcion": coding.get("display") if isinstance(coding, dict) else None,
                "cantidad": qty,
                "status": res.get("status"),
                "fecha": res.get("authoredOn") or res.get("whenHandedOver") or res.get("recordedDate") or res.get("period", {}).get("start"),
            })
        if len(filas) >= 5:
            break

    cols = list(filas[0].keys()) if filas else ["resourceType", "id", "status"]
    return _resultado_verificacion(
        tipo="fhir",
        destino=f"FHIR Bundle ({len(entries)} recursos)",
        columnas_origen=cols,
        muestra_origen=filas,
        total_filas=len(entries),
        mapeo_cols=mapeo_cols,
        mapeo_est=mapeo_est,
        inicio=inicio,
    )


def _probar_api(
    body: ProbarConexionIn,
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    inicio: float,
) -> Dict[str, Any]:
    url = body.host.strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="Para API REST ingresa una URL válida (http:// o https://) en Servidor / Host.")

    req = urllib.request.Request(url)
    if body.secret:
        req.add_header("X-API-Key", body.secret)

    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"El endpoint respondió HTTP {exc.code}: {exc.reason}")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Error consultando el endpoint REST: {exc}")

    if isinstance(data, list):
        filas = [r for r in data[:5] if isinstance(r, dict)]
    elif isinstance(data, dict):
        lista = next((v for v in data.values() if isinstance(v, list)), None)
        filas = [r for r in lista[:5] if isinstance(r, dict)] if lista is not None else [data]
    else:
        filas = []

    cols = list(filas[0].keys()) if filas else []
    return _resultado_verificacion(
        tipo="api",
        destino=url,
        columnas_origen=cols,
        muestra_origen=filas,
        total_filas=len(filas),
        mapeo_cols=mapeo_cols,
        mapeo_est=mapeo_est,
        inicio=inicio,
    )


def _probar_csv(
    body: ProbarConexionIn,
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    inicio: float,
) -> Dict[str, Any]:
    ruta = body.host.strip()
    if not ruta:
        raise HTTPException(status_code=400, detail="Ingresa la ruta del archivo CSV en Servidor / Host.")
    ruta_abs = os.path.abspath(ruta)
    base_repo = os.path.abspath(os.path.dirname(__file__))
    if not ruta_abs.startswith(base_repo) or not os.path.isfile(ruta_abs):
        raise HTTPException(status_code=404, detail=f"Archivo CSV no encontrado dentro del proyecto: {ruta}")

    with open(ruta_abs, newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        cols = list(reader.fieldnames or [])
        filas = []
        total = 0
        for row in reader:
            total += 1
            if len(filas) < 5:
                filas.append(dict(row))

    return _resultado_verificacion(
        tipo="csv",
        destino=os.path.basename(ruta_abs),
        columnas_origen=cols,
        muestra_origen=filas,
        total_filas=total,
        mapeo_cols=mapeo_cols,
        mapeo_est=mapeo_est,
        inicio=inicio,
    )
