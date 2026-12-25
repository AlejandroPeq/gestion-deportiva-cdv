// Formularios de alta y edición. Se cargan solo cuando se usan.
import { abrirAvisos, avisosActivos } from './avisos.js';
import { estado, config, persona, guardar, eliminar, entrar, salir, cambiarClave, fotoPerfil, guardarFoto, quitarFoto, fotoJugador, miFotoJugador, borrarFotoJugador, fotoTecnico, hayConvocatoria, borrarConvocatoria, eliminarPartido, sePuedeCorregir, esSuperusuario, refrescar } from './datos.js';
import { POSICION, DEMARCACION, dorsalesActas, porFecha, temporadaDe, bloquea, MOTIVOS_BAJA, ROLES_TECNICO, CARGO, funcionTecnico, pesoTecnico, esPropio, sinHora } from './calculos.js';
import { NORMATIVA, CONTEXTOS, DEPORTIVAS, MAX_RECARGOS, textoMotivo } from './normativa.js';
import { html, plantilla, icono, imgFoto, avatar, marcaDe, hoja, conVolver, confirmar, mensaje, alias, aFecha, diaISO, dia, diaLargo, hora, euros, plural, traer, paraCampo, sinTildes } from './ui.js';
import { CLUB, CAMPO_PARTIDO, CORREGIR_PARTIDO, GESTORES, HORARIO_RFFM, RECORTE, TIEMPO, VERSION_APP, WRAPPED } from './config.js';
import { prepararFoto } from './recortes.js';
import { tiempoLeido } from './tiempo.js';
import { verNovedades } from './actualizar.js';
import { campoPersona, montarCampoPersona } from './personas.js';
import { miJugador, miTecnico, miPersona, porCuenta, cuentaSinNombre, unido, elegirJugador, verMoviles } from './identidad.js';
import { activosOcultos, sePuedenOcultar, ocultarActivos } from './activos.js';
import { campoFecha, campoHora, fijarFecha, montarFechas } from './fecha.js';
import { nombreEquipo, destino, capitalizar } from './vistas/comunes.js';
import { CAMPOS } from './campos.js';
import { resumenCuenta } from './disponibilidad.js';
import { pendientes } from './pendientes.js';
import { ponerNumero } from './menu.js';
import { hayCuotas, resumenCuotas } from './cuotas/calculos.js';
import { hayRopa, equipado } from './ropa/calculos.js';
import { filaMiCumple, formMiCumple } from './cumples.js';
import { vistaPrevia } from './wrapped.js';

const opciones = (lista, actual) => lista.map(([v, t]) => html`<option value="${v}" ${v === actual && 'selected'}>${t}</option>`);
const campo = (texto, control, clase = '') => html`<label class="campo ${clase}"><span>${texto}</span>${control}</label>`;
const radios = (nombre, texto, lista, actual) => html`<fieldset class="campo"><legend>${texto}</legend><div class="segmentos">${lista.map(([v, t]) =>
  html`<label><input type="radio" name="${nombre}" value="${v}" ${v === actual && 'checked'}><span>${t}</span></label>`)}</div></fieldset>`;
const interruptor = (nombre, texto, activo) => html`<label class="interruptor"><span>${texto}</span><input type="checkbox" role="switch" name="${nombre}" ${activo && 'checked'}></label>`;
const texto = v => v?.trim() || null;
const numero = v => (v === '' || v == null ? null : Number(v));

const botonEliminar = html`<button type="button" class="boton discreto-peligro" data-eliminar>Eliminar</button>`;
function montarEliminar(form, cerrar, { tabla, id, titulo, aviso, hecho }) {
  form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
    if (!await confirmar({ titulo, texto: aviso, boton: 'Eliminar' })) return;
    try { await eliminar(tabla, id); cerrar(); hecho?.(); mensaje('Eliminado'); }
    catch (e) { mensaje(e.message, { error: true }); form.querySelector('.error-formulario').textContent = e.message; form.querySelector('.error-formulario').hidden = false; }
  });
}

// ---- Jugador ----------------------------------------------------------------
/** De la plantilla, juvenil sin ficha o ya fuera del equipo. */
const situacion = j => (j?.juvenil ? 'JUVENIL' : !j || j.activo ? 'PLANTILLA' : 'FUERA');
export function formJugador(j) {
  const nuevo = !j;
  let foto; // undefined: no se toca; null: quitarla; Blob: la nueva
  hoja({
    titulo: nuevo ? 'Nuevo jugador' : 'Editar jugador',
    extra: j && botonEliminar,
    cuerpo: html`
      <div class="foto-jugador"><span class="foto-jugador-marco" data-vista-foto></span><div>
        <label class="boton ancho elegir-foto"><span data-texto-foto></span><input class="oculto" type="file" accept="image/*" data-foto></label>
        <button type="button" class="boton discreto-peligro" data-sin-foto hidden>Quitar foto</button>
        <small>${RECORTE.consejo}</small></div></div>
      ${campo('Nombre y apellidos', html`<input name="nombre" required maxlength="80" autocomplete="off" value="${j?.nombre}">`)}
      <div class="fila-campos">
        ${campo('Apodo', html`<input name="apodo" maxlength="30" autocomplete="off" value="${j?.apodo}">`)}
        ${campo('Dorsal', html`<input name="dorsal" type="number" inputmode="numeric" min="1" max="99" placeholder="${j && dorsalesActas(estado).get(j.id)}" value="${j?.dorsal}">`)}
      </div>
      ${campoPosicion(j)}
      ${campoFecha({ nombre: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', valor: j?.fecha_nacimiento ?? '', max: diaISO(), requerido: false })}
      ${radios('situacion', 'Situación', [['PLANTILLA', 'Plantilla'], ['JUVENIL', 'Juvenil'], ...(j ? [['FUERA', 'Ya no está']] : [])], situacion(j))}
        <p class="nota">Un juvenil sin ficha conserva sus partidos, pero no cuenta para cuotas, multas, disponibilidad ni avisos. Al marcarlo se le quitan las cuotas sin pagar.</p>`,
    alMontar(form, { cerrar, fallo }) {
      montarPosicion(form);
      montarFechas(form);
      montarFoto(form, fallo, j?.foto_url, f => { foto = f; });
      if (j) montarEliminar(form, cerrar, {
      tabla: 'jugadores', id: j.id, titulo: `Eliminar a ${alias(j)}`,
      aviso: 'Se borrará su ficha y no se puede deshacer. Si ha dejado el equipo, es mejor quitarle de la plantilla.',
      hecho() {
        location.hash = '#/plantilla';
        if (j.foto_url) borrarFotoJugador(j).catch(e => mensaje(`Jugador eliminado, pero su foto no: ${e.message}`, { error: true }));
      },
      });
    },
    async alEnviar(d) {
      const nombre = texto(d.get('nombre'));
      if (!nombre) throw new Error('Escribe el nombre del jugador.');
      const fila = await guardar('jugadores', {
        id: j?.id, nombre, apodo: texto(d.get('apodo')), dorsal: numero(d.get('dorsal')), ...posicionElegida(d, j),
        fecha_nacimiento: d.get('fecha_nacimiento') || null,
        activo: d.get('situacion') === 'PLANTILLA', juvenil: d.get('situacion') === 'JUVENIL',
      });
      if (fila.juvenil) refrescar(); // la base de datos le ha quitado las cuotas sin pagar
      j = fila; // si falla la foto y se reintenta, no se crea dos veces
      if (foto !== undefined) await fotoJugador(fila.id, foto);
      mensaje(nuevo ? 'Jugador añadido' : 'Jugador actualizado');
    },
  });
}

// ---- Cuerpo técnico -----------------------------------------------------------
// Nombre, cargo y partidos vienen de la RFFM y no se tocan; el club pone el
// resto, que la sincronización respeta.
export function formTecnico(m) {
  let foto; // undefined: no se toca; null: quitarla; Blob: la nueva
  const rffm = m.funcion ?? CARGO[m.cargo];
  hoja({
    titulo: 'Editar cuerpo técnico',
    cuerpo: html`
      <div class="foto-jugador"><span class="foto-jugador-marco" data-vista-foto></span><div>
        <label class="boton ancho elegir-foto"><span data-texto-foto></span><input class="oculto" type="file" accept="image/*" data-foto></label>
        <button type="button" class="boton discreto-peligro" data-sin-foto hidden>Quitar foto</button>
        <small>${RECORTE.consejo}</small></div></div>
      <p class="tec-rffm"><small>Nombre en la RFFM</small><strong>${m.nombre}</strong></p>
      ${campo('Nombre a mostrar', html`<input name="apodo" maxlength="30" autocomplete="off" placeholder="Como en la RFFM" value="${m.apodo}">`)}
      ${campo('Rol en el equipo', html`<select name="funcion_manual"><option value="">Según la RFFM: ${rffm}</option>${opciones(ROLES_TECNICO.map(r => [r, r]), m.funcion_manual)}</select>`)}
      ${interruptor('activo', 'Sigue en el equipo', m.activo)}`,
    alMontar(form, { fallo }) { montarFoto(form, fallo, m.foto_url, f => { foto = f; }); },
    async alEnviar(d) {
      await guardar('cuerpo_tecnico', { id: m.id, apodo: texto(d.get('apodo')), funcion_manual: d.get('funcion_manual') || null, activo: d.has('activo') });
      if (foto !== undefined) await fotoTecnico(m.id, foto);
      mensaje('Cuerpo técnico actualizado');
    },
  });
}

// ---- Posición: se elige tocando el campo ---------------------------------------
const campoPosicion = j => html`<fieldset class="campo posiciones"><legend>Posición</legend>
      <div class="posiciones-campo"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50h100M50 62a14 12 0 1 0 0-24 14 12 0 0 0 0 24zM24 0v15h52V0M24 100V85h52v15"/></svg>
        ${Object.entries(DEMARCACION).map(([v, [t, linea, x, y]]) => html`<label class="p-${linea}" style="left:${x}%;top:${y}%"><input type="radio" name="posicion_detalle" value="${v}" aria-label="${t}" data-texto="${t}" ${v === j?.posicion_detalle && 'checked'}><span aria-hidden="true">${v}</span></label>`)}</div>
      <p class="posiciones-pie"><output>${DEMARCACION[j?.posicion_detalle]?.[0] ?? (j?.posicion ? `${POSICION[j.posicion]}, sin concretar` : 'Toca una posición')}</output>
        <label><input type="radio" name="posicion_detalle" value="" data-texto="Sin definir"><span>Sin definir</span></label></p></fieldset>`;
function montarPosicion(form) {
  form.querySelector('.posiciones')?.addEventListener('change', e => { form.querySelector('.posiciones output').textContent = e.target.dataset.texto; });
}
function posicionElegida(d, j) {
  const v = d.get('posicion_detalle');
  if (v === null) return { posicion: j?.posicion ?? null }; // no ha tocado nada
  return { posicion_detalle: v || null, posicion: DEMARCACION[v]?.[1] ?? null };
}

/** Foto del formulario: se elige, se encuadra y se sube al guardar. `alCambiar(Blob | null)`. */
function montarFoto(form, fallo, actual, alCambiar) {
  const vista = form.querySelector('[data-vista-foto]'), quitar = form.querySelector('[data-sin-foto]');
  const ver = url => {
    vista.innerHTML = url ? imgFoto(url, { alt: 'Foto del jugador', perezosa: false }) : icono('camara');
    form.querySelector('[data-texto-foto]').textContent = url ? 'Cambiar foto' : 'Subir foto';
    quitar.hidden = !url;
  };
  ver(actual);
  quitar.addEventListener('click', () => { ver(''); alCambiar(null); });
  form.querySelector('[data-foto]').addEventListener('change', async e => {
    const [fichero] = e.target.files;
    e.target.value = '';
    if (!fichero) return;
    try {
      const imagen = await leerImagen(fichero);
      encuadrar(imagen, {
        titulo: 'Foto del cromo', boton: 'Usar esta foto', ancho: 560, alto: 640,
        alEnviar(blob) { const url = URL.createObjectURL(blob); prepararFoto(url, blob); ver(url); alCambiar(blob); },
      });
    } catch (err) { fallo(err.message); }
  });
}

// ---- Partido ----------------------------------------------------------------
// Los de liga llegan de la RFFM: en formPartido se pone la hora y el lugar de la convocatoria y, en formPartidoLiga, se
// corrigen la fecha, el campo y su dirección.
// Los amistosos y los de copa se crean y se editan en formPartidoPropio.
/** Pregunta y elimina la convocatoria entera. `antes` se llama justo antes de borrar. Devuelve si se ha eliminado. */
export async function eliminarConvocatoria(p, antes) {
  const n = estado.participaciones.filter(x => x.partido_id === p.id).length;
  if (!await confirmar({
    titulo: 'Eliminar la convocatoria', boton: 'Eliminar',
    texto: `Se borrará ${n ? `la lista de ${plural(n, 'convocado')}, con el once si ya estaba preparado, y ` : ''}la hora, el lugar y la indumentaria.${p.convocatoria_publicada_at ? ' El equipo dejará de verla y no le llegará ningún aviso.' : ''} No se puede deshacer. El partido sigue en el calendario.`,
  })) return false;
  antes?.();
  await borrarConvocatoria(p);
  mensaje('Convocatoria eliminada');
  return true;
}
export function formPartido(p, antesDeEliminar) {
  hoja({
    titulo: 'Hora y lugar de la convocatoria',
    boton: 'Guardar',
    extra: hayConvocatoria(p) && html`<button type="button" class="boton discreto-peligro" data-eliminar>Eliminar convocatoria</button>`,
    cuerpo: html`<p>${p.local_visitante === 'LOCAL' ? `${CLUB.siglas} - ${nombreEquipo(p.rival)}` : `${nombreEquipo(p.rival)} - ${CLUB.siglas}`} · ${dia(p.fecha)}, ${hora(p.fecha)}</p>
      ${campoHora({ nombre: 'hora_convocatoria', etiqueta: 'Hora', valor: p.hora_convocatoria?.slice(0, 5) ?? '', requerido: false })}
      ${campo('Lugar', html`<input name="lugar_convocatoria" maxlength="120" autocomplete="off" placeholder="En el campo" value="${p.lugar_convocatoria}">`)}
      ${!esPropio(p) && html`<p class="cita-nota">La fecha y el campo del partido se cambian desde el partido, en «Editar».</p>`}`,
    alMontar(form, { cerrar, fallo }) {
      montarFechas(form);
      form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
        try { if (await eliminarConvocatoria(p, antesDeEliminar)) cerrar(); } catch (e) { fallo(e.message); }
      });
    },
    async alEnviar(d) {
      await guardar('partidos', { id: p.id, hora_convocatoria: d.get('hora_convocatoria') || null, lugar_convocatoria: texto(d.get('lugar_convocatoria')) });
      mensaje('Hora y lugar guardados');
    },
  });
}

// Campos que ya conoce la app: elegir uno de ellos da también la ruta para llegar.
function camposConocidos() {
  const lista = CAMPOS.map(c => ({ nombre: c.campo, rffm: c.rffm ?? null }));
  estado.campos.forEach(c => { if (!lista.some(x => x.rffm === c.rffm_codigo)) lista.push({ nombre: capitalizar(c.nombre), rffm: c.rffm_codigo }); });
  return lista;
}
/**
 * Corrige un partido de liga: fecha y hora, campo y dirección. Se guarda aparte de lo que dice la RFFM (columnas _manual),
 * así que la sincronización no lo pisa. Lo que queda igual que en la RFFM no se guarda, y vuelve a mandar ella.
 */
export function formPartidoLiga(p) {
  if (!sePuedeCorregir()) return mensaje('Para editar los partidos de liga falta poner al día la base de datos.', { error: true });
  const T = CORREGIR_PARTIDO, jugado = p.estado === 'JUGADO', igual = (a, b) => sinTildes(a ?? '').trim() === sinTildes(b ?? '').trim();
  const oficial = { ...p, campo_manual: null, direccion_manual: null }, suyo = destino(oficial).nombre;
  const otroCampo = v => (texto(v) && !igual(v, suyo) ? texto(v) : null);
  /** La dirección que sale sola con ese campo. */
  const direccionDe = v => destino({ ...oficial, campo_manual: otroCampo(v) }).direccion;
  const fechaRffm = p.fecha_rffm ?? (p.fecha_manual ? null : p.fecha), corregido = !!(p.campo_manual || p.direccion_manual || p.fecha_manual);
  const marcas = Object.fromEntries(estado.partidos.filter(x => x.id !== p.id).map(x => [diaISO(aFecha(x.fecha)), `Partido: ${nombreEquipo(x.rival)}`]));
  const campoAhora = p.campo_manual ?? suyo;
  hoja({
    titulo: 'Editar partido',
    boton: 'Guardar',
    extra: corregido && html`<button type="button" class="boton" data-oficial>Datos de la RFFM</button>`,
    cuerpo: html`<p class="cita-nota">${T.nota}</p>
      ${!jugado && html`${campoFecha({ nombre: 'fecha', etiqueta: 'Fecha y hora', valor: paraCampo(p.fecha), hora: true, marcas })}
        <p class="cita-nota">${p.fecha_manual && fechaRffm ? `En la RFFM: ${diaLargo(fechaRffm)}, ${sinHora({ fecha: fechaRffm }) ? 'sin hora' : hora(fechaRffm)}. ` : ''}${T.fecha}</p>`}
      ${campo('Campo', html`<input name="campo" maxlength="200" autocomplete="off" list="campos-conocidos" aria-describedby="nota-campo" placeholder="${suyo}" value="${campoAhora}">`)}
      <p class="cita-nota" id="nota-campo">${T.campo}</p>
      <datalist id="campos-conocidos">${camposConocidos().map(c => html`<option value="${c.nombre}"></option>`)}</datalist>
      ${campo('Dirección o enlace de Google Maps', html`<input name="direccion" maxlength="500" autocomplete="off" aria-describedby="nota-direccion" value="${p.direccion_manual ?? direccionDe(campoAhora)}">`)}
      <p class="cita-nota" id="nota-direccion">${T.direccion}</p>`,
    alMontar(form) {
      const c = form.elements;
      let sola = direccionDe(campoAhora);
      montarFechas(form);
      // Al cambiar de campo, la dirección va detrás, salvo que se haya escrito otra.
      c.campo.addEventListener('change', () => {
        const nueva = direccionDe(c.campo.value);
        if (igual(c.direccion.value, sola)) c.direccion.value = nueva;
        sola = nueva;
      });
      form.querySelector('[data-oficial]')?.addEventListener('click', () => {
        if (c.fecha && fechaRffm) fijarFecha(c.fecha, paraCampo(fechaRffm));
        c.campo.value = suyo;
        c.direccion.value = sola = direccionDe(suyo);
        mensaje('Toca Guardar para confirmarlo.');
      });
    },
    async alEnviar(d) {
      const campo_manual = otroCampo(d.get('campo')), escrita = texto(d.get('direccion'));
      if (/https?:\/\//i.test(campo_manual ?? '')) throw new Error('El enlace va en la dirección. En el campo, escribe su nombre.');
      if (/http:\/\//i.test(escrita ?? '')) throw new Error('El enlace tiene que empezar por https://');
      const cambios = { campo_manual, direccion_manual: escrita && !igual(escrita, direccionDe(campo_manual)) ? escrita : null };
      if (!jugado) {
        if (!d.get('fecha')) throw new Error('Pon la fecha del partido.');
        const f = new Date(d.get('fecha')), oficialYa = fechaRffm && +aFecha(fechaRffm) === +f;
        Object.assign(cambios, { fecha: f.toISOString(), fecha_manual: oficialYa ? null : f.toISOString(), fecha_rffm: fechaRffm });
      }
      const antes = destino(p), fila = await guardar('partidos', { id: p.id, ...cambios }), ahora = destino(fila);
      const seNota = +aFecha(fila.fecha) !== +aFecha(p.fecha) || ahora.nombre !== antes.nombre || ahora.ruta !== antes.ruta;
      mensaje(seNota && !jugado && p.convocatoria_publicada_at ? T.publicada : 'Partido actualizado');
    },
  });
}

/** El campo tal como se escribió, con su enlace si lo lleva: así no se pierde al editar. */
const campoEscrito = p => (esPropio(p) && p.rffm_campo == null ? p.campo ?? '' : destino(p).nombre);
/** Crea o edita un partido que no viene de la RFFM (amistoso o copa). La sincronización solo toca los de liga. */
export function formPartidoPropio(p) {
  const conocidos = camposConocidos();
  const deCasa = estado.partidos.filter(x => x.local_visitante === 'LOCAL' && (x.campo || x.rffm_campo)).sort(porFecha);
  const enCasa = deCasa.length ? campoEscrito(deCasa.findLast(x => !esPropio(x)) ?? deCasa.at(-1)) : '';
  const marcas = Object.fromEntries(estado.partidos.filter(x => x.id !== p?.id).map(x => [diaISO(aFecha(x.fecha)), `Partido: ${nombreEquipo(x.rival)}`]));
  const empezado = v => !!v && new Date(v) <= Date.now();
  const situacion = p && !(p.estado === 'PROGRAMADO' && aFecha(p.fecha) <= Date.now()) ? p.estado : p ? 'JUGADO' : 'PROGRAMADO';
  hoja({
    titulo: p ? 'Editar partido' : 'Nuevo partido',
    boton: p ? 'Guardar' : 'Crear partido',
    extra: p && botonEliminar,
    cuerpo: html`
      ${!p && html`<p class="cita-nota">Para amistosos y otros partidos que no están en la RFFM. Los de liga llegan solos.</p>`}
      ${radios('competicion', 'Tipo de partido', [['AMISTOSO', 'Amistoso'], ['COPA', 'Copa']], p?.competicion ?? 'AMISTOSO')}
      ${campo('Rival', html`<input name="rival" required maxlength="80" autocomplete="off" value="${p?.rival}">`)}
      ${campoFecha({ nombre: 'fecha', etiqueta: 'Fecha y hora', valor: p ? paraCampo(p.fecha) : '', hora: true, marcas })}
      ${radios('local_visitante', 'Dónde se juega', [['LOCAL', 'En casa'], ['VISITANTE', 'Fuera']], p?.local_visitante ?? 'LOCAL')}
      ${campo('Campo', html`<input name="campo" maxlength="500" autocomplete="off" list="campos-conocidos" placeholder="${CAMPO_PARTIDO.ejemplo}" aria-describedby="nota-campo" value="${p ? campoEscrito(p) : enCasa}">`)}
      <p class="cita-nota" id="nota-campo">${CAMPO_PARTIDO.nota}</p>
      <datalist id="campos-conocidos">${conocidos.map(c => html`<option value="${c.nombre}"></option>`)}</datalist>
      <div data-situacion>${radios('estado', 'Estado', [['PROGRAMADO', 'Por jugar'], ['JUGADO', 'Jugado'], ['APLAZADO', 'Aplazado']], situacion)}</div>
      <div class="fila-campos" data-resultado>
        ${campo(`Goles ${CLUB.siglas}`, html`<input name="goles_favor" type="number" inputmode="numeric" min="0" max="99" required value="${p?.goles_favor}">`)}
        ${campo('Goles rival', html`<input name="goles_contra" type="number" inputmode="numeric" min="0" max="99" required value="${p?.goles_contra}">`)}
      </div>`,
    alMontar(form, { cerrar, fallo }) {
      const c = form.elements;
      const ver = () => {
        const jugado = c.estado.value === 'JUGADO';
        form.querySelector('[data-situacion]').hidden = !p && !empezado(c.fecha.value); // uno nuevo por jugar no tiene más estados
        form.querySelector('[data-resultado]').hidden = !jugado;
        c.goles_favor.disabled = c.goles_contra.disabled = !jugado;
      };
      form.addEventListener('change', e => {
        if (e.target.name === 'fecha' && !p) c.estado.value = empezado(c.fecha.value) ? 'JUGADO' : 'PROGRAMADO';
        if (e.target.name === 'local_visitante') { // el campo propio se pone y se quita solo
          if (e.target.value === 'LOCAL' && !c.campo.value.trim()) c.campo.value = enCasa;
          else if (e.target.value === 'VISITANTE' && c.campo.value === enCasa) c.campo.value = '';
        }
        ver();
      });
      montarFechas(form);
      ver();
      form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
        const multas = estado.sanciones.filter(s => s.partido_id === p.id).length;
        if (!await confirmar({
          titulo: 'Eliminar partido', boton: 'Eliminar',
          texto: `Se borrará el partido contra ${nombreEquipo(p.rival)} con su convocatoria, su alineación y sus datos.${multas ? ` ${multas === 1 ? 'Su multa se conserva' : `Sus ${multas} multas se conservan`}, sin partido asociado.` : ''} No se puede deshacer.`,
        })) return;
        try { await eliminarPartido(p); cerrar(); location.hash = '#/partidos'; mensaje('Partido eliminado'); } catch (e) { fallo(e.message); }
      });
    },
    async alEnviar(d) {
      const rival = texto(d.get('rival')), lugar = texto(d.get('campo')), jugado = d.get('estado') === 'JUGADO';
      if (!rival) throw new Error('Escribe el nombre del rival.');
      if (/http:\/\//i.test(lugar ?? '')) throw new Error('El enlace del campo tiene que empezar por https://');
      if (!d.get('fecha')) throw new Error('Pon la fecha y la hora del partido.');
      if (jugado && !empezado(d.get('fecha'))) throw new Error('Ese día aún no ha llegado: no puede estar jugado.');
      const fecha = new Date(d.get('fecha')), temporada = temporadaDe(diaISO(fecha));
      const conocido = lugar && conocidos.find(c => sinTildes(c.nombre) === sinTildes(lugar));
      const fila = await guardar('partidos', {
        id: p?.id, rival, fecha: fecha.toISOString(), temporada, jornada: null, competicion: d.get('competicion'), local_visitante: d.get('local_visitante'),
        campo: lugar, estado: d.get('estado'), goles_favor: jugado ? numero(d.get('goles_favor')) : null, goles_contra: jugado ? numero(d.get('goles_contra')) : null,
        rffm_campo: estado.campos.find(c => c.rffm_codigo === conocido?.rffm)?.rffm_codigo ?? null,
      });
      mensaje(p ? 'Partido actualizado' : `Partido creado${temporada === estado.temporada ? '' : ` en la temporada ${temporada}`}`);
      if (!p) location.hash = `#/partido/${fila.id}`;
    },
  });
}

// ---- Multa ------------------------------------------------------------------
const nombrePartido = p => `${dia(p.fecha)} · ${p.local_visitante === 'LOCAL' ? `${CLUB.siglas} - ${p.rival}` : `${p.rival} - ${CLUB.siglas}`}`;

export function formMulta(s, previo = {}) {
  const jugadores = estado.jugadores.filter(j => j.activo || j.id === s?.jugador_id || j.id === previo.jugador_id);
  if (!jugadores.length) return mensaje('Añade primero algún jugador a la plantilla.', { error: true });
  // El cuerpo técnico también paga multas: van como "t<id>".
  const tecnicos = estado.cuerpo_tecnico.filter(t => t.activo !== false || t.id === s?.tecnico_id).sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden);
  const deQuien = x => (x?.tecnico_id != null ? `t${x.tecnico_id}` : x?.jugador_id ?? '');
  const partidos = [...estado.partidos].sort(porFecha).reverse();
  const ultimo = partidos.find(p => aFecha(p.fecha) <= Date.now());
  const ini = s ?? {
    jugador_id: previo.jugador_id, partido_id: previo.partido_id ?? null, fecha: previo.fecha ?? diaISO(),
    contexto: previo.partido_id ? 'PARTIDO' : 'ENTRENAMIENTO', recargos: 0, sancion_deportiva: 'NINGUNA', pagada: false,
  };
  if (!s && previo.partido_id) ini.fecha = diaISO(aFecha(partidos.find(p => p.id === previo.partido_id).fecha));

  hoja({
    titulo: s ? 'Editar multa' : 'Nueva multa',
    boton: s ? 'Guardar' : 'Poner multa',
    extra: s && botonEliminar,
    cuerpo: html`
      ${campoPersona('multado', tecnicos.length ? 'Quién' : 'Jugador', deQuien(ini))}
      ${radios('contexto', 'Dónde ha sido', Object.entries(CONTEXTOS), ini.contexto)}
      ${campo('Motivo', html`<select name="motivo" required></select>`)}
      <div data-partido>${campo('Partido', html`<select name="partido_id"><option value="">Sin asociar</option>${opciones(partidos.map(p => [p.id, nombrePartido(p)]), ini.partido_id)}</select>`)}</div>
      ${campoFecha({ nombre: 'fecha', etiqueta: 'Fecha', valor: ini.fecha })}
      ${campo('Importe (€)', html`<input name="importe_base" type="number" inputmode="decimal" min="0" max="9999" step="0.01" required value="${ini.importe_base}">`)}
      ${radios('recargos', 'Recargos por no pagar a tiempo', [['0', 'Ninguno'], ['1', '×2'], ['2', '×4']], String(ini.recargos))}
      ${campo('Sanción deportiva', html`<select name="sancion_deportiva">${opciones(Object.entries(DEPORTIVAS), ini.sancion_deportiva)}</select>`)}
      <p class="nota" data-nota hidden></p>
      ${interruptor('pagada', 'Pagada', ini.pagada)}
      <div data-pago>${campoFecha({ nombre: 'fecha_pago', etiqueta: 'Fecha de pago', valor: ini.fecha_pago ?? '', requerido: false })}</div>
      ${campo('Observaciones', html`<textarea name="observaciones" rows="2" maxlength="500">${ini.observaciones}</textarea>`)}
      <p class="total-multa"><span>Total</span><strong data-total></strong></p>`,
    alMontar(form, { cerrar }) {
      const c = form.elements;
      montarCampoPersona(form, 'multado', { titulo: '¿A quién?', pista: tecnicos.length ? 'Elige a quién' : 'Elige un jugador', jugadores, cuerpo: tecnicos });
      const norma = () => NORMATIVA[c.contexto.value][c.motivo.value];
      const motivos = actual => {
        const lista = Object.entries(NORMATIVA[c.contexto.value]).map(([v, n]) => [v, `${n.texto} · ${euros(n.importe)}`]);
        // Una multa antigua puede tener un motivo que ya no esté en la normativa.
        if (s && actual === s.motivo && c.contexto.value === s.contexto && !lista.some(([v]) => v === actual)) lista.push([actual, textoMotivo(s)]);
        c.motivo.innerHTML = html`<option value="">Elige un motivo</option>${opciones(lista, actual)}`;
      };
      const proponer = () => {
        const n = norma();
        c.importe_base.value = n?.importe ?? '';
        c.sancion_deportiva.value = n?.deportiva ?? 'NINGUNA';
      };
      const ver = () => {
        form.querySelector('[data-partido]').hidden = c.contexto.value !== 'PARTIDO';
        form.querySelector('[data-pago]').hidden = !c.pagada.checked;
        c.fecha_pago.min = c.fecha.value;
        form.querySelector('[data-total]').textContent = euros((Number(c.importe_base.value) || 0) * 2 ** Number(c.recargos.value));

        const notas = [];
        const n = norma();
        if (n?.opcional && c.sancion_deportiva.value === 'NINGUNA') notas.push(`La normativa permite añadir "${DEPORTIVAS[n.opcional]}" a este motivo.`);
        if (Number(c.recargos.value) === MAX_RECARGOS && !c.pagada.checked) notas.push('Con dos recargos, si no paga en la siguiente quedada, no será convocable hasta que pague.');
        if (c.multado.value && c.motivo.value && c.fecha.value) {
          const previas = estado.sanciones.filter(x => x.id !== s?.id && deQuien(x) === c.multado.value && x.motivo === c.motivo.value
            && temporadaDe(x.fecha) === temporadaDe(c.fecha.value)).length;
          if (previas) notas.push(`Reincide: ya tiene ${plural(previas, 'multa')} por este motivo esta temporada. La reiteración puede llevar una sanción mayor.`);
        }
        const nota = form.querySelector('[data-nota]');
        nota.textContent = notas.join(' ');
        nota.hidden = !notas.length;
      };
      form.addEventListener('change', e => {
        const n = e.target.name;
        if (n === 'contexto') {
          const previoMotivo = c.motivo.value;
          motivos(previoMotivo in NORMATIVA[c.contexto.value] ? previoMotivo : '');
          proponer();
          if (c.contexto.value === 'PARTIDO' && !c.partido_id.value && ultimo && !s) {
            c.partido_id.value = ultimo.id;
            fijarFecha(c.fecha, diaISO(aFecha(ultimo.fecha)));
          }
        }
        if (n === 'motivo') proponer();
        if (n === 'partido_id' && c.partido_id.value) fijarFecha(c.fecha, diaISO(aFecha(partidos.find(p => p.id === c.partido_id.value).fecha)));
        if (n === 'pagada' && c.pagada.checked && !c.fecha_pago.value) fijarFecha(c.fecha_pago, diaISO() < c.fecha.value ? c.fecha.value : diaISO());
        ver();
      });
      form.addEventListener('input', e => { if (e.target.name === 'importe_base') ver(); });
      montarFechas(form);
      motivos(s?.motivo);
      ver();
      if (s) montarEliminar(form, cerrar, {
        tabla: 'sanciones', id: s.id, titulo: 'Eliminar multa', aviso: 'Dejará de contar en las deudas y en los podios. No se puede deshacer.',
      });
    },
    async alEnviar(d) {
      const pagada = d.has('pagada');
      if (!d.get('multado')) throw new Error('Elige a quién se pone la multa.');
      if (!d.get('fecha')) throw new Error('Pon la fecha de la multa.');
      if (pagada && !d.get('fecha_pago')) throw new Error('Pon la fecha de pago.');
      if (pagada && d.get('fecha_pago') < d.get('fecha')) throw new Error('La fecha de pago no puede ser anterior a la de la multa.');
      const quien = d.get('multado'), esTecnico = quien.startsWith('t');
      const fila = await guardar('sanciones', {
        id: s?.id, jugador_id: esTecnico ? null : quien, ...(tecnicos.length && { tecnico_id: esTecnico ? Number(quien.slice(1)) : null }), contexto: d.get('contexto'), motivo: d.get('motivo'),
        partido_id: d.get('contexto') === 'PARTIDO' ? d.get('partido_id') || null : null,
        fecha: d.get('fecha'), importe_base: Number(d.get('importe_base')), recargos: Number(d.get('recargos')),
        sancion_deportiva: d.get('sancion_deportiva'), pagada, fecha_pago: pagada ? d.get('fecha_pago') : null,
        observaciones: texto(d.get('observaciones')),
      });
      mensaje(bloquea(fila) && !esTecnico ? 'Guardada. El jugador no es convocable hasta que pague.' : s ? 'Multa actualizada' : 'Multa puesta');
    },
  });
}

// ---- Baja (lesión, trabajo...) ------------------------------------------------
export function formBaja(b, previo = {}) {
  const ini = { jugador_id: previo.jugador_id, motivo: 'LESION', desde: diaISO(), ...b };
  const jugadores = estado.jugadores.filter(j => j.activo || j.id === ini.jugador_id);
  hoja({
    titulo: b ? 'Editar baja' : 'Nueva baja',
    extra: b && botonEliminar,
    cuerpo: html`
      ${campoPersona('jugador_id', 'Jugador', ini.jugador_id)}
      ${campo('Motivo', html`<select name="motivo" required><button><selectedcontent></selectedcontent></button>${Object.entries(MOTIVOS_BAJA).map(([v, t]) => html`<option value="${v}" ${v === ini.motivo && 'selected'}>${icono(v)}${t}</option>`)}</select>`)}
      ${campoFecha({ nombre: 'desde', etiqueta: 'Desde', valor: ini.desde })}
      ${campoFecha({ nombre: 'hasta', etiqueta: 'Hasta (si se sabe)', valor: ini.hasta ?? '', requerido: false })}
      ${campo('Nota', html`<input name="nota" maxlength="200" autocomplete="off" placeholder="Opcional. Solo la ven los editores" value="${ini.nota}">`)}`,
    alMontar: (form, { cerrar }) => {
      montarCampoPersona(form, 'jugador_id', { titulo: '¿Qué jugador?', pista: 'Elige un jugador', jugadores });
      montarFechas(form);
      const desde = form.elements.desde, hasta = form.elements.hasta;
      const ajustar = () => { hasta.min = desde.value; };
      desde.addEventListener('change', ajustar);
      ajustar();
      if (b) montarEliminar(form, cerrar, { tabla: 'bajas', id: b.id, titulo: 'Eliminar baja', aviso: 'Se borrará esta baja y el jugador volverá a contar como disponible.' });
    },
    async alEnviar(d) {
      if (!d.get('jugador_id')) throw new Error('Elige el jugador.');
      const desde = d.get('desde'), hasta = d.get('hasta') || null;
      if (!desde) throw new Error('Pon desde cuándo está de baja.');
      if (hasta && hasta < desde) throw new Error('La fecha de vuelta no puede ser anterior a la de inicio.');
      await guardar('bajas', { id: b?.id, jugador_id: d.get('jugador_id'), motivo: d.get('motivo'), desde, hasta, nota: texto(d.get('nota')) });
      mensaje(b ? 'Baja actualizada' : 'Baja apuntada');
    },
  });
}

// ---- Cuenta -----------------------------------------------------------------
/** Quien usa este móvil, si no se ha entrado como gestor. */
const jugadorDeAqui = () => !estado.usuario && persona(miPersona());
/** Foto y nombre. Si se puede cambiar, la foto es un botón con una cámara. */
function perfil(foto, nombre, nota, editable, jugador = null) { // jugador: de quién es; su foto va sin fondo, sobre blanco
  const dentro = html`<span class="perfil-foto" ${marcaDe(jugador)}>${icono('usuario')}${foto && (jugador ? imgFoto(foto, { perezosa: false }) : html`<img src="${foto}" alt="" referrerpolicy="no-referrer">`)}</span>`;
  return html`<div class="perfil">${editable
    ? html`<button type="button" class="perfil-boton" data-perfil aria-label="${foto ? 'Cambiar o quitar tu foto' : 'Poner tu foto'}">${dentro}<span class="perfil-camara">${icono('camara')}</span></button>` : dentro}
    <span><strong>${nombre}</strong>${nota && html`<small>${nota}</small>`}</span></div>`;
}
/** Lo de quien usa este móvil, una cajita por tema. Al cuerpo técnico, solo sus eventos y sus multas. `data-n`: cuántas cosas tiene pendientes en ella, que salen en su esquina. */
function cosas() {
  const yo = miJugador(), alguien = miPersona(), faltan = pendientes();
  const lista = [
    yo && ['convocatoria', 'partidos', 'Convocatoria', 'Nada por confirmar', 'partidos'],
    (yo || estado.esEditor) && ['disponibilidad', 'disponible', 'Disponibilidad', resumenCuenta(), 'disponibilidad'],
    alguien && ['eventos', 'eventos', 'Eventos', 'Nada pendiente', 'eventos'],
    alguien && ['multas', 'multas', 'Multas', 'Nada por pagar', 'multas'],
    (yo || estado.usuario) && hayCuotas() && ['cuotas', 'cuotas', 'Cuotas', resumenCuotas(), 'cuotas'], // sin identificarse no se ven
    yo && hayRopa() && ['ropa', 'ropa', 'Ropa', (c => (!c.total ? 'Tus tallas' : c.tiene === c.total ? 'Todo entregado' : `${c.tiene} de ${c.total} entregadas`))(equipado(yo)), 'ropa'],
    faltan.some(x => x.atajo === 'valorar') && ['valorar', 'valorar', 'Compañeros', '', 'valorar'],
  ].filter(Boolean);
  return lista.map(([clave, dibujo, titulo, resumen, ruta], i) => {
    const suyos = faltan.filter(x => (x.atajo ?? x.seccion) === clave), n = suyos.length;
    const nota = !n || clave === 'disponibilidad' || clave === 'cuotas' ? resumen : clave === 'convocatoria' && n === 1 ? 'Por confirmar' : n === 1 ? suyos[0].texto : `${n} por ${clave === 'multas' ? 'pagar' : 'contestar'}`;
    // Con una sola cosa se va directo a ella.
    return html`<button type="button" class="${lista.length % 2 && i === lista.length - 1 && 'entera'}" data-ir="${n === 1 ? suyos[0].ruta : ruta}" data-n="${n}">${icono(dibujo)}<span><b>${titulo}</b><small>${nota}</small></span></button>`;
  });
}
// Las ventanas que salen de la del avatar llevan «Atrás» para volver a ella.
const volverCuenta = () => conVolver(() => formCuenta().catch(() => {}));
/** Las cajitas del jugador juntas en un solo botón, con el total de pendientes en su esquina. */
function notificaciones() {
  const n = pendientes().length;
  return html`<button type="button" class="atajo-notis" data-notis data-n="${n}">${icono('campana')}<span><b>Notificaciones</b><small>${n ? `${n} ${n === 1 ? 'cosa pendiente' : 'cosas pendientes'}` : 'Todo al día'}</small></span>${icono('siguiente')}</button>`;
}
function verNotificaciones() {
  hoja({
    titulo: 'Notificaciones', boton: 'Listo',
    cuerpo: html`<div class="atajos notis-lista">${cosas()}</div>
      <button type="button" class="atajo-preferencias" data-preferencias>${icono('ajustes')}<span><b>Preferencias</b><small>${avisosActivos() ? 'Avisos activados en este móvil' : 'Elige qué avisos te llegan'}</small></span>${icono('siguiente')}</button>`,
    alMontar(form, { cerrar }) {
      form.querySelectorAll('[data-n]').forEach(b => ponerNumero(b, Number(b.dataset.n)));
      form.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { cerrar(); location.hash = `#/${b.dataset.ir}`; }));
      // Los avisos, dentro: su «Atrás» vuelve aquí y el de aquí, a la ventana del avatar.
      form.querySelector('[data-preferencias]').addEventListener('click', () => {
        cerrar();
        conVolver(() => { volverCuenta(); verNotificaciones(); });
        abrirAvisos({ titulo: 'Preferencias' });
      });
    },
    alEnviar: () => {},
  });
}
// Los accesos de la ventana de la cuenta, con sesión o sin ella. `agrupar` (jugador con PIN o gestor): sus cosas y los avisos van dentro de «Notificaciones».
function atajos(agrupar = false) {
  const leida = config()?.sincronizado_at;
  return html`<div class="atajos">${agrupar ? notificaciones() : cosas()}
    <button type="button" class="atajo-guia" data-guia>${icono('pizarra')}<span><b>Guía de la app</b><small>Aprende a usarla con animaciones</small></span>${icono('siguiente')}</button>
    ${cuentaSinNombre() ? html`<button type="button" class="atajo-yo" data-yo>${icono('usuario')}<span><b>¿Quién eres?</b><small>Elige tu nombre una sola vez</small></span>${icono('siguiente')}</button>`
      : porCuenta() ? html`<button type="button" class="atajo-yo" data-yo>${avatar(persona(porCuenta()))}<span><b>Eres ${alias(persona(porCuenta()))}</b><small>En todos tus dispositivos</small></span>${icono('siguiente')}</button>`
      : miPersona() && unido() ? html`<button type="button" class="atajo-yo" data-yo>${icono('candado')}<span><b>${estado.usuario ? `Eres ${alias(persona(miPersona()))}` : 'Tu PIN'}</b><small>Para seguir en otro móvil</small></span>${icono('siguiente')}</button>`
      : html`<button type="button" class="atajo-yo" data-yo>${icono('usuario')}<span><b>${jugadorDeAqui() ? 'No soy yo' : '¿Quién eres?'}</b><small>${jugadorDeAqui() ? 'Elegir otro nombre' : 'Jugador o cuerpo técnico: para felicitar, eventos y avisos'}</small></span>${icono('siguiente')}</button>`}
    ${!agrupar && html`<button type="button" data-avisos>${icono('campana')}<span><b>Avisos</b><small>${avisosActivos() ? 'Activados' : 'Actívalos aquí'}</small></span></button>`}
    ${sePuedenOcultar() && html`<label class="atajo-ver interruptor">${icono('ojo')}<span><b>Quién está en la app</b><small>Solo cambia lo que ves tú</small></span><input type="checkbox" role="switch" data-ver-activos ${!activosOcultos() && 'checked'}></label>`}
    <button type="button" class="${agrupar && 'entera'}" data-info>${icono('reloj')}<span><b>Datos</b><small>${leida ? `RFFM, ${dia(leida)}` : 'Cuándo se actualizan'}</small></span>${agrupar && icono('siguiente')}</button>
  </div>`;
}
function montarAtajos(form, cerrar) {
  form.querySelector('[data-guia]').addEventListener('click', async () => {
    cerrar();
    volverCuenta();
    try { (await traer(() => import('./guia.js'))).abrirGuia(); } catch (e) { mensaje(e.message, { error: true }); }
  });
  form.querySelectorAll('[data-n]').forEach(b => ponerNumero(b, Number(b.dataset.n)));
  form.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => { cerrar(); location.hash = `#/${b.dataset.ir}`; }));
  form.querySelector('[data-avisos]')?.addEventListener('click', () => { cerrar(); volverCuenta(); abrirAvisos(); });
  form.querySelector('[data-ver-activos]')?.addEventListener('change', e => ocultarActivos(!e.target.checked));
  form.querySelector('[data-info]').addEventListener('click', () => { cerrar(); volverCuenta(); infoDatos(); });
  form.querySelector('[data-yo]')?.addEventListener('click', () => { cerrar(); volverCuenta(); elegirJugador(); });
  form.querySelector('[data-notis]')?.addEventListener('click', () => { cerrar(); volverCuenta(); verNotificaciones(); });
}

/** Cuándo se actualizó cada cosa: el único sitio de la app donde se cuenta. */
function infoDatos() {
  const leida = config()?.sincronizado_at;
  const movil = estado.actualizado && new Date(estado.actualizado).toISOString();
  const tiempo = tiempoLeido(), enlace = (web, texto) => html`<a href="${web}" target="_blank" rel="noopener">${texto}</a>`;
  const fila = (titulo, valor, nota) => html`<li><span>${titulo}</span><b>${valor}</b>${nota && html`<small>${nota}</small>`}</li>`;
  hoja({
    titulo: 'Datos de la app', boton: 'Entendido', alEnviar: () => {},
    cuerpo: html`<ul class="info-datos">
        ${fila('Última consulta a la RFFM', leida ? `${diaLargo(leida)}, ${hora(leida)}` : 'Aún no se ha consultado', 'Resultados, actas, clasificación y plantilla')}
        ${fila('Próximas consultas', HORARIO_RFFM, 'Si la RFFM corrige un acta, se recoge durante las tres semanas siguientes al partido')}
        ${fila('En este móvil', movil ? `${diaLargo(movil)}, ${hora(movil)}` : 'Cargando…', estado.sinConexion ? 'Sin conexión: son los últimos datos guardados' : 'Se refrescan solos al abrir la app')}
        ${TIEMPO.activo && fila('El tiempo', enlace(TIEMPO.fuente.web, TIEMPO.fuente.nombre), html`${tiempo ? `Leído el ${diaLargo(tiempo).toLowerCase()}, ${hora(tiempo)}. ` : ''}Previsión redondeada y resumida por la app, con licencia ${enlace(TIEMPO.fuente.licencia, 'CC BY 4.0')}`)}
        ${fila('Versión de la app', VERSION_APP === 'desarrollo' ? 'Copia de tu ordenador, sin publicar' : VERSION_APP)}
      </ul><button type="button" class="boton" data-novedades>${icono('informe')}Ver las novedades</button>`,
    alMontar(form, { cerrar }) {
      form.querySelector('[data-novedades]').addEventListener('click', async () => {
        const todas = await traer(() => import('./novedades.js')).catch(e => { mensaje(e.message, { error: true }); });
        if (todas) { cerrar(); conVolver(() => { volverCuenta(); infoDatos(); }); verNovedades(todas); }
      });
    },
  });
}

export async function formCuenta() {
  if (estado.usuario) {
    hoja({
      titulo: 'Tu cuenta', boton: 'Cerrar sesión',
      // Mismo orden que la del jugador: quién eres, notificaciones, guía, avisos y datos; lo del gestor, al final.
      cuerpo: html`${perfil(fotoPerfil(), estado.usuario.email, esSuperusuario() ? GESTORES.nombre : estado.esEditor ? 'Gestor del equipo' : 'Sin permiso de edición', estado.esEditor)}
        ${!estado.esEditor && html`<p class="cuenta-nota">Tu usuario aún no puede editar. Pide al superusuario que te dé permiso.</p>`}
        ${atajos(true)}
        <section class="cuenta-gestion"><h3>Gestión administrativa</h3><div class="atajos">
          ${esSuperusuario() && html`<button type="button" class="entera" data-gestores>${icono('usuario')}<span><b>Gestores</b><small>Añadir, quitar y quién es cada uno</small></span>${icono('siguiente')}</button>`}
          ${estado.esEditor && html`<button type="button" class="entera" data-moviles>${icono('movil')}<span><b>Móviles del equipo</b><small>Quién es cada uno y desbloquear</small></span>${icono('siguiente')}</button>`}
          ${estado.esEditor && html`<button type="button" class="entera" data-chat>${icono('charla')}<span><b>Mensajes</b><small>Quién escribe y mayores de edad</small></span>${icono('siguiente')}</button>`}
          ${estado.esEditor && WRAPPED.activo && html`<button type="button" class="entera" data-wrapped>${icono('trofeo')}<span><b>Tu temporada: vista previa</b><small>El resumen de cada jugador y cuándo sale</small></span>${icono('siguiente')}</button>`}
          ${estado.esEditor && html`<button type="button" class="entera" data-excel>${icono('descargar')}<span><b>Exportar datos a Excel</b><small>Elige las hojas y el formato</small></span>${icono('siguiente')}</button>`}
          <button type="button" class="entera" data-clave>${icono('candado')}<span><b>Cambiar contraseña</b><small>La de tu usuario</small></span>${icono('siguiente')}</button>
        </div></section>`,
      alMontar(form, { cerrar, fallo }) {
        montarAtajos(form, cerrar);
        form.querySelector('[data-perfil]')?.addEventListener('click', () => { cerrar(); volverCuenta(); verFoto(FOTO_GESTOR()); });
        form.querySelector('[data-clave]').addEventListener('click', () => { cerrar(); volverCuenta(); formClave(); });
        form.querySelector('[data-wrapped]')?.addEventListener('click', () => { cerrar(); volverCuenta(); vistaPrevia(); });
        form.querySelector('[data-moviles]')?.addEventListener('click', () => { cerrar(); volverCuenta(); verMoviles(); });
        form.querySelector('[data-gestores]')?.addEventListener('click', async e => {
          const b = e.currentTarget;
          b.disabled = true;
          try { const m = await traer(() => import('./gestores.js')); await m.verGestores(formCuenta); cerrar(); } catch (err) { fallo(err.message); }
          b.disabled = false;
        });
        form.querySelector('[data-chat]')?.addEventListener('click', async () => {
          try { const m = await traer(() => import('./charla-gestores.js')); cerrar(); volverCuenta(); m.ajustesChat(); } catch (e) { fallo(e.message); }
        });
        const excel = form.querySelector('[data-excel]');
        // Se pide ya: en el móvil, compartir solo funciona justo después de tocar el botón.
        const modulo = excel && import('./excel-ventana.js');
        modulo?.then(m => m.preparar()).catch(() => {});
        excel?.addEventListener('click', async () => {
          excel.disabled = true;
          try {
            const m = await modulo;
            await m.preparar();
            cerrar(); volverCuenta(); m.ventanaExcel();
          } catch (err) { console.error(err); fallo('No se ha podido abrir la exportación. Recarga la página y prueba otra vez.'); }
          excel.disabled = false;
        });
      },
      alEnviar: async () => { await salir(); mensaje('Sesión cerrada'); },
    });
    return;
  }
  // suyo: con su PIN en este móvil. La foto y el cumpleaños del cuerpo técnico los pone un gestor.
  const yo = jugadorDeAqui(), suyo = !!yo && unido(), juega = suyo && !miTecnico();
  hoja({
    titulo: 'Tu app', boton: 'Gestión administrativa',
    cuerpo: html`${yo && perfil(yo.foto_url, alias(yo), miTecnico() ? funcionTecnico(yo) : 'Es el jugador de este móvil', juega, yo)}
      ${juega && filaMiCumple(yo)}${atajos(suyo)}`,
    alMontar(form, { cerrar }) {
      montarAtajos(form, cerrar);
      form.querySelector('[data-perfil]')?.addEventListener('click', () => { cerrar(); volverCuenta(); verFoto(FOTO_JUGADOR(yo)); });
      form.querySelector('[data-mi-cumple]')?.addEventListener('click', () => { cerrar(); volverCuenta(); formMiCumple(yo); });
      // El acceso de los gestores ya no está a la vista: este botón abre su propia ventana.
      const gestion = form.querySelector('[data-enviar]');
      gestion.type = 'button';
      gestion.classList.remove('principal');
      gestion.classList.add('boton-gestion');
      gestion.insertAdjacentHTML('afterbegin', icono('candado'));
      gestion.addEventListener('click', () => { cerrar(); volverCuenta(); formAcceso(); });
    },
    alEnviar: () => {},
  });
}

/** Pone el ojo en cada contraseña de la ventana. Al enviar se tapan: así no quedan a la vista y el navegador ofrece guardarlas. */
function ponerOjos(form) {
  const tapar = [...form.querySelectorAll('input[type=password]')].map(clave => {
    const etiqueta = clave.closest('label');
    const caja = document.createElement('div');
    caja.className = 'campo-clave';
    etiqueta.replaceWith(caja);
    // El botón va fuera de la etiqueta para que no se mezcle con el nombre del campo.
    caja.append(etiqueta);
    caja.insertAdjacentHTML('beforeend', html`<button type="button" aria-pressed="false" aria-label="Ver: ${etiqueta.querySelector('span').textContent}">${icono('ojo')}</button>`);
    clave.autocapitalize = 'none';
    clave.spellcheck = false; // a la vista es un texto normal: que el corrector no lo toque ni lo envíe
    const boton = caja.lastElementChild;
    const ver = si => {
      if (si === (clave.type === 'text')) return;
      const { selectionStart, selectionEnd } = clave;
      clave.type = si ? 'text' : 'password';
      clave.setSelectionRange(selectionStart, selectionEnd); // al cambiar de tipo, el cursor se iría al principio
      boton.setAttribute('aria-pressed', si);
    };
    boton.addEventListener('pointerdown', e => e.preventDefault()); // el teclado del móvil no se cierra
    boton.addEventListener('mousedown', e => e.preventDefault());
    boton.addEventListener('click', () => ver(clave.type === 'password'));
    return () => ver(false);
  });
  form.addEventListener('submit', () => tapar.forEach(f => f()), { capture: true });
}

/** Ventana de entrada de los gestores, desde «Gestión administrativa». */
export function formAcceso() {
  hoja({
    titulo: 'Gestión administrativa', boton: 'Entrar',
    cuerpo: html`<div class="acceso-sello" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="acceso-arco" d="M8.500 10.500V7.500a3.500 3.500 0 0 1 7 0v3"/><rect x="6" y="10.500" width="12" height="9.500" rx="2.500"/><path class="acceso-ojo" d="M12 14v2.500"/></svg></div>`,
    alMontar(form) {
      form.querySelector('.error-formulario').before(plantilla('acceso'));
      ponerOjos(form);
      setTimeout(() => form.querySelector('[name=email]')?.focus({ preventScroll: true }), 450); // tras la animación de entrada
    },
    async alEnviar(d) {
      await entrar(d.get('email').trim(), d.get('clave'));
      mensaje(estado.esEditor ? 'Ya puedes editar' : 'Has entrado, pero sin permiso de edición', { error: !estado.esEditor });
    },
  });
}

// ---- Foto de perfil ---------------------------------------------------------
const LADO = 256; // píxeles de la foto que se guarda

async function leerImagen(fichero) {
  const imagen = new Image();
  imagen.src = URL.createObjectURL(fichero);
  try { await imagen.decode(); } catch { throw new Error('Ese fichero no se puede abrir como imagen. Prueba con otro.'); }
  finally { URL.revokeObjectURL(imagen.src); }
  return imagen;
}
const aBlob = (lienzo, tipo) => new Promise(r => lienzo.toBlob(r, tipo, .86));
async function exportar(lienzo, ctx) {
  const webp = await aBlob(lienzo, 'image/webp');
  if (webp?.type === 'image/webp') return webp;
  // Safari no genera WebP: PNG si hay transparencia (jugador recortado) y JPEG si no.
  const { data } = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return aBlob(lienzo, 'image/png');
  return aBlob(lienzo, 'image/jpeg');
}

/** Encuadre a un tamaño fijo: se arrastra para mover y se amplía con el control. */
function encuadrar(imagen, { titulo, boton, ancho, alto, clase = '', fondo, alEnviar }) {
  const { naturalWidth: w, naturalHeight: h } = imagen;
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const base = Math.min(w / ancho, h / alto); // píxeles de la imagen por píxel del recorte
  let zoom = 1, cx = w / 2, cy = h / 2;       // centro del recorte, en píxeles de la imagen
  const pintar = () => {
    const a = base / zoom * ancho, b = base / zoom * alto;
    cx = Math.min(Math.max(cx, a / 2), w - a / 2);
    cy = Math.min(Math.max(cy, b / 2), h - b / 2);
    ctx.clearRect(0, 0, ancho, alto);
    if (fondo) { ctx.fillStyle = fondo; ctx.fillRect(0, 0, ancho, alto); } // sin transparencias
    ctx.drawImage(imagen, cx - a / 2, cy - b / 2, a, b, 0, 0, ancho, alto);
  };
  hoja({
    titulo, boton,
    cuerpo: html`<div class="encuadre ${clase}"></div><p class="encuadre-ayuda">Arrastra la foto para encuadrarla.</p>
      <label class="campo"><span>Ampliar</span><input type="range" min="1" max="4" step="0.01" value="1" data-zoom></label>`,
    alMontar(form) {
      form.querySelector('.encuadre').append(lienzo);
      pintar();
      form.querySelector('[data-zoom]').addEventListener('input', e => { zoom = Number(e.target.value); pintar(); });
      lienzo.addEventListener('pointerdown', e => lienzo.setPointerCapture(e.pointerId));
      lienzo.addEventListener('pointermove', e => {
        if (!lienzo.hasPointerCapture(e.pointerId)) return;
        const escala = base / zoom * ancho / lienzo.clientWidth;
        cx -= e.movementX * escala;
        cy -= e.movementY * escala;
        pintar();
      });
    },
    alEnviar: async () => alEnviar(await exportar(lienzo, ctx)),
  });
}
// La foto propia: la del gestor (redonda) o la del jugador, que es la de su cromo.
const FOTO_GESTOR = () => ({ foto: fotoPerfil(), redonda: true, poner: guardarFoto, quitar: quitarFoto,
  recorte: { titulo: 'Tu foto', ancho: LADO, alto: LADO, clase: 'redondo', fondo: '#fff' } });
const FOTO_JUGADOR = j => ({ foto: j.foto_url, nota: `Es la que ve todo el equipo en tu cromo y en las listas. ${RECORTE.consejo}`,
  poner: blob => miFotoJugador(j.id, blob), quitar: () => miFotoJugador(j.id, null),
  recorte: { titulo: 'Tu foto', ancho: 560, alto: 640 } });

/** Ventana para ver la foto propia en grande, cambiarla o quitarla. */
function verFoto({ foto, redonda, nota, poner, quitar, recorte }) {
  hoja({
    titulo: 'Tu foto', boton: foto ? 'Cambiar foto' : 'Elegir foto',
    extra: foto && html`<button type="button" class="boton discreto-peligro" data-quitar-foto>Quitar foto</button>`,
    cuerpo: html`<div class="foto-grande ${redonda && 'redonda'}">${!foto ? icono('camara') : redonda ? html`<img src="${foto}" alt="Tu foto" referrerpolicy="no-referrer">` : imgFoto(foto, { alt: 'Tu foto', perezosa: false })}</div>
      ${nota && html`<p class="encuadre-ayuda">${nota}</p>`}<input class="oculto" type="file" accept="image/*" data-foto tabindex="-1" aria-hidden="true">`,
    alMontar(form, { cerrar, fallo }) {
      const elegir = form.querySelector('[data-foto]'), boton = form.querySelector('[data-enviar]');
      boton.type = 'button'; // abre el selector del móvil: la ventana sigue hasta que haya foto
      boton.addEventListener('click', () => elegir.click());
      elegir.addEventListener('change', async () => {
        const [fichero] = elegir.files;
        elegir.value = '';
        if (!fichero) return;
        try {
          const imagen = await leerImagen(fichero);
          cerrar();
          encuadrar(imagen, { ...recorte, boton: 'Guardar foto', async alEnviar(blob) { await poner(blob); mensaje('Foto guardada'); } });
        } catch (err) { fallo(err.message); }
      });
      form.querySelector('[data-quitar-foto]')?.addEventListener('click', async e => {
        e.target.disabled = true;
        try { await quitar(); cerrar(); mensaje('Foto quitada'); } catch (err) { fallo(err.message); e.target.disabled = false; }
      });
    },
  });
}

function formClave() {
  const cuerpo = plantilla('cambiar-clave');
  cuerpo.querySelector('[type=email]').value = estado.usuario.email; // para el gestor de contraseñas
  const minimo = cuerpo.querySelector('[name=nueva]').minLength;
  hoja({
    titulo: 'Cambiar contraseña', boton: 'Cambiar', cuerpo, alMontar: ponerOjos,
    async alEnviar(d) {
      const nueva = d.get('nueva');
      if (nueva.length < minimo) throw new Error(`La contraseña nueva necesita al menos ${minimo} caracteres.`);
      if (nueva !== d.get('repetida')) throw new Error('Las dos contraseñas nuevas no coinciden.');
      await cambiarClave(d.get('actual'), nueva);
      mensaje('Contraseña cambiada');
    },
  });
}
