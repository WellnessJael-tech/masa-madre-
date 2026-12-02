-- TITANIUM CORE DB MIGRATION
-- Nombre: v2_indices_cliente
-- Origen: Clínica Abreu -> Destino: PostgreSQL 16
-- Fecha: 2026-12-01T05:27:41.542Z

CREATE TABLE IF NOT EXISTS log_auditoria_cliente (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente TEXT NOT NULL,
  accion TEXT NOT NULL,
  fecha TEXT DEFAULT CURRENT_TIMESTAMP
);
