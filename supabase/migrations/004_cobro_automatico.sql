-- BarberGo · cobro automático. Ejecutar DESPUÉS de 003, una sola vez.
-- Cuando una cita termina, se marca sola como cobrada en efectivo. El barbero o el admin pueden corregirla
-- (otro medio de pago, propina o "no asistió") mientras no esté dentro de una liquidación.
begin;

alter table citas add column cobro_auto boolean not null default false;

create function cerrar_vencidas(p_barberia uuid)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update citas set estado = 'completada', pago = 'efectivo', propina = 0, cobro_auto = true
   where barberia_id = p_barberia and estado in ('confirmada', 'en_curso')
     and fin <= now() and liquidacion_id is null;
  get diagnostics n = row_count;
  return n;
end $$;
-- Solo la llama el servidor (con la clave secreta), nunca un usuario desde el navegador.
revoke execute on function cerrar_vencidas from public, anon, authenticated;
grant execute on function cerrar_vencidas to service_role;

-- Una corrección hecha por una persona confirma el cobro: deja de ser "automático".
create or replace function marcar_cita(p_cita uuid, p_estado estado_cita,
  p_pago metodo_pago default null, p_propina int default 0)
returns void language plpgsql security definer set search_path = public as $$
begin
  update citas set estado = p_estado, pago = p_pago, propina = p_propina, cobro_auto = false
   where id = p_cita and liquidacion_id is null
     and (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id));
  if not found then raise exception 'No autorizado o cita ya liquidada'; end if;
end $$;

-- Liquidar primero cierra lo vencido, para que no se quede ningún servicio por fuera.
create or replace function liquidar(p_equipo uuid, p_desde date, p_hasta date)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_barberia uuid; v_id uuid; v_citas int; v_ganado int; v_adelantos int; v_n int;
begin
  select barberia_id into v_barberia from equipo where id = p_equipo for update;
  if v_barberia is null or not es_admin(v_barberia) then raise exception 'No autorizado'; end if;
  if p_hasta < p_desde then raise exception 'Rango de fechas no válido'; end if;

  perform cerrar_vencidas(v_barberia);

  insert into liquidaciones (barberia_id, equipo_id, desde, hasta, total)
  values (v_barberia, p_equipo, p_desde, p_hasta, 0) returning id into v_id;

  with marcadas as (
    update citas set liquidacion_id = v_id
     where equipo_id = p_equipo and estado = 'completada' and liquidacion_id is null
       and (inicio at time zone 'America/Bogota')::date between p_desde and p_hasta
    returning precio, comision_pct, propina)
  select count(*), coalesce(sum(round(precio * comision_pct / 100) + propina), 0)
    into v_citas, v_ganado from marcadas;

  with usados as (
    update adelantos set liquidacion_id = v_id
     where equipo_id = p_equipo and liquidacion_id is null and fecha <= p_hasta
    returning monto)
  select count(*), coalesce(sum(monto), 0) into v_n, v_adelantos from usados;

  if v_citas = 0 then raise exception 'No hay servicios cobrados sin liquidar en esas fechas'; end if;
  if v_adelantos > v_ganado then raise exception 'Los adelantos superan lo ganado: amplía las fechas'; end if;

  update liquidaciones set total = v_ganado - v_adelantos where id = v_id;
  return v_id;
end $$;
commit;
