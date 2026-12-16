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
