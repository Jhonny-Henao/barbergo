-- BarberGo · seguridad. Ejecutar DESPUÉS de 002, una sola vez y ANTES de publicar el código nuevo.
begin;

-- Los miembros del equipo solo los crea el servidor. Desde la sesión de un admin no se puede
-- agregar a otro usuario ni cambiar quién es, su rol o su barbería.
revoke insert, update, delete on equipo from authenticated;
grant update (nombre_publico, foto_url, comision_pct, activo, atiende_clientes) on equipo to authenticated;

-- Límite de intentos (reservas falsas).
create table intentos (
  clave text not null,
  creado_en timestamptz not null default now()
);
create index on intentos (clave, creado_en);
alter table intentos enable row level security;  -- sin políticas: solo el servidor
revoke all on intentos from anon, authenticated;
grant all on intentos to service_role;

create function permitir(p_clave text, p_maximo int, p_minutos int)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_clave));
  delete from intentos where creado_en < now() - interval '2 days';
  if (select count(*) from intentos where clave = p_clave
        and creado_en > now() - make_interval(mins => p_minutos)) >= p_maximo then
    return false;
  end if;
  insert into intentos (clave) values (p_clave);
  return true;
end $$;
revoke execute on function permitir from public, anon, authenticated;
grant execute on function permitir to service_role;
commit;
