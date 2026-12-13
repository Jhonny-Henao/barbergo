-- BarberGo · liquidaciones seguras. Ejecutar DESPUÉS de 001, una sola vez.
begin;

-- Las liquidaciones solo se crean y anulan con funciones; desde la app solo se marcan pagadas.
drop policy admin on liquidaciones;
create policy marcar_pagada on liquidaciones for update to authenticated
  using (es_admin(barberia_id)) with check (es_admin(barberia_id));
revoke insert, update, delete on liquidaciones from authenticated;
grant update (pagada_en) on liquidaciones to authenticated;

-- Un adelanto ya liquidado no se edita ni se borra.
drop policy admin on adelantos;
create policy crear on adelantos for insert to authenticated
  with check (es_admin(barberia_id) and liquidacion_id is null);
create policy borrar on adelantos for delete to authenticated
  using (es_admin(barberia_id) and liquidacion_id is null);
revoke update on adelantos from authenticated;

create function liquidar(p_equipo uuid, p_desde date, p_hasta date)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_barberia uuid; v_id uuid; v_citas int; v_ganado int; v_adelantos int; v_n int;
begin
  -- "for update" evita que dos clics liquiden lo mismo.
  select barberia_id into v_barberia from equipo where id = p_equipo for update;
  if v_barberia is null or not es_admin(v_barberia) then raise exception 'No autorizado'; end if;
  if p_hasta < p_desde then raise exception 'Rango de fechas no válido'; end if;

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

create function anular_liquidacion(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_barberia uuid;
begin
  select barberia_id into v_barberia from liquidaciones where id = p_id and pagada_en is null for update;
  if v_barberia is null or not es_admin(v_barberia) then raise exception 'No autorizado o ya pagada'; end if;
  update citas set liquidacion_id = null where liquidacion_id = p_id;
  update adelantos set liquidacion_id = null where liquidacion_id = p_id;
  delete from liquidaciones where id = p_id;
end $$;

revoke execute on function liquidar, anular_liquidacion from public, anon;
grant execute on function liquidar, anular_liquidacion to authenticated;
commit;
