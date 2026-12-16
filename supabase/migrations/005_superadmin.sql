-- BarberGo · herramientas del superadmin. Ejecutar DESPUÉS de 004, una sola vez.
--  1. Facturación por barbería y mes (lo que cada barbería cobra a sus clientes).
--  2. Registro de recordatorios de vencimiento enviados (para no avisar dos veces lo mismo).
--  3. Eliminar una barbería con todos sus datos (solo el servidor, solo si está desactivada).
begin;

-- 1. Facturación ──────────────────────────────────────────────────────────────
-- Cuenta como facturado lo completado y también lo que ya terminó y aún no se cobró
-- (el mismo criterio del cobro automático), para que el número no dependa de quién abrió su panel.
create function facturacion_barberias(p_meses int default 6)
returns table (barberia_id uuid, mes text, ingresos bigint, propinas bigint, citas bigint, no_asistio bigint)
language plpgsql stable security definer set search_path = public as $$
declare v_desde timestamp;
begin
  if not es_superadmin() then raise exception 'No autorizado'; end if;
  if p_meses < 1 or p_meses > 36 then raise exception 'Rango de meses no válido'; end if;
  v_desde := date_trunc('month', now() at time zone 'America/Bogota') - make_interval(months => p_meses - 1);
  return query
    select c.barberia_id,
           to_char(c.inicio at time zone 'America/Bogota', 'YYYY-MM'),
           coalesce(sum(c.precio) filter (where hecha), 0)::bigint,
           coalesce(sum(c.propina) filter (where c.estado = 'completada'), 0)::bigint,
           (count(*) filter (where hecha))::bigint,
           (count(*) filter (where c.estado = 'no_asistio'))::bigint
      from (select x.*, (x.estado = 'completada'
                         or (x.estado in ('confirmada', 'en_curso') and x.fin <= now())) as hecha
              from citas x
             where (x.inicio at time zone 'America/Bogota') >= v_desde) c
     group by 1, 2;
end $$;
revoke execute on function facturacion_barberias from public, anon;
grant execute on function facturacion_barberias to authenticated;

-- 2. Recordatorios de vencimiento ─────────────────────────────────────────────
create table recordatorios_suscripcion (
  barberia_id uuid not null references barberias(id) on delete cascade,
  vence_el date not null,          -- el vencimiento al que se refería el aviso
  dias int not null,               -- 3 = faltan tres días, 0 = vence hoy
  enviado_en timestamptz not null default now(),
  primary key (barberia_id, vence_el, dias)
);
alter table recordatorios_suscripcion enable row level security;  -- sin políticas: solo el servidor
revoke all on recordatorios_suscripcion from anon, authenticated;
grant all on recordatorios_suscripcion to service_role;

-- 3. Eliminar una barbería ────────────────────────────────────────────────────
create function eliminar_barberia(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from barberias where id = p_id for update;
  if not found then raise exception 'La barbería no existe'; end if;
  if (select activa from barberias where id = p_id) then
    raise exception 'Desactiva la barbería antes de eliminarla';
  end if;
  delete from adelantos where barberia_id = p_id;
  delete from citas where barberia_id = p_id;
  delete from liquidaciones where barberia_id = p_id;
  delete from gastos where barberia_id = p_id;
  delete from mensajes_salientes where barberia_id = p_id;
  delete from clientes where barberia_id = p_id;
  delete from servicios where barberia_id = p_id;
  delete from equipo where barberia_id = p_id;       -- horarios, bloqueos y servicios por barbero caen en cascada
  delete from pagos_suscripcion where barberia_id = p_id;
  delete from suscripciones where barberia_id = p_id;
  delete from barberias where id = p_id;             -- recordatorios caen en cascada
end $$;
revoke execute on function eliminar_barberia from public, anon, authenticated;
grant execute on function eliminar_barberia to service_role;

commit;
