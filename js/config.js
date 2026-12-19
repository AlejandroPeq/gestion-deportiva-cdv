// Conexión con Supabase. La clave "publishable" es pública por diseño: los
// permisos de escritura los controla la base de datos (RLS + tabla editores).
export const SUPABASE_URL = 'https://xvljdztcblnzybglrvpm.supabase.co';
export const SUPABASE_CLAVE = 'sb_publishable_DqEur7lccbwwQi7-HQi4Yw_a6mKLYJn';
export const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';

// La temporada cambia el 1 de julio.
export const MES_INICIO_TEMPORADA = 7;
