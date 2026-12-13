-- BarberGo · esquema inicial para Supabase (PostgreSQL 15+)
create extension if not exists btree_gist;

create type rol_equipo   as enum ('admin','barbero');
create type estado_cita  as enum ('confirmada','en_curso','completada','cancelada','no_asistio');
create type metodo_pago  as enum ('efectivo','nequi','daviplata','tarjeta','transferencia');

create table perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  telefono text,
  es_superadmin boolean not null default false
);

create table barberias (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  nombre text not null,
  whatsapp text not null,
  direccion text, ciudad text, logo_url text,
  zona_horaria text not null default 'America/Bogota',
  activa boolean not null default true,
  creada_en timestamptz not null default now()
);

create table equipo (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  usuario_id uuid not null references perfiles(id),
  rol rol_equipo not null default 'barbero',
  atiende_clientes boolean not null default true,
  nombre_publico text not null,
  foto_url text,
  comision_pct numeric(5,2) not null default 50 check (comision_pct between 0 and 100),
  activo boolean not null default true,
  unique (barberia_id, usuario_id),
  unique (barberia_id, id)
);

create table servicios (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  nombre text not null,
  duracion_min int not null check (duracion_min between 5 and 480),
  precio int not null check (precio >= 0),
  activo boolean not null default true,
  unique (barberia_id, id)
);

create table equipo_servicios (
  barberia_id uuid not null,
  equipo_id uuid not null,
  servicio_id uuid not null,
  primary key (equipo_id, servicio_id),
  foreign key (barberia_id, equipo_id) references equipo(barberia_id, id) on delete cascade,
  foreign key (barberia_id, servicio_id) references servicios(barberia_id, id) on delete cascade
);

create table horarios (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null,
  equipo_id uuid not null,
  dia_semana int not null check (dia_semana between 0 and 6),  -- 0 = domingo
  desde time not null,
  hasta time not null check (hasta > desde),
  foreign key (barberia_id, equipo_id) references equipo(barberia_id, id) on delete cascade
);

create table bloqueos (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null,
  equipo_id uuid not null,
  inicio timestamptz not null,
  fin timestamptz not null check (fin > inicio),
  motivo text,
  foreign key (barberia_id, equipo_id) references equipo(barberia_id, id) on delete cascade
);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  nombre text not null,
  telefono text check (telefono ~ '^\+[0-9]{8,15}$'),  -- vacío = cliente sin cita
  notas text,
  acepto_datos_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (barberia_id, telefono),
  unique (barberia_id, id)
);

create table citas (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  equipo_id uuid not null,
  servicio_id uuid not null,
  cliente_id uuid not null,
  inicio timestamptz not null,
  fin timestamptz not null check (fin > inicio),
  estado estado_cita not null default 'confirmada',
  precio int not null check (precio >= 0),          -- copia al reservar
  comision_pct numeric(5,2) not null,               -- copia al reservar
  propina int not null default 0 check (propina >= 0),
  pago metodo_pago,
  origen text not null default 'web' check (origen in ('web','manual','sin_cita')),
  token_gestion uuid not null default gen_random_uuid(),
  liquidacion_id uuid,
  creada_en timestamptz not null default now(),
  foreign key (barberia_id, equipo_id) references equipo(barberia_id, id),
  foreign key (barberia_id, servicio_id) references servicios(barberia_id, id),
  foreign key (barberia_id, cliente_id) references clientes(barberia_id, id),
  -- imposible agendar dos citas cruzadas al mismo barbero
  constraint sin_cruces exclude using gist
    (equipo_id with =, tstzrange(inicio, fin) with &&)
    where (estado in ('confirmada','en_curso','completada'))
);
create index on citas (barberia_id, inicio);
create index on citas (equipo_id, inicio);

create table liquidaciones (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null,
  equipo_id uuid not null,
  desde date not null, hasta date not null check (hasta >= desde),
  total int not null,
  pagada_en timestamptz,
  foreign key (barberia_id, equipo_id) references equipo(barberia_id, id)
);
alter table citas add foreign key (liquidacion_id) references liquidaciones(id);

create table adelantos (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null,
  equipo_id uuid not null,
  monto int not null check (monto > 0),
  fecha date not null default current_date,
  motivo text,
  liquidacion_id uuid references liquidaciones(id),
  foreign key (barberia_id, equipo_id) references equipo(barberia_id, id)
);

create table gastos (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  categoria text not null,
  monto int not null check (monto > 0),
  fecha date not null default current_date
);

create table suscripciones (
  barberia_id uuid primary key references barberias(id),
  plan text not null,
  precio_mensual int not null,
  vence_el date not null,
  dias_gracia int not null default 3
);

create table pagos_suscripcion (
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  monto int not null,
  meses int not null default 1 check (meses > 0),
  metodo metodo_pago not null,
  referencia text,
  registrado_por uuid references perfiles(id),
  fecha timestamptz not null default now()
);

create table dispositivos_push (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references perfiles(id) on delete cascade,
  endpoint text not null unique,
  claves jsonb not null
);

create table mensajes_salientes (   -- cola de WhatsApp / push / correo
  id uuid primary key default gen_random_uuid(),
  barberia_id uuid not null references barberias(id),
  cita_id uuid references citas(id) on delete cascade,
  canal text not null check (canal in ('whatsapp','push','correo')),
  destino text not null,
  plantilla text not null,
  datos jsonb not null default '{}',
  enviar_en timestamptz not null default now(),
  enviado_en timestamptz,
  intentos int not null default 0
);

-- ───────── Seguridad por filas (RLS) ─────────
create function es_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select es_superadmin from perfiles where id = auth.uid()), false) $$;

create function es_admin(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_superadmin() or exists (select 1 from equipo
    where barberia_id = b and usuario_id = auth.uid() and rol = 'admin' and activo) $$;

create function mi_equipo_id(b uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select id from equipo where barberia_id = b and usuario_id = auth.uid() and activo $$;

do $$ declare t text; begin
  foreach t in array array['perfiles','barberias','equipo','servicios','equipo_servicios',
    'horarios','bloqueos','clientes','citas','liquidaciones','adelantos','gastos',
    'suscripciones','pagos_suscripcion','dispositivos_push','mensajes_salientes']
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;

create policy ver_perfil on perfiles for select to authenticated using (id = auth.uid() or es_superadmin());

create policy ver_barberia on barberias for select to authenticated
  using (es_superadmin() or mi_equipo_id(id) is not null);
create policy crear_barberia on barberias for all to authenticated
  using (es_superadmin()) with check (es_superadmin());

create policy ver_equipo on equipo for select to authenticated
  using (es_admin(barberia_id) or usuario_id = auth.uid());
create policy admin_equipo on equipo for all to authenticated
  using (es_admin(barberia_id)) with check (es_admin(barberia_id));

do $$ declare t text; begin
  foreach t in array array['servicios','equipo_servicios'] loop
    execute format('create policy ver on %I for select to authenticated
      using (es_admin(barberia_id) or mi_equipo_id(barberia_id) is not null)', t);
    execute format('create policy admin on %I for all to authenticated
      using (es_admin(barberia_id)) with check (es_admin(barberia_id))', t);
  end loop;
  foreach t in array array['horarios','bloqueos'] loop
    execute format('create policy propio_o_admin on %I for all to authenticated
      using (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id))
      with check (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id))', t);
  end loop;
  foreach t in array array['liquidaciones','adelantos'] loop
    execute format('create policy ver on %I for select to authenticated
      using (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id))', t);
    execute format('create policy admin on %I for all to authenticated
      using (es_admin(barberia_id)) with check (es_admin(barberia_id))', t);
  end loop;
end $$;

create policy admin on gastos for all to authenticated
  using (es_admin(barberia_id)) with check (es_admin(barberia_id));

-- El barbero crea clientes sin cita a través del servidor (API), no directo en la tabla.
-- El barbero solo ve SUS citas y SUS clientes. Cambia estados con la función marcar_cita.
create policy ver_citas on citas for select to authenticated
  using (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id));
-- Las citas no se borran: se cancelan.
create policy crear_citas on citas for insert to authenticated with check (es_admin(barberia_id));
create policy editar_citas on citas for update to authenticated
  using (es_admin(barberia_id) and liquidacion_id is null) with check (es_admin(barberia_id));

create policy ver_clientes on clientes for select to authenticated
  using (es_admin(barberia_id) or exists (select 1 from citas c
    where c.cliente_id = clientes.id and c.equipo_id = mi_equipo_id(clientes.barberia_id)));
create policy admin_clientes on clientes for all to authenticated
  using (es_admin(barberia_id)) with check (es_admin(barberia_id));

create policy ver_susc on suscripciones for select to authenticated using (es_admin(barberia_id));
create policy super_susc on suscripciones for all to authenticated
  using (es_superadmin()) with check (es_superadmin());
create policy ver_pagos on pagos_suscripcion for select to authenticated using (es_admin(barberia_id));
create policy super_pagos on pagos_suscripcion for all to authenticated
  using (es_superadmin()) with check (es_superadmin());

create policy propio on dispositivos_push for all to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
-- mensajes_salientes: sin políticas = solo el servidor (service_role).

create function marcar_cita(p_cita uuid, p_estado estado_cita,
  p_pago metodo_pago default null, p_propina int default 0)
returns void language plpgsql security definer set search_path = public as $$
begin
  update citas set estado = p_estado, pago = p_pago, propina = p_propina
   where id = p_cita and liquidacion_id is null
     and (es_admin(barberia_id) or equipo_id = mi_equipo_id(barberia_id));
  if not found then raise exception 'No autorizado o cita ya liquidada'; end if;
end $$;
revoke execute on function marcar_cita from public;
grant execute on function marcar_cita to authenticated;

-- Permisos de la API (RLS decide qué filas ve cada quien). El visitante anónimo no lee nada.
grant usage on schema public to authenticated, service_role;
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke execute on function marcar_cita from anon;
