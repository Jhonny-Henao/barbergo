-- BarberGo · índices para que las consultas sigan rápidas cuando haya miles de citas.
-- Ejecutar DESPUÉS de 006. Se puede ejecutar más de una vez sin problema (if not exists). No cambia ningún dato.
begin;

-- Citas: por barbería + barbero + fecha, y por barbería + estado + fecha (filtros y paginación del admin, más recientes primero)
create index if not exists citas_barberia_equipo_inicio on citas (barberia_id, equipo_id, inicio desc);
create index if not exists citas_barberia_estado_inicio on citas (barberia_id, estado, inicio desc);
-- Historial de un cliente
create index if not exists citas_barberia_cliente_inicio on citas (barberia_id, cliente_id, inicio desc);
-- Cobro automático: se consulta en cada visita al panel y solo mira las citas aún abiertas
create index if not exists citas_por_cerrar on citas (barberia_id, fin) where estado in ('confirmada', 'en_curso') and liquidacion_id is null;
-- Liquidaciones: lo completado que aún no se paga
create index if not exists citas_sin_liquidar on citas (barberia_id, equipo_id) where estado = 'completada' and liquidacion_id is null;
create index if not exists citas_liquidacion on citas (liquidacion_id) where liquidacion_id is not null;

-- Sesión: cada petición busca a qué barbería pertenece el usuario
create index if not exists equipo_usuario on equipo (usuario_id) where activo;
create index if not exists dispositivos_push_usuario on dispositivos_push (usuario_id);

-- Disponibilidad de horas
create index if not exists horarios_equipo_dia on horarios (equipo_id, dia_semana);
create index if not exists bloqueos_equipo_fin on bloqueos (equipo_id, fin);
create index if not exists equipo_servicios_barberia on equipo_servicios (barberia_id, equipo_id);

-- Dinero
create index if not exists gastos_barberia_fecha on gastos (barberia_id, fecha desc);
create index if not exists adelantos_pendientes on adelantos (barberia_id, equipo_id) where liquidacion_id is null;
create index if not exists liquidaciones_barberia_hasta on liquidaciones (barberia_id, hasta desc);
create index if not exists pagos_suscripcion_barberia_fecha on pagos_suscripcion (barberia_id, fecha desc);

commit;
