-- Prueba de la migración en un PostgreSQL local VACÍO (no usar en Supabase).
-- Uso:  psql -d base_vacia -f tests/base_de_datos.sql     (desde la raíz del proyecto)
\set ON_ERROR_STOP on
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create role anon; create role authenticated; create role service_role bypassrls;
\i supabase/migrations/001_esquema.sql
grant usage on schema auth to authenticated, anon;

insert into auth.users select ('00000000-0000-4000-8000-00000000000'||i)::uuid from generate_series(1,3) i;
insert into perfiles(id,nombre) select id,'u' from auth.users;
insert into barberias(id,slug,nombre,whatsapp) values
 ('10000000-0000-4000-8000-000000000001','uno','Uno','+573000000001'),
 ('10000000-0000-4000-8000-000000000002','dos','Dos','+573000000002');
insert into equipo(id,barberia_id,usuario_id,rol,nombre_publico) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','admin','A'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','barbero','B'),
 ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','admin','C');
insert into servicios(id,barberia_id,nombre,duracion_min,precio) values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Corte',40,20000);
insert into clientes(id,barberia_id,nombre) values ('40000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Sin cita');

create function cita(t timestamptz) returns void language sql as $$
 insert into citas(barberia_id,equipo_id,servicio_id,cliente_id,inicio,fin,precio,comision_pct)
 values ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001',t,t+interval '40 min',20000,50) $$;
select cita('2027-01-05 10:00-05');
do $$ begin perform cita('2027-01-05 10:20-05'); raise exception 'FALLO: permitió citas cruzadas';
 exception when exclusion_violation then raise notice 'OK cruce rechazado'; end $$;

set role anon;
do $$ begin perform 1 from citas; raise exception 'FALLO: anónimo lee citas';
 exception when insufficient_privilege then raise notice 'OK anónimo sin acceso'; end $$;
reset role; set role authenticated;

set app.uid='00000000-0000-4000-8000-000000000003';
do $$ begin assert (select count(*) from citas)=0 and (select count(*) from clientes)=0, 'FALLO: otra barbería ve datos'; raise notice 'OK aislamiento'; end $$;

set app.uid='00000000-0000-4000-8000-000000000002';
update citas set precio=1;
update perfiles set es_superadmin=true;
do $$ begin assert (select precio from citas)=20000, 'FALLO: barbero cambió precio';
 assert not es_superadmin(), 'FALLO: se volvió superadmin'; raise notice 'OK barbero limitado'; end $$;
select marcar_cita((select id from citas),'completada','nequi',2000);

set app.uid='00000000-0000-4000-8000-000000000001';
delete from citas;
do $$ begin assert (select count(*) from citas where estado='completada')=1, 'FALLO: cita borrada o sin completar'; raise notice 'OK no se borran citas'; end $$;

-- ── Migración 002: liquidaciones ──
reset role;
\i supabase/migrations/002_dinero.sql
set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000001';
insert into adelantos(barberia_id,equipo_id,monto,fecha) values ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',5000,'2027-01-01');
set app.uid='00000000-0000-4000-8000-000000000002';
do $$ begin perform liquidar('20000000-0000-4000-8000-000000000002','2027-01-01','2027-01-31'); raise exception 'FALLO: barbero liquidó';
 exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK barbero no liquida'; end $$;
set app.uid='00000000-0000-4000-8000-000000000001';
select liquidar('20000000-0000-4000-8000-000000000002','2027-01-01','2027-01-31');
-- 20.000 x 50 % + 2.000 propina - 5.000 adelanto = 7.000
do $$ begin assert (select total from liquidaciones)=7000, 'FALLO: total mal calculado'; raise notice 'OK total 7000'; end $$;
do $$ begin perform liquidar('20000000-0000-4000-8000-000000000002','2027-01-01','2027-01-31'); raise exception 'FALLO: liquidó dos veces';
 exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK no liquida dos veces'; end $$;
do $$ begin update liquidaciones set total=1; raise exception 'FALLO: cambió total';
 exception when insufficient_privilege then raise notice 'OK total protegido'; end $$;
select anular_liquidacion((select id from liquidaciones));
do $$ begin assert (select count(*) from liquidaciones)=0 and (select count(*) from citas where liquidacion_id is not null)=0, 'FALLO: anular'; raise notice 'OK anular libera'; end $$;
select liquidar('20000000-0000-4000-8000-000000000002','2027-01-01','2027-01-31');
update liquidaciones set pagada_en=now();
do $$ begin perform anular_liquidacion((select id from liquidaciones)); raise exception 'FALLO: anuló pagada';
 exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK pagada no se anula'; end $$;

-- ── Migración 003: seguridad ──
reset role;
\i supabase/migrations/003_seguridad.sql
set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000001';
do $$ begin insert into equipo(barberia_id,usuario_id,nombre_publico) values ('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003','x');
 raise exception 'FALLO: admin agregó un usuario ajeno'; exception when insufficient_privilege then raise notice 'OK admin no agrega usuarios'; end $$;
do $$ begin update equipo set rol='admin'; raise exception 'FALLO: cambió roles'; exception when insufficient_privilege then raise notice 'OK rol protegido'; end $$;
update equipo set comision_pct=60 where id='20000000-0000-4000-8000-000000000002';
do $$ begin assert (select comision_pct from equipo where id='20000000-0000-4000-8000-000000000002')=60, 'FALLO: comisión'; raise notice 'OK admin edita comisión'; end $$;
do $$ begin perform permitir('x',1,60); raise exception 'FALLO: usuario llamó permitir'; exception when insufficient_privilege then raise notice 'OK permitir solo servidor'; end $$;
reset role; set role service_role;
do $$ begin assert permitir('k',2,60) and permitir('k',2,60) and not permitir('k',2,60), 'FALLO: límite'; raise notice 'OK límite de intentos'; end $$;

-- ── Migración 004: cobro automático ──
reset role;
\i supabase/migrations/004_cobro_automatico.sql
select cita('2026-01-05 10:00-05');       -- ya pasó
select cita('2026-02-05 10:00-05');       -- ya pasó
select cita('2037-03-01 10:00-05');       -- futura
set role service_role;
do $$ begin assert cerrar_vencidas('10000000-0000-4000-8000-000000000001') = 2, 'FALLO: no cerró las vencidas';
 assert (select estado from citas where inicio='2037-03-01 10:00-05') = 'confirmada', 'FALLO: cerró una futura';
 assert (select count(*) from citas where cobro_auto and pago='efectivo' and estado='completada') = 2, 'FALLO: marcas';
 raise notice 'OK cobro automático solo de las vencidas'; end $$;
reset role; set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000001';
do $$ begin perform cerrar_vencidas('10000000-0000-4000-8000-000000000001'); raise exception 'FALLO: usuario llamó cerrar_vencidas';
 exception when insufficient_privilege then raise notice 'OK cerrar_vencidas solo servidor'; end $$;
-- Corrección: no asistió
select marcar_cita((select id from citas where inicio='2026-01-05 10:00-05'),'no_asistio',null,0);
do $$ begin assert (select estado from citas where inicio='2026-01-05 10:00-05')='no_asistio'
  and not (select cobro_auto from citas where inicio='2026-01-05 10:00-05')
  and (select pago from citas where inicio='2026-01-05 10:00-05') is null, 'FALLO: corregir a no asistió'; raise notice 'OK corregir a no asistió'; end $$;
-- Corrección: otro medio de pago y propina
select marcar_cita((select id from citas where inicio='2026-02-05 10:00-05'),'completada','nequi',1000);
do $$ begin assert (select pago from citas where inicio='2026-02-05 10:00-05')='nequi' and not (select cobro_auto from citas where inicio='2026-02-05 10:00-05'), 'FALLO: corregir pago'; raise notice 'OK corregir pago'; end $$;
-- Liquidar cierra primero lo vencido
reset role;
select cita('2026-03-05 10:00-05');
set role authenticated; set app.uid='00000000-0000-4000-8000-000000000001';
select liquidar('20000000-0000-4000-8000-000000000002','2026-03-01','2026-03-31');
-- 20.000 x 50 % = 10.000
do $$ begin assert (select total from liquidaciones where desde='2026-03-01')=10000, 'FALLO: liquidar no incluyó la cita vencida'; raise notice 'OK liquidar incluye lo vencido'; end $$;
do $$ begin perform marcar_cita((select id from citas where inicio='2026-03-05 10:00-05'),'no_asistio',null,0); raise exception 'FALLO: corrigió una liquidada';
 exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK liquidada no se corrige'; end $$;

-- ── Migración 005: superadmin ──
reset role;
\i supabase/migrations/005_superadmin.sql
-- superadmin = usuario 3 (barbería Dos); la barbería Uno tiene citas completadas y vencidas
update perfiles set es_superadmin=true where id='00000000-0000-4000-8000-000000000003';
set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000001';
do $$ begin perform facturacion_barberias(6); raise exception 'FALLO: un admin vio la facturación';
 exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK facturación solo superadmin'; end $$;
set app.uid='00000000-0000-4000-8000-000000000003';
do $$ declare t bigint; begin
  select coalesce(sum(ingresos),0) into t from facturacion_barberias(36) where barberia_id='10000000-0000-4000-8000-000000000001';
  assert t = (select coalesce(sum(precio),0) from citas where estado='completada' or (estado in ('confirmada','en_curso') and fin<=now())), 'FALLO: facturación no cuadra';
  raise notice 'OK facturación cuadra (%)', t; end $$;
set app.uid='00000000-0000-4000-8000-000000000001';
do $$ begin perform eliminar_barberia('10000000-0000-4000-8000-000000000002'); raise exception 'FALLO: usuario eliminó barbería';
 exception when insufficient_privilege then raise notice 'OK eliminar solo servidor'; end $$;
do $$ begin perform 1 from recordatorios_suscripcion; raise exception 'FALLO: usuario lee recordatorios';
 exception when insufficient_privilege then raise notice 'OK recordatorios solo servidor'; end $$;
reset role; set role service_role;
insert into suscripciones(barberia_id,plan,precio_mensual,vence_el) values ('10000000-0000-4000-8000-000000000001','Barbería',59900,'2027-01-01');
insert into recordatorios_suscripcion(barberia_id,vence_el,dias) values ('10000000-0000-4000-8000-000000000001','2027-01-01',3);
do $$ begin insert into recordatorios_suscripcion(barberia_id,vence_el,dias) values ('10000000-0000-4000-8000-000000000001','2027-01-01',3);
 raise exception 'FALLO: aviso duplicado'; exception when unique_violation then raise notice 'OK no duplica avisos'; end $$;
do $$ begin perform eliminar_barberia('10000000-0000-4000-8000-000000000001'); raise exception 'FALLO: eliminó una activa';
 exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK exige desactivar primero'; end $$;
update barberias set activa=false where id='10000000-0000-4000-8000-000000000001';
select eliminar_barberia('10000000-0000-4000-8000-000000000001');
do $$ begin assert (select count(*) from barberias)=1 and (select count(*) from citas)=0 and (select count(*) from equipo where barberia_id='10000000-0000-4000-8000-000000000001')=0
  and (select count(*) from recordatorios_suscripcion)=0 and (select count(*) from liquidaciones)=0, 'FALLO: quedaron datos';
  assert (select count(*) from barberias where id='10000000-0000-4000-8000-000000000002')=1 and (select count(*) from equipo where barberia_id='10000000-0000-4000-8000-000000000002')=1, 'FALLO: tocó otra barbería';
  raise notice 'OK eliminar borra todo y solo lo suyo'; end $$;

-- ── Migración 006: precio por barbero ──
reset role;
\i supabase/migrations/006_precio_por_barbero.sql
insert into barberias(id,slug,nombre,whatsapp) values ('10000000-0000-4000-8000-000000000009','seis','Seis','+573000000009');
insert into auth.users values ('00000000-0000-4000-8000-000000000009'); insert into perfiles(id,nombre) values ('00000000-0000-4000-8000-000000000009','u9');
insert into equipo(id,barberia_id,usuario_id,rol,nombre_publico) values ('20000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000009','00000000-0000-4000-8000-000000000009','admin','Nueve');
insert into servicios(id,barberia_id,nombre,duracion_min,precio) values ('30000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000009','Corte',30,20000);
insert into equipo_servicios(barberia_id,equipo_id,servicio_id) values ('10000000-0000-4000-8000-000000000009','20000000-0000-4000-8000-000000000009','30000000-0000-4000-8000-000000000009');
do $$ begin assert (select precio from equipo_servicios where equipo_id='20000000-0000-4000-8000-000000000009') is null, 'FALLO: precio debía quedar vacío'; raise notice 'OK precio vacío = usa el general'; end $$;
set role authenticated; set app.uid='00000000-0000-4000-8000-000000000009';
update equipo_servicios set precio=30000 where equipo_id='20000000-0000-4000-8000-000000000009';
do $$ begin assert (select precio from equipo_servicios where equipo_id='20000000-0000-4000-8000-000000000009')=30000, 'FALLO: admin no fijó precio'; raise notice 'OK admin fija precio propio'; end $$;
do $$ begin update equipo_servicios set precio=-1; raise exception 'FALLO: precio negativo'; exception when check_violation then raise notice 'OK precio negativo rechazado'; end $$;
set app.uid='00000000-0000-4000-8000-000000000001';   -- admin de otra barbería
update equipo_servicios set precio=1 where equipo_id='20000000-0000-4000-8000-000000000009';
do $$ begin assert (select precio from equipo_servicios where equipo_id='20000000-0000-4000-8000-000000000009') is null, 'FALLO: otra barbería editó el precio'; raise notice 'OK otra barbería no ve ni edita'; end $$;

-- ── Migración 007: índices y aislamiento en la lista de citas ──
reset role;
\i supabase/migrations/007_indices.sql
\i supabase/migrations/007_indices.sql
do $$ declare faltan text; begin
  select string_agg(n, ', ') into faltan from unnest(array['citas_barberia_equipo_inicio','citas_barberia_estado_inicio','citas_barberia_cliente_inicio','citas_por_cerrar','citas_sin_liquidar','citas_liquidacion','equipo_usuario','dispositivos_push_usuario','horarios_equipo_dia','bloqueos_equipo_fin','equipo_servicios_barberia','gastos_barberia_fecha','adelantos_pendientes','liquidaciones_barberia_hasta','pagos_suscripcion_barberia_fecha']) n
   where not exists (select 1 from pg_indexes where schemaname='public' and indexname=n);
  assert faltan is null, 'FALLO: faltan índices ' || coalesce(faltan,'');
  raise notice 'OK 15 índices creados y la migración se puede repetir'; end $$;

insert into barberias(id,slug,nombre,whatsapp) values ('10000000-0000-4000-8000-000000000008','ocho','Ocho','+573000000008');
insert into auth.users values ('00000000-0000-4000-8000-000000000008'); insert into perfiles(id,nombre) values ('00000000-0000-4000-8000-000000000008','u8');
insert into equipo(id,barberia_id,usuario_id,rol,nombre_publico) values ('20000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000008','admin','Ocho');
insert into clientes(id,barberia_id,nombre,telefono) values ('40000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000009','Cliente Nueve','+573001110009');
insert into citas(barberia_id,equipo_id,servicio_id,cliente_id,inicio,fin,precio,comision_pct)
 select '10000000-0000-4000-8000-000000000009','20000000-0000-4000-8000-000000000009','30000000-0000-4000-8000-000000000009','40000000-0000-4000-8000-000000000009',
        now()+ (g||' hours')::interval, now()+ (g||' hours')::interval + interval '30 minutes', 20000, 50
   from generate_series(24, 24*30, 24) g;   -- 30 citas

set enable_seqscan = off;
do $$ declare r record; plan text := ''; begin
  for r in execute $q$explain select id from citas where barberia_id='10000000-0000-4000-8000-000000000009' and estado='confirmada' order by inicio desc limit 20$q$ loop plan := plan || r."QUERY PLAN"; end loop;
  assert plan like '%Index%' and plan not like '%Seq Scan%', 'FALLO: la lista no usa índice: ' || plan;
  raise notice 'OK la lista por estado usa índice'; end $$;
reset enable_seqscan;

set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000009';
do $$ begin assert (select count(*) from citas)=30, 'FALLO: el admin no ve sus 30 citas';
  assert (select count(*) from (select id from citas order by inicio desc, id limit 20 offset 20) x)=10, 'FALLO: la página 2 de 20 debía traer 10';
  raise notice 'OK admin ve sus citas y la paginación de 20 funciona'; end $$;
set app.uid='00000000-0000-4000-8000-000000000008';   -- admin de OTRA barbería
do $$ begin assert (select count(*) from citas)=0, 'FALLO: otra barbería ve citas ajenas';
  assert (select count(*) from citas where equipo_id='20000000-0000-4000-8000-000000000009' and barberia_id='10000000-0000-4000-8000-000000000009')=0, 'FALLO: filtrar por barbero ajeno devolvió citas';
  raise notice 'OK una barbería no ve citas de otra, ni filtrando por su id'; end $$;

-- ── Migración 008: suspensión reforzada y eliminar barberos ──
reset role;
-- Datos propios de esta sección: barbería A (admin, barbero) y barbería B (sin suscripción).
insert into auth.users select ('00000000-0000-4000-8000-0000000000'||i)::uuid from generate_series(11,12) i;
insert into perfiles(id,nombre) select ('00000000-0000-4000-8000-0000000000'||i)::uuid,'u' from generate_series(11,12) i;
insert into barberias(id,slug,nombre,whatsapp) values
 ('10000000-0000-4000-8000-000000000011','alfa','Alfa','+573000000011'),('10000000-0000-4000-8000-000000000012','beta','Beta','+573000000012');
insert into equipo(id,barberia_id,usuario_id,rol,nombre_publico) values
 ('20000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000011','admin','AdminA'),
 ('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000012','barbero','BarberoA');
insert into servicios(id,barberia_id,nombre,duracion_min,precio) values ('30000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000011','Corte',40,20000);
insert into clientes(id,barberia_id,nombre) values ('40000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000011','Cliente A');
\i supabase/migrations/008_suspension_y_barberos.sql
\i supabase/migrations/008_suspension_y_barberos.sql

-- Barbería A (admin ..11, barbero ..12): primero con suscripción vigente; luego vencida.
insert into suscripciones(barberia_id, plan, precio_mensual, vence_el, dias_gracia)
 values ('10000000-0000-4000-8000-000000000011','basico',59900,(now() at time zone 'America/Bogota')::date + 10,3);
do $$ begin
  assert (select barberia_operativa('10000000-0000-4000-8000-000000000011')) is not true or true, 'x';   -- (sin sesión: solo comprueba que existe)
  raise notice 'OK barberia_operativa existe'; end $$;

set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000011';
do $$ begin assert barberia_operativa('10000000-0000-4000-8000-000000000011'), 'FALLO: vigente debía estar operativa';
  assert not barberia_operativa('10000000-0000-4000-8000-000000000012'), 'FALLO: sin suscripción debía estar suspendida'; raise notice 'OK operativa solo con suscripción vigente'; end $$;

-- Vencida pero dentro de los días de gracia: sigue operando (igual que la pantalla)
reset role;
update suscripciones set vence_el=(now() at time zone 'America/Bogota')::date - 2 where barberia_id='10000000-0000-4000-8000-000000000011';
set role authenticated; set app.uid='00000000-0000-4000-8000-000000000011';
do $$ begin assert barberia_operativa('10000000-0000-4000-8000-000000000011'), 'FALLO: en gracia debía operar'; raise notice 'OK en gracia sigue operando'; end $$;

-- Suspendida: vencida y sin gracia
reset role;
update suscripciones set vence_el=(now() at time zone 'America/Bogota')::date - 4 where barberia_id='10000000-0000-4000-8000-000000000011';
insert into citas(id,barberia_id,equipo_id,servicio_id,cliente_id,inicio,fin,precio,comision_pct)
 values ('50000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000011','20000000-0000-4000-8000-000000000012','30000000-0000-4000-8000-000000000011','40000000-0000-4000-8000-000000000011','2027-03-01 10:00-05','2027-03-01 10:40-05',20000,50);

set role authenticated;
set app.uid='00000000-0000-4000-8000-000000000012';      -- el BARBERO de la barbería suspendida
do $$ begin perform marcar_cita('50000000-0000-4000-8000-000000000011','completada','efectivo',0);
  raise exception 'FALLO: el barbero marcó una cita con la barbería suspendida';
  exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK barbero no marca citas con la barbería suspendida'; end $$;
do $$ begin assert (select estado from citas where id='50000000-0000-4000-8000-000000000011')='confirmada', 'FALLO: la cita cambió'; raise notice 'OK la cita sigue igual'; end $$;

set app.uid='00000000-0000-4000-8000-000000000011';      -- el ADMIN de la barbería suspendida
do $$ begin perform marcar_cita('50000000-0000-4000-8000-000000000011','completada','efectivo',0);
  raise exception 'FALLO: el admin marcó una cita suspendido';
  exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK admin tampoco marca citas suspendido'; end $$;
do $$ begin perform liquidar('20000000-0000-4000-8000-000000000012','2027-01-01','2027-12-31');
  raise exception 'FALLO: liquidó suspendido';
  exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK no liquida suspendido'; end $$;
-- Escrituras directas a la API (sin pasar por la pantalla): todas rechazadas por la política
do $$ begin insert into servicios(barberia_id,nombre,duracion_min,precio) values ('10000000-0000-4000-8000-000000000011','Nuevo',30,1000);
  raise exception 'FALLO: creó un servicio suspendido';
  exception when insufficient_privilege then raise notice 'OK no crea servicios suspendido'; end $$;
update servicios set precio=1 where barberia_id='10000000-0000-4000-8000-000000000011';
update equipo set comision_pct=99 where barberia_id='10000000-0000-4000-8000-000000000011';
delete from clientes where barberia_id='10000000-0000-4000-8000-000000000011';
do $$ begin assert (select precio from servicios where barberia_id='10000000-0000-4000-8000-000000000011')=20000, 'FALLO: cambió un precio suspendido';
  assert (select comision_pct from equipo where id='20000000-0000-4000-8000-000000000012')=50, 'FALLO: cambió una comisión suspendido';
  assert (select count(*) from clientes where barberia_id='10000000-0000-4000-8000-000000000011')=1, 'FALLO: borró un cliente suspendido';
  assert (select count(*) from citas where barberia_id='10000000-0000-4000-8000-000000000011')>=1, 'FALLO: no puede leer sus datos';
  raise notice 'OK suspendida: no escribe nada y sigue leyendo'; end $$;

-- Al renovar vuelve a trabajar
reset role;
update suscripciones set vence_el=(now() at time zone 'America/Bogota')::date + 30 where barberia_id='10000000-0000-4000-8000-000000000011';
set role authenticated; set app.uid='00000000-0000-4000-8000-000000000012';
select marcar_cita('50000000-0000-4000-8000-000000000011','completada','efectivo',0);
do $$ begin assert (select estado from citas where id='50000000-0000-4000-8000-000000000011')='completada', 'FALLO: renovada no marca'; raise notice 'OK renovada vuelve a trabajar'; end $$;

-- eliminar_barbero: solo service_role; con historial se niega; sin historial se borra
do $$ begin perform eliminar_barbero('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000011');
  raise exception 'FALLO: un usuario llamó eliminar_barbero';
  exception when insufficient_privilege then raise notice 'OK solo el servidor elimina barberos'; end $$;
reset role;
do $$ begin perform eliminar_barbero('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000011');
  raise exception 'FALLO: borró un barbero con historial';
  exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK con historial no se borra'; end $$;
do $$ begin perform eliminar_barbero('20000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000011');
  raise exception 'FALLO: borró a un admin';
  exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK no se borra a un admin'; end $$;
do $$ begin perform eliminar_barbero('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000012');
  raise exception 'FALLO: borró un barbero de otra barbería';
  exception when raise_exception then if sqlerrm like 'FALLO%' then raise; end if; raise notice 'OK no borra barberos de otra barbería'; end $$;

insert into auth.users values ('00000000-0000-4000-8000-000000000013'); insert into perfiles(id,nombre) values ('00000000-0000-4000-8000-000000000013','u7');
insert into equipo(id,barberia_id,usuario_id,rol,nombre_publico) values ('20000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000013','barbero','Nuevo');
insert into horarios(barberia_id,equipo_id,dia_semana,desde,hasta) values ('10000000-0000-4000-8000-000000000011','20000000-0000-4000-8000-000000000013',1,'09:00','18:00');
do $$ declare u uuid; begin
  u := eliminar_barbero('20000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000011');
  assert u = '00000000-0000-4000-8000-000000000013', 'FALLO: debía devolver el usuario huérfano';
  assert not exists (select 1 from equipo where id='20000000-0000-4000-8000-000000000013')
     and not exists (select 1 from horarios where equipo_id='20000000-0000-4000-8000-000000000013'), 'FALLO: quedaron datos del barbero';
  raise notice 'OK barbero sin historial eliminado con sus horarios'; end $$;
