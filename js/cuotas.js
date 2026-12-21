// Cuotas: lo que se puede ajustar sin tocar el resto del código.
// Las tablas están en supabase/1_base_de_datos.sql y la pantalla en js/vistas/cuotas.js.

/** Lo que se propone al crear una cuota. `concepto` recibe el mes en minúsculas. */
export const CUOTA = { concepto: mes => `Cuota de ${mes}`, importe: 20 };
