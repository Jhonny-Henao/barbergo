-- BarberGo · precio distinto por barbero. Ejecutar DESPUÉS de 005, una sola vez.
-- Un mismo servicio (ej: "Corte") puede costar distinto según el barbero que lo hace.
-- precio vacío (null) = usa el precio general del servicio. Las citas ya hechas no cambian: guardan su propio precio.
begin;
alter table equipo_servicios add column precio int check (precio >= 0);
commit;
