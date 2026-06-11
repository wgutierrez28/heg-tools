-- =============================================================
-- seed.sql
-- Datos mínimos para desarrollo y sustentación del proyecto.
-- Sección 3.3 Muestra: 1 admin, 1 supervisor, técnicos, 5 herramientas
-- Contraseñas: todas son "Password123!" (hash bcrypt generado con saltRounds=10)
-- =============================================================

USE heg_tools;

-- Roles (Sección 5.1: tres actores del sistema)
INSERT INTO roles (id, name, label) VALUES
  (1, 'admin',      'Administrador'),
  (2, 'supervisor', 'Supervisor'),
  (3, 'tecnico',    'Técnico');

-- Usuarios semilla
-- Contraseña para todos: Password123!
-- Hash generado con bcrypt.hashSync('Password123!', 10)
INSERT INTO users (id, name, email, password_hash, role_id) VALUES
  (1, 'Carlos Mendoza',  'admin@heg.com',      '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1),
  (2, 'Laura Gómez',     'supervisor@heg.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 2),
  (3, 'Pedro Ramírez',   'tecnico1@heg.com',   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 3),
  (4, 'Ana Torres',      'tecnico2@heg.com',   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 3);

-- 5 herramientas del inventario HEG
-- Sección 5.2: Catálogo administrado por admin/supervisor
INSERT INTO tools (id, code, name, description, category, quantity_total, quantity_available, condition_status) VALUES
  (1, 'HEG-001', 'Multímetro Digital',      'Fluke 117, medición AC/DC hasta 600V',        'Medición',     3, 3, 'buena'),
  (2, 'HEG-002', 'Taladro Percutor',        'Bosch GBH 2-26, 800W con maletín',             'Electricidad', 2, 2, 'buena'),
  (3, 'HEG-003', 'Analizador de Red',       'Fluke LinkRunner AT 2000',                     'Redes',        1, 1, 'buena'),
  (4, 'HEG-004', 'Escalera Telescópica',    '7 metros, aluminio reforzado',                 'Seguridad',    2, 1, 'buena'),
  (5, 'HEG-005', 'Ponchadora RJ45',         'Crimpeadora profesional + tester de cable',    'Redes',        4, 3, 'buena');

-- 2 préstamos históricos (1 devuelto, 1 activo) — para historial y trazabilidad
-- Sección 5.4: Pruebas del flujo completo préstamo → devolución
INSERT INTO loans (id, tool_id, requested_by, approved_by, quantity, status,
                   request_date, approval_date, expected_return,
                   actual_return_date, return_condition, notes) VALUES
  -- Préstamo ya devuelto (aparece en el historial)
  (1, 1, 3, 2, 1, 'devuelto',
   '2025-05-20 08:00:00', '2025-05-20 09:15:00', '2025-05-22',
   '2025-05-21 17:30:00', 'buena',
   'Devuelto en buen estado, trabajo en instalación Zona Norte'),

  -- Préstamo activo: Escalera prestada a Pedro (por eso quantity_available = 1 en tools)
  (2, 4, 3, 2, 1, 'aprobado',
   '2025-06-01 07:45:00', '2025-06-01 08:00:00', '2025-06-05',
   NULL, NULL,
   'Trabajo en torre de telecomunicaciones Sede Sur');

-- Entradas de auditoría correspondientes a los préstamos semilla
-- Sección 5.2: Registro de quién realizó cada acción
INSERT INTO audit_log (user_id, action, entity, entity_id, detail, ip_address) VALUES
  (3, 'LOAN_REQUESTED', 'loans', 1,
   '{"before": null, "after": {"status": "pendiente", "tool_id": 1}}',
   '192.168.1.10'),
  (2, 'LOAN_APPROVED', 'loans', 1,
   '{"before": {"status": "pendiente"}, "after": {"status": "aprobado"}}',
   '192.168.1.5'),
  (3, 'LOAN_RETURNED', 'loans', 1,
   '{"before": {"status": "aprobado"}, "after": {"status": "devuelto", "return_condition": "buena"}}',
   '192.168.1.10'),
  (3, 'LOAN_REQUESTED', 'loans', 2,
   '{"before": null, "after": {"status": "pendiente", "tool_id": 4}}',
   '192.168.1.10'),
  (2, 'LOAN_APPROVED', 'loans', 2,
   '{"before": {"status": "pendiente"}, "after": {"status": "aprobado"}}',
   '192.168.1.5');
