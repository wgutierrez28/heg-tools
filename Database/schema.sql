-- =============================================================
-- schema.sql
-- Sistema web de gestión y préstamo de herramientas - HEG Telecomunicaciones
-- Sección 5.2 del documento: Diseño de base de datos y módulos principales
-- =============================================================

CREATE DATABASE IF NOT EXISTS heg_tools CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE heg_tools;

-- -------------------------------------------------------------
-- Tabla: roles
-- Sección 5.1: Los tres actores definidos en el análisis de requerimientos
-- (Administrador, Supervisor, Técnico). Se normaliza para facilitar
-- la validación de permisos en los middlewares del backend.
-- -------------------------------------------------------------
CREATE TABLE roles (
    id        TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name      VARCHAR(50)  NOT NULL UNIQUE,   -- 'admin' | 'supervisor' | 'tecnico'
    label     VARCHAR(100) NOT NULL            -- nombre legible para la UI
);

-- -------------------------------------------------------------
-- Tabla: users
-- Sección 5.1: Actores del sistema con autenticación JWT.
-- La columna `role_id` determina qué vistas y acciones están
-- disponibles para cada usuario (ver middlewares/auth.js).
-- -------------------------------------------------------------
CREATE TABLE users (
    id            INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100)  NOT NULL,
    email         VARCHAR(150)  NOT NULL UNIQUE,
    password_hash VARCHAR(255)  NOT NULL,           -- bcrypt, nunca texto plano
    role_id       TINYINT UNSIGNED NOT NULL,
    active        BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- -------------------------------------------------------------
-- Tabla: tools
-- Sección 5.2/5.3: Catálogo de herramientas administrado por
-- admin/supervisor. `quantity_total` y `quantity_available`
-- permiten el control de inventario en tiempo real; la diferencia
-- entre ambos corresponde a unidades actualmente prestadas.
-- -------------------------------------------------------------
CREATE TABLE tools (
    id                  INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
    code                VARCHAR(50)   NOT NULL UNIQUE,  -- código interno HEG
    name                VARCHAR(150)  NOT NULL,
    description         TEXT,
    category            VARCHAR(100),
    quantity_total      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    quantity_available  SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    condition_status    ENUM('buena','regular','mala') NOT NULL DEFAULT 'buena',
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    -- Garantiza consistencia: disponibles nunca superan el total
    CONSTRAINT chk_qty CHECK (quantity_available <= quantity_total)
);

-- -------------------------------------------------------------
-- Tabla: loans
-- Sección 5.3 / Objetivo específico 3: Flujo completo
--   técnico solicita  →  supervisor aprueba/rechaza  →  devolución
-- Los estados posibles son: 'pendiente', 'aprobado', 'rechazado', 'devuelto'.
-- La actualización automática del inventario ocurre en el backend
-- al transicionar de 'pendiente' → 'aprobado' y de 'aprobado' → 'devuelto'.
-- -------------------------------------------------------------
CREATE TABLE loans (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tool_id             INT UNSIGNED NOT NULL,
    requested_by        INT UNSIGNED NOT NULL,   -- técnico solicitante
    approved_by         INT UNSIGNED,             -- supervisor que aprueba/rechaza
    quantity            SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    status              ENUM('pendiente','aprobado','rechazado','devuelto')
                            NOT NULL DEFAULT 'pendiente',
    request_date        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    approval_date       DATETIME,
    expected_return     DATE,                    -- fecha comprometida por el técnico
    actual_return_date  DATETIME,               -- registrada al devolver
    return_condition    ENUM('buena','regular','mala'),  -- estado al regresar
    notes               TEXT,                   -- observaciones del supervisor o técnico
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_loans_tool     FOREIGN KEY (tool_id)      REFERENCES tools(id),
    CONSTRAINT fk_loans_requester FOREIGN KEY (requested_by) REFERENCES users(id),
    CONSTRAINT fk_loans_approver  FOREIGN KEY (approved_by)  REFERENCES users(id)
);

-- -------------------------------------------------------------
-- Tabla: audit_log
-- Sección 5.2 / Objetivo específico 4: Mecanismo de auditoría y
-- trazabilidad. Cada operación relevante (CRUD de herramientas,
-- cambios de estado de préstamos, altas/bajas de usuarios) genera
-- un registro inmutable aquí. El backend lo puebla mediante el
-- servicio audit.service.js antes de confirmar cada transacción.
-- -------------------------------------------------------------
CREATE TABLE audit_log (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id       INT UNSIGNED,                -- NULL si es acción de sistema
    action        VARCHAR(100) NOT NULL,       -- p.ej. 'LOAN_APPROVED', 'TOOL_UPDATED'
    entity        VARCHAR(50)  NOT NULL,       -- tabla afectada: 'tools', 'loans', 'users'
    entity_id     INT UNSIGNED,               -- ID del registro afectado
    detail        JSON,                       -- snapshot del cambio {before, after}
    ip_address    VARCHAR(45),               -- para trazabilidad de red
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE SET NULL
);

-- Índices para consultas frecuentes en el historial (Sección 5.3)
CREATE INDEX idx_loans_tool       ON loans(tool_id);
CREATE INDEX idx_loans_requester  ON loans(requested_by);
CREATE INDEX idx_loans_status     ON loans(status);
CREATE INDEX idx_audit_entity     ON audit_log(entity, entity_id);
CREATE INDEX idx_audit_user       ON audit_log(user_id);
CREATE INDEX idx_audit_created    ON audit_log(created_at);
