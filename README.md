# Gestión CDV · Aficionado A

Web de gestión del equipo Aficionado A del Centro Deportivo de Vallecas: plantilla, multas, partidos y estadísticas.

HTML, CSS y JavaScript vanilla, sin compilar y sin npm. Los datos están en Supabase.

## Publicar en GitHub Pages

1. Sube los archivos a la rama `main`.
2. En GitHub: **Settings → Pages → Deploy from a branch → main / (root)**.
3. La web queda en `https://alejandropeq.github.io/gestion-deportiva-cdv/`.

**En cada publicación, cambia `VERSION` en `sw.js`.** Si no, los móviles que ya tengan la app seguirán viendo la versión anterior. Si añades un archivo nuevo, inclúyelo también en la lista `ARCHIVOS`.

## Probar en local

Los módulos no funcionan abriendo `index.html` con doble clic; hace falta un servidor:

```powershell
npx --yes serve .
```

También vale la extensión Live Server de VS Code o el servidor de PyCharm. Se usa la misma base de datos que la web publicada, así que lo que guardes es real.

## Dónde está cada cosa

| Archivo | Contenido |
| --- | --- |
| `js/normativa.js` | Motivos, importes, plazo de pago y recargos |
| `js/config.js` | Conexión con Supabase y mes en que cambia la temporada |
| `supabase/` | SQL de la base de datos y sincronización semanal con la RFFM (ver `supabase/PASOS_SINCRONIZACION.md`) |
| `js/datos.js` | Lectura, escritura, caché local y sesión |
| `js/avisos.js` | Notificaciones push (ver `supabase/PASOS_NOTIFICACIONES.md`) |
| `js/identidad.js` | De qué jugador es cada móvil |
| `js/calculos.js` | Podios, morosos, estadísticas y formaciones |
| `js/formularios.js` | Formularios de jugador, partido, multa y acceso |
| `js/graficos.js` | Gráficos de la ficha del jugador |
| `js/vistas/cromo.js` | Cromo del jugador |
| `js/particulas.js` | Partículas de la portada (WebGL, sin librerías) |
| `js/fluido.js` | Luz animada de la portada y los partidos |
| `js/vistas/` | Una pantalla por archivo |
| `css/app.css` | Colores y estilos |
| `resources/fonts/` | Google Sans y su licencia (OFL) |
| `resources/iconos/` | Iconos de la app |

## Foto de perfil de los gestores

Se activa una sola vez: pega `supabase/07_avatares.sql` en **Supabase → SQL Editor** y pulsa **Run**. Después, cada gestor añade su foto desde el botón de usuario de la cabecera. Las fotos son públicas para quien tenga su enlace, pero cada gestor solo puede cambiar la suya.

## Posiciones y fotos de los jugadores

Se activan una sola vez con `supabase/09_plantilla.sql` (mismo procedimiento). La foto y la posición exacta se ponen al editar cada jugador. Si un jugador no tiene dorsal asignado, la app muestra el que más ha llevado en las actas.

## Reglas que aplica la app

- Una multa está fuera de plazo cuando pasan más de 2 días desde su fecha. El recargo **no es automático**, porque la app no conoce los días de entrenamiento: un editor pulsa "Recargar" una vez en cada sesión.
- Con dos recargos sin pagar, el jugador aparece como no convocable.
- Las deudas se arrastran entre temporadas. Los podios son de la temporada elegida.
- La temporada cambia el 1 de julio.
- Calendario, resultados, clasificación, goleadores y altas de la plantilla llegan solos desde la RFFM cada lunes y domingo. El equipo y el grupo que se siguen están en la tabla `configuracion` de Supabase, no en el código.
- Un resultado con fecha futura (por ejemplo, un rival retirado) no cuenta en el balance hasta que llega su fecha.
- En el campo, `pos_x` va de izquierda a derecha y `pos_y` de la portería rival (0) a la propia (100).
