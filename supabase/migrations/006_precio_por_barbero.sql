-- BarberGo · precio distinto por barbero. Ejecutar DESPUÉS de 005. Se puede ejecutar más de una vez sin problema.
-- Un mismo servicio (ej: "Corte") puede costar distinto según el barbero que lo hace.
-- precio vacío (null) = usa el precio general del servicio. Las citas ya hechas no cambian: guardan su propio precio.
begin;
alter table equipo_servicios add column if not exists precio int check (precio >= 0);
commit;
