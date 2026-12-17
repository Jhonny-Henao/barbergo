-- BarberGo · suspensión reforzada en la base y eliminar barberos. Ejecutar DESPUÉS de 007. Se puede repetir.
--  1. barberia_operativa(): una barbería suspendida (desactivada o con la suscripción vencida y sin días de gracia)
--     no puede escribir NADA con la sesión de un usuario, aunque alguien llame a la API sin pasar por la pantalla.
--  2. marcar_cita, liquidar y anular_liquidacion revisan lo mismo.
--  3. eliminar_barbero(): borra a un barbero solo si no tiene historial (citas, liquidaciones o adelantos).
begin;
set local client_min_messages = warning;   -- sin avisos de "ya existe" al repetir

-- 1. ¿Puede esta barbería trabajar hoy? (misma regla que la pantalla: vence_el + días de gracia, hora de Colombia)
create or replace function barberia_operativa(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_superadmin() or exists (
    select 1 from barberias ba join suscripciones s on s.barberia_id = ba.id
     where ba.id = b and ba.activa
       and (now() at time zone 'America/Bogota')::date <= s.vence_el + s.dias_gracia) $$;
revoke execute on function barberia_operativa from public, anon;
grant execute on function barberia_operativa to authenticated;

-- Políticas restrictivas: se suman a las que ya existen (todas deben cumplirse). Solo frenan escribir; leer sigue igual.
do $$ declare t text; c text; begin
  foreach t in array array['equipo','servicios','equipo_servicios','horarios','bloqueos','clientes','citas','liquidaciones','adelantos','gastos']
  loop
    foreach c in array array['insert','update','delete'] loop
      execute format('drop policy if exists %I on %I', 'suspension_' || c, t);
    end loop;
    execute format('create policy suspension_insert on %I as restrictive for insert to authenticated with check (barberia_operativa(barberia_id))', t);
    execute format('create policy suspension_update on %I as restrictive for update to authenticated using (barberia_operativa(barberia_id)) with check (barberia_operativa(barberia_id))', t);
    execute format('create policy suspension_delete on %I as restrictive for delete to authenticated using (barberia_operativa(barberia_id))', t);
  end loop;
end $$;

-- 2. Las funciones que corren con permisos del dueño no pasan por RLS: revisan ellas mismas.
create or replace function marcar_cita(p_cita uuid, p_estado estado_cita,
  p_pago metodo_pago default null, p_propina int default 0)
returns void language plpgsql security definer set search_path = public as $$
declare v_barberia uuid;
begin
  select barberia_id into v_barberia from citas where id = p_cita;
  if v_barberia is not null and not barberia_operativa(v_barberia) then
    raise exception 'Suscripción suspendida: no se pueden hacer cambios';
  end if;
  update citas set estado = p_estado, pago = p_pago, propina = p_propina, cobro_auto = false
   where id = p_cita and liquidacion_id is null
     and (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id));
  if not found then raise exception 'No autorizado o cita ya liquidada'; end if;
end $$;

create or replace function liquidar(p_equipo uuid, p_desde date, p_hasta date)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_barberia uuid; v_id uuid; v_citas int; v_ganado int; v_adelantos int; v_n int;
begin
  select barberia_id into v_barberia from equipo where id = p_equipo for update;
  if v_barberia is null or not es_admin(v_barberia) then raise exception 'No autorizado'; end if;
  if not barberia_operativa(v_barberia) then raise exception 'Suscripción suspendida: no se pueden hacer cambios'; end if;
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

create or replace function anular_liquidacion(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_barberia uuid;
begin
  select barberia_id into v_barberia from liquidaciones where id = p_id and pagada_en is null for update;
  if v_barberia is null or not es_admin(v_barberia) then raise exception 'No autorizado o ya pagada'; end if;
  if not barberia_operativa(v_barberia) then raise exception 'Suscripción suspendida: no se pueden hacer cambios'; end if;
  update citas set liquidacion_id = null where liquidacion_id = p_id;
  update adelantos set liquidacion_id = null where liquidacion_id = p_id;
  delete from liquidaciones where id = p_id;
end $$;

-- 3. Eliminar un barbero que no tiene historial. Devuelve el usuario si ya no pertenece a ningún otro equipo
--    (el servidor borra entonces su cuenta de acceso); si no, devuelve null.
create or replace function eliminar_barbero(p_id uuid, p_barberia uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_usuario uuid; v_rol rol_equipo;
begin
  select usuario_id, rol into v_usuario, v_rol from equipo where id = p_id and barberia_id = p_barberia for update;
  if not found then raise exception 'El barbero no existe'; end if;
  if v_rol <> 'barbero' then raise exception 'Solo se pueden eliminar barberos, no administradores'; end if;
  if exists (select 1 from citas where equipo_id = p_id)
     or exists (select 1 from liquidaciones where equipo_id = p_id)
     or exists (select 1 from adelantos where equipo_id = p_id) then
    raise exception 'Tiene historial de citas o pagos y no se puede borrar sin perder esos datos. Desactívalo y queda sin acceso';
  end if;
  delete from equipo where id = p_id;     -- horarios, bloqueos y servicios del barbero caen en cascada
  if not exists (select 1 from equipo where usuario_id = v_usuario)
     and not coalesce((select es_superadmin from perfiles where id = v_usuario), false) then
    return v_usuario;
  end if;
  return null;
end $$;
revoke execute on function eliminar_barbero from public, anon, authenticated;
grant execute on function eliminar_barbero to service_role;

commit;
