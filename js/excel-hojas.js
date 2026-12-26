// Qué lleva el Excel de "Tu cuenta": una hoja por apartado. El fichero lo escribe js/excel.js.
// Solo lo descargan los gestores. Lo que en la app ven solo ellos (bajas, disponibilidad y
// entrenos) va marcado en la primera hoja, para saberlo antes de reenviar el Excel a nadie.
import { estado, config, hayTabla, dueno, persona } from './datos.js';
import { APUNTES, FUNCION_ACTA, MOTIVOS_BAJA, estadisticas, estadisticasTecnico, agrupar, multado, total, temporadas, temporadaDe, porFecha, porPlantilla, suPlantilla, porPuesto, demarcacion, funcionTecnico, pesoTecnico, resultado, jugados, oficiales, esAmistoso, expulsado } from './calculos.js';
import { textoMotivo, CONTEXTOS, DEPORTIVAS } from './normativa.js';
import { aFecha, diaISO, alias } from './ui.js';
import { ESTADOS } from './disponibilidad.js';
import { porQue } from './asistencia.js';
import { COMPETICION } from './vistas/comunes.js';
import { lecturas } from './vistas/lecturas.js';
import { CARGOS, tipoDe } from './eventos.js';
import * as ev from './eventos/calculos.js';
import { pagosDe, suma } from './cuotas/calculos.js';
import { TIPOS, GRUPOS, ESTADOS as ESTADOS_ROPA, ESTADOS_IDEA, TEMAS, ESTADOS_PERSONAL, prenda as prendaRopa, pedido as pedidoRopa, tallaDe, recuento, votosDe } from './ropa/calculos.js';
import { datos as entrenos, bloquesDe, sumaMinutos, finDe, asistentes as enEntreno, excusado } from './entrenos/datos.js';
import { CATEGORIAS, INTENSIDAD } from './ejercicios.js';

const RESULTADO = { V: 'Victoria', E: 'Empate', D: 'Derrota' };
const ESTADO_PARTIDO = { JUGADO: 'Jugado', PROGRAMADO: 'Por jugar', APLAZADO: 'Aplazado' };
const ASISTENCIA = { VIENE: 'Viene', MARGEN: 'Al margen', FALTA: 'No viene' };
const RESPUESTA = { VOY: 'Va', DUDA: 'Duda', NO: 'No va' };
const BORRADORES = 'Todos, menos los borradores';
const si = v => (v ? 'Sí' : 'No');
const nombre = j => j?.nombre ?? 'Eliminado';
const situacion = j => (!j ? '' : j.juvenil ? 'Juvenil' : j.activo ? 'Plantilla' : 'Ya no está');
const temporadaEn = v => temporadaDe(diaISO(aFecha(v)));
const recientes = (a, b) => b.temporada.localeCompare(a.temporada);

/**
 * [{ nombre, que, privada, filas, columnas, falta }]. Cada columna es [título, valor(fila), tipo].
 * Tipos: 'dia', 'hora' (fecha y hora), 'euros' o nada. `falta`: por qué no hay datos, si es por algo.
 */
export function hojas() {
  const e = estado, ahora = Date.now();
  const partidos = new Map(e.partidos.map(p => [p.id, p])), jugadores = new Map(e.jugadores.map(j => [j.id, j]));
  const lista = [];
  let grupo = ''; // el apartado, para elegir hojas en la ventana del Excel
  const hoja = (titulo, que, filas, columnas, { privada = false, tabla, falta } = {}) => lista.push({ nombre: titulo, que, grupo, filas, columnas, privada,
    falta: falta || (tabla && !hayTabla(tabla) ? 'No se ha podido leer' : '') });

  // Columnas que se repiten. `de` saca el partido, el jugador o el evento de cada fila.
  const elPartido = de => [['Temporada', x => de(x).temporada], ['Competición', x => COMPETICION[de(x).competicion] ?? de(x).competicion], ['Jornada', x => de(x).jornada], ['Fecha', x => de(x).fecha, 'hora'], ['Rival', x => de(x).rival]];
  const elJugador = [['Jugador', x => nombre(x.jugador)], ['Situación', x => situacion(x.jugador)]];
  const conPartido = filas => filas.map(x => ({ ...x, partido: partidos.get(x.partido_id), jugador: jugadores.get(x.jugador_id) })).filter(x => x.partido);

  // ---- Plantilla ----------------------------------------------------------------
  grupo = 'Plantilla';
  const moviles = new Map(e.jugador_moviles.map(m => [dueno(m), m.reclamado_at]));
  const peso = j => (j.activo ? 0 : j.juvenil ? 1 : 2);
  hoja('Plantilla', 'Jugadores, juveniles sin ficha y los que ya no están', [...e.jugadores].sort((a, b) => peso(a) - peso(b) || porPlantilla(a, b)), [
    ['Jugador', nombre], ['Apodo', j => j.apodo], ['Dorsal', j => j.dorsal], ['Posición', demarcacion], ['Nacimiento', j => j.fecha_nacimiento, 'dia'], ['Situación', situacion],
    ['Móvil vinculado desde', j => moviles.get(j.id), 'hora']], { privada: 'Todos, menos los móviles' });

  hoja('Bajas', 'Lesiones y otras ausencias', e.bajas.map(b => ({ ...b, jugador: jugadores.get(b.jugador_id) })).sort((a, b) => b.desde.localeCompare(a.desde)), [
    ...elJugador, ['Motivo', b => MOTIVOS_BAJA[b.motivo] ?? b.motivo], ['Desde', b => b.desde, 'dia'], ['Hasta', b => b.hasta, 'dia'], ['Nota', b => b.nota]], { privada: true, tabla: 'bajas' });

  const equipo = config()?.rffm_equipo, conMulta = new Set(e.sanciones.map(s => s.tecnico_id));
  const deLiga = oficiales(e.partidos);
  const cuerpo = e.cuerpo_tecnico.filter(m => equipo == null || m.rffm_equipo === equipo || conMulta.has(m.id)).sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden)
    .map(m => { const suyas = e.sanciones.filter(s => s.tecnico_id === m.id); return { ...m, suyas, deben: suyas.filter(s => !s.pagada), acta: estadisticasTecnico(e, m, deLiga) }; });
  hoja('Cuerpo técnico', 'Técnicos, con sus partidos, tarjetas y multas', cuerpo, [
    ['Nombre', nombre], ['Apodo', m => m.apodo], ['Función', funcionTecnico], ['Sigue en el equipo', m => si(m.activo !== false)], ['Partidos en acta', m => m.acta.pj], ['Amarillas', m => m.acta.amarillas], ['Rojas', m => m.acta.rojas],
    ['Multas', m => m.suyas.length], ['Importe de multas', m => total(m.suyas), 'euros'], ['Multas por pagar', m => total(m.deben), 'euros'],
    ['Móvil vinculado desde', m => moviles.get(`t${m.id}`), 'hora']], { tabla: 'cuerpo_tecnico', privada: 'Todos, menos los móviles' });

  // ---- Multas y cuotas ------------------------------------------------------------
  grupo = 'Multas y cuotas';
  const multas = [...e.sanciones].sort(porFecha).map(s => ({ ...s, temporada: temporadaDe(s.fecha), quien: multado(e, s), partido: partidos.get(s.partido_id) }));
  const tipo = p => (p?.esTecnico ? 'Cuerpo técnico' : 'Jugador');
  hoja('Multas', 'Todas, de jugadores y cuerpo técnico', multas, [['Temporada', s => s.temporada], ['Fecha', s => s.fecha, 'dia'], ['Persona', s => nombre(s.quien)], ['Apodo', s => s.quien?.apodo], ['Tipo', s => tipo(s.quien)],
    ['Motivo', textoMotivo], ['Dónde', s => CONTEXTOS[s.contexto] ?? s.contexto], ['Jornada', s => s.partido?.jornada], ['Rival', s => s.partido?.rival],
    ['Importe base', s => Number(s.importe_base), 'euros'], ['Recargos', s => s.recargos], ['Importe total', s => Number(s.importe_total), 'euros'],
    ['Sanción deportiva', s => (s.sancion_deportiva === 'NINGUNA' ? '' : DEPORTIVAS[s.sancion_deportiva] ?? s.sancion_deportiva)], ['Pagada', s => si(s.pagada)], ['Fecha de pago', s => s.fecha_pago, 'dia'], ['Observaciones', s => s.observaciones]]);

  const porPersona = agrupar(multas, s => `${s.temporada} ${s.tecnico_id ?? ''} ${s.jugador_id ?? ''}`).map(([, l]) => ({ ...l[0], l, pendientes: l.filter(s => !s.pagada) }))
    .sort((a, b) => recientes(a, b) || total(b.l) - total(a.l));
  hoja('Multas por persona', 'Lo pagado y lo pendiente de cada uno, por temporada', porPersona, [['Temporada', s => s.temporada], ['Persona', s => nombre(s.quien)], ['Tipo', s => tipo(s.quien)], ['Multas', s => s.l.length],
    ['En entrenamiento', s => s.l.filter(m => m.contexto === 'ENTRENAMIENTO').length], ['En partido', s => s.l.filter(m => m.contexto === 'PARTIDO').length],
    ['Importe total', s => total(s.l), 'euros'], ['Pagado', s => total(s.l) - total(s.pendientes), 'euros'], ['Pendiente', s => total(s.pendientes), 'euros'], ['Multas pendientes', s => s.pendientes.length]]);

  const cuotas = [...e.cuotas].sort((a, b) => b.fecha.localeCompare(a.fecha)).map(c => ({ ...c, temporada: temporadaDe(c.fecha), pagos: pagosDe(c.id) }));
  const cobrados = c => c.pagos.filter(p => p.pagado);
  hoja('Cuotas', 'Cuánto se ha cobrado de cada cuota', cuotas, [['Temporada', c => c.temporada], ['Cuota', c => c.concepto], ['Se paga hasta', c => c.fecha, 'dia'], ['Importe por jugador', c => Number(c.importe), 'euros'], ['Les toca', c => c.pagos.length],
    ['Han pagado', c => cobrados(c).length], ['Cobrado', c => suma(cobrados(c)), 'euros'], ['Pendiente', c => suma(c.pagos.filter(p => !p.pagado)), 'euros']], { tabla: 'cuotas' });
  hoja('Pagos de cuotas', 'Quién ha pagado cada cuota y cuándo', cuotas.flatMap(c => c.pagos.map(p => ({ ...p, cuota: c }))), [['Temporada', p => p.cuota.temporada], ['Cuota', p => p.cuota.concepto], ['Se paga hasta', p => p.cuota.fecha, 'dia'], ...elJugador,
    ['Importe', p => Number(p.importe), 'euros'], ['Pagada', p => si(p.pagado)], ['Fecha de pago', p => p.fecha_pago, 'dia']], { tabla: 'cuota_pagos' });

  // ---- Ropa e ideas ----------------------------------------------------
  grupo = 'Ropa e ideas';
  const prendas = [...e.ropa_prendas].map(p => ({ ...p, pedido: pedidoRopa(p.pedido_id), cuenta: recuento(p.id) })).filter(p => p.pedido)
    .sort((a, b) => b.pedido.temporada.localeCompare(a.pedido.temporada) || a.pedido.nombre.localeCompare(b.pedido.nombre, 'es') || a.orden - b.orden);
  hoja('Pedido de ropa', 'Cuántas de cada talla hay que pedir de cada prenda', prendas, [['Temporada', p => p.pedido.temporada], ['Pedido', p => p.pedido.nombre], ['Prenda', p => p.nombre], ['Tipo', p => TIPOS[p.tipo]?.texto],
    ['Para quién es', p => GRUPOS[p.para]?.texto], ['Le toca a cada uno', p => si(p.incluida)], ['Precio', p => (p.precio == null ? null : Number(p.precio)), 'euros'], ['Unidades', p => p.cuenta.total],
    ['Por tallas', p => p.cuenta.tallas.map(([t, n]) => `${n} ${t}`).join(' · ')], ['Sin talla', p => p.cuenta.sinTalla]], { tabla: 'ropa_prendas' });
  hoja('Ropa por jugador', 'Qué le toca a cada uno, su talla y cómo va', e.ropa_entregas.map(x => ({ ...x, jugador: jugadores.get(x.jugador_id), prenda: prendaRopa(x.prenda_id) })).filter(x => x.prenda)
    .map(x => ({ ...x, pedido: pedidoRopa(x.prenda.pedido_id) })).sort((a, b) => suPlantilla(a, b) || a.prenda.orden - b.prenda.orden), [...elJugador, ['Pedido', x => x.pedido?.nombre], ['Prenda', x => x.prenda.nombre],
    ['Talla', x => tallaDe(x)], ['Unidades', x => x.cantidad], ['Cómo va', x => ESTADOS_ROPA[x.estado]], ['Encargado el', x => x.encargada_el, 'dia'], ['Recibido el', x => x.recibida_el, 'dia'], ['Entregado el', x => x.entregada_el, 'dia'], ['Su nota (1 a 5)', x => x.nota]], { tabla: 'ropa_entregas' });
  const tallas = new Map(e.ropa_tallas.map(t => [t.jugador_id, t]));
  hoja('Tallas', 'Las tallas de cada jugador', e.jugadores.filter(j => j.activo || tallas.has(j.id)).sort(porPlantilla).map(j => ({ jugador: j, t: tallas.get(j.id) })), [...elJugador, ['Dorsal', x => x.jugador.dorsal],
    ['Arriba', x => x.t?.superior], ['Abajo', x => x.t?.inferior]], { tabla: 'ropa_tallas' });
  const personales = new Map((e.ropa_personales ?? []).map(p => [p.id, p]));
  hoja('Pedidos personales', 'Lo que pide cada jugador por su cuenta, prenda a prenda', (e.ropa_personal_lineas ?? []).map(l => ({ ...l, p: personales.get(l.personal_id) })).filter(l => l.p)
    .map(l => ({ ...l, jugador: jugadores.get(l.p.jugador_id) })).sort((a, b) => (b.p.created_at ?? '').localeCompare(a.p.created_at ?? '') || suPlantilla(a, b)),
  [...elJugador, ['Fecha', l => l.p.created_at, 'hora'], ['Prenda', l => l.nombre], ['Tipo', l => TIPOS[l.tipo]?.texto], ['Talla', l => l.talla], ['Dorsal', l => l.dorsal], ['Unidades', l => l.cantidad],
    ['Precio', l => (l.precio == null ? null : Number(l.precio)), 'euros'], ['Cómo va', l => ESTADOS_PERSONAL[l.p.estado]], ['Encargado el', l => l.p.encargado_el, 'dia'], ['Recibido el', l => l.p.recibido_el, 'dia'], ['Entregado el', l => l.p.entregado_el, 'dia'], ['Total del pedido', l => (l.p.importe == null ? null : Number(l.p.importe)), 'euros'], ['Nota', l => l.p.nota]], { tabla: 'ropa_personales' });
  hoja('Ideas', 'Ideas para mejorar el club y sus votos', [...e.club_ideas].sort((a, b) => votosDe(b.id).length - votosDe(a.id).length), [['Idea', i => i.titulo], ['Por qué', i => i.detalle], ['Tema', i => TEMAS[i.tema]?.[0]],
    ['Propuesta por', i => (dueno(i) ? nombre(persona(dueno(i))) : 'Gestores')], ['Situación', i => ESTADOS_IDEA[i.estado]], ['Votos', i => votosDe(i.id).length], ['Fecha', i => i.created_at, 'hora']], { tabla: 'club_ideas' });

  if (e.club_canciones?.length) hoja('Música', 'La lista del vestuario', e.club_canciones.map(c => ({ ...c, jugador: jugadores.get(c.jugador_id) })), [...elJugador, ['Canción', c => c.titulo], ['Artista', c => c.artista], ['Fecha', c => c.created_at, 'hora']], { tabla: 'club_canciones' });

  // ---- Partidos --------------------------------------------------------------------
  grupo = 'Partidos';
  const hechos = new Set(jugados(e.partidos).map(p => p.id));
  const calendario = [...e.partidos].sort(porFecha).map(p => ({ ...p, citados: e.participaciones.filter(x => x.partido_id === p.id && x.convocado), leidas: p.convocatoria_publicada_at ? lecturas(p) : null }));
  hoja('Partidos', 'Liga, copa y amistosos, con su convocatoria', calendario, [...elPartido(p => p), ['Casa o fuera', p => (p.local_visitante === 'LOCAL' ? 'Casa' : 'Fuera')],
    ['Goles a favor', p => p.goles_favor], ['Goles en contra', p => p.goles_contra], ['Resultado', p => hechos.has(p.id) && p.goles_favor != null && RESULTADO[resultado(p)]], ['Estado', p => ESTADO_PARTIDO[p.estado] ?? p.estado], ['Campo', p => p.campo_manual || p.campo],
    ['Hora de la convocatoria', p => p.hora_convocatoria?.slice(0, 5)], ['Lugar de la convocatoria', p => p.lugar_convocatoria], ['Convocatoria publicada', p => p.convocatoria_publicada_at, 'hora'], ['Convocados', p => p.citados.length], ['Han leído la convocatoria', p => p.leidas?.size]]);

  // Convocados, quien la leyó sin ir convocado y, si no se ha jugado, la plantilla que falta por leerla.
  const citas = calendario.filter(p => p.citados.length || p.leidas).flatMap(p => {
    const dentro = new Map(p.citados.map(x => [x.jugador_id, x]));
    const ids = new Set([...dentro.keys(), ...(p.leidas?.keys() ?? []), ...(p.leidas && p.estado !== 'JUGADO' ? e.jugadores.filter(j => j.activo).map(j => j.id) : [])]);
    return [...ids].map(id => ({ partido: p, jugador: jugadores.get(id), cita: dentro.get(id), leida: p.leidas?.get(id) })).sort((a, b) => !!b.cita - !!a.cita || suPlantilla(a, b));
  });
  hoja('Convocatorias', 'Quién iba convocado y cuándo confirmó que la había leído', citas, [...elPartido(x => x.partido), ...elJugador, ['Convocado', x => si(x.cita)], ['Titular', x => x.cita && si(x.cita.titular)],
    ['Leída', x => (x.leida ? 'Sí' : !x.partido.leidas ? '' : x.jugador?.juvenil ? 'No le toca' : 'No')], ['Leída el', x => x.leida, 'hora']]);

  hoja('Disponibilidad', 'Lo que ha dicho cada jugador de cada partido', conPartido(e.disponibilidad).sort((a, b) => porFecha(a.partido, b.partido) || suPlantilla(a, b)), [...elPartido(d => d.partido), ...elJugador,
    ['Respuesta', d => ESTADOS[d.estado]?.[2] ?? d.estado], ['Nota', d => d.nota], ['Lo apuntó', d => (d.por_gestor ? 'Un gestor' : 'El jugador')], ['Respondido', d => d.respondido_at, 'hora']], { privada: true, tabla: 'disponibilidad' });

  // ---- Estadísticas -------------------------------------------------------------------
  grupo = 'Estadísticas';
  const apuntes = APUNTES.map(a => [a.texto, x => x[a.campo] ?? 0]);
  const actuaciones = conPartido(e.participaciones).sort((a, b) => porFecha(a.partido, b.partido) || b.titular - a.titular || porPuesto(a, b));
  hoja('Estadísticas por partido', 'Minutos, goles, asistencias, tarjetas y demás, partido a partido', actuaciones, [...elPartido(x => x.partido), ...elJugador,
    ['Dorsal', x => x.dorsal], ['Convocado', x => si(x.convocado)], ['Titular', x => si(x.titular)], ['Capitán', x => si(x.capitan)], ['Minutos', x => x.minutos], ['Entra (min)', x => x.minuto_entrada], ['Sale (min)', x => x.minuto_salida],
    ['Goles', x => x.goles], ['Goles de penalti', x => x.goles_penalti], ...apuntes, ['Amarillas', x => x.amarillas], ['Rojas', x => Number(expulsado(x))], ['Acta', x => (x.origen === 'RFFM' ? 'RFFM' : 'Manual')]]);
  const totales = ps => temporadas(e).flatMap(t => estadisticas(e, ps.filter(p => p.temporada === t)).map(s => ({ ...s, temporada: t }))).sort((a, b) => recientes(a, b) || b.minutos - a.minutos);
  const deTotales = [['Temporada', s => s.temporada], ...elJugador, ['Posición', s => s.jugador && demarcacion(s.jugador)], ['Convocatorias', s => s.convocatorias], ['Partidos', s => s.partidos], ['Titular', s => s.titular], ['Suplente', s => s.suplente],
    ['Minutos', s => s.minutos], ['Goles', s => s.goles], ...apuntes, ['Amarillas', s => s.amarillas], ['Rojas', s => s.rojas]];
  hoja('Totales sin amistosos', 'Suma de cada jugador por temporada, en liga y copa', totales(deLiga), deTotales);
  hoja('Totales de amistosos', 'La misma suma, solo de los amistosos', totales(e.partidos.filter(esAmistoso)), deTotales);

  // Quién estuvo en el banquillo de cada partido y sus tarjetas.
  const fichas = new Map(e.cuerpo_tecnico.map(m => [m.rffm_codigo, m]));
  hoja('Cuerpo técnico por partido', 'Quién estuvo en el banquillo, con sus tarjetas', conPartido(e.tecnicos_partido).sort((a, b) => porFecha(a.partido, b.partido)), [...elPartido(t => t.partido),
    ['Técnico', t => fichas.get(t.rffm_tecnico)?.nombre ?? t.nombre], ['Función', t => (t.funcion === 'OTRO' ? t.detalle ?? 'Técnico' : FUNCION_ACTA[t.funcion])], ['Amarillas', t => t.amarillas ?? 0], ['Rojas', t => Number(expulsado(t))]], { tabla: 'tecnicos_partido' });

  // ---- Entrenos (js/entrenos/datos.js: se piden aparte) ----------------------------------
  grupo = 'Entrenos';
  const deEntrenos = { privada: true, falta: entrenos.cargado ? '' : entrenos.error ?? 'No se han podido leer' };
  const sesiones = [...entrenos.entrenamientos].sort(porFecha).map(s => ({ ...s, temporada: temporadaEn(s.fecha), bloques: bloquesDe(s.id), gente: s.cancelado ? [] : enEntreno(s) }));
  // De los que aún no se han hecho, solo lo que alguien ya ha dicho o marcado: el resto no se sabe.
  const hecha = s => aFecha(s.fecha) <= ahora;
  const cuantos = (s, k) => (s.cancelado || !hecha(s) ? '' : s.gente.filter(a => a.estado === k).length);
  const elEntreno = [['Temporada', x => x.sesion.temporada], ['Fecha', x => x.sesion.fecha, 'hora'], ['Entreno', x => x.sesion.titulo]];
  hoja('Entrenos', 'Sesiones, con su valoración y cuántos vinieron', sesiones, [['Temporada', s => s.temporada], ['Fecha', s => s.fecha, 'hora'], ['Entreno', s => s.titulo], ['Objetivo', s => s.objetivo], ['Lugar', s => s.lugar], ['Duración (min)', s => s.duracion], ['Suspendido', s => si(s.cancelado)],
    ['Ejercicios', s => s.bloques.length], ['Minutos de ejercicios', s => sumaMinutos(s.bloques)], ['Vienen', s => cuantos(s, 'VIENE')], ['Al margen', s => cuantos(s, 'MARGEN')], ['No vienen', s => cuantos(s, 'FALTA')], ['Valoración (1 a 5)', s => s.valoracion], ['Notas', s => s.notas]], deEntrenos);
  // Sin marcar se da por que viene, igual que en la app: la última columna dice de dónde sale cada dato.
  const origen = a => (a.marcado ? 'Lo marcó un gestor' : a.baja ? `De baja: ${a.baja.toLowerCase()}` : a.aviso?.estado === 'NO' ? 'Lo avisó el jugador' : 'Sin marcar: se da por que viene');
  hoja('Asistencia a entrenos', 'Quién fue a cada entreno', sesiones.flatMap(s => s.gente.filter(a => hecha(s) || a.marcado || a.aviso).map(a => ({ ...a, sesion: s }))), [...elEntreno, ...elJugador,
    ['Asistencia', a => ASISTENCIA[a.estado] ?? a.estado], ['Llegó tarde', a => (a.estado === 'VIENE' ? si(a.tarde) : '')], ['Por qué no vino', a => a.razon && porQue(a.razon)], ['De dónde sale', origen], ['Respuesta del jugador', a => a.aviso && (ESTADOS[a.aviso.estado]?.[2] ?? a.aviso.estado)], ['Nota del jugador', a => a.aviso?.nota]], deEntrenos);
  const pasadas = sesiones.filter(s => !s.cancelado && finDe(s) <= ahora);
  const enPizarra = new Map();
  pasadas.forEach(s => s.bloques.forEach(b => (b.jugadores ?? []).forEach(id => { const k = `${s.temporada} ${id}`; enPizarra.set(k, (enPizarra.get(k) ?? 0) + b.minutos); })));
  const asistencia = agrupar(pasadas.flatMap(s => s.gente.map(a => ({ jugador: a.jugador, estado: a.estado, excusado: excusado(a), temporada: s.temporada }))), a => `${a.temporada} ${a.jugador.id}`)
    .map(([k, l]) => ({ ...l[0], n: l.length, vino: l.filter(a => a.estado === 'VIENE').length, margen: l.filter(a => a.estado === 'MARGEN').length, lesion: l.filter(a => a.excusado).length, minutos: enPizarra.get(k) ?? 0 }))
    .map(a => ({ ...a, parte: a.n > a.lesion ? a.vino / (a.n - a.lesion) : null })) // los de la lesión o enfermedad no restan
    .sort((a, b) => recientes(a, b) || (b.parte ?? -1) - (a.parte ?? -1) || suPlantilla(a, b));
  hoja('Asistencia por jugador', 'Entrenos ya hechos: a cuántos fue cada uno', asistencia, [['Temporada', a => a.temporada], ...elJugador, ['Entrenos', a => a.n], ['Vino', a => a.vino], ['Al margen', a => a.margen], ['No vino', a => a.n - a.vino - a.margen], ['Lesión o enfermedad (no cuentan en el %)', a => a.lesion],
    ['% de asistencia', a => (a.parte == null ? null : Math.round(a.parte * 100))], ['Minutos en pizarra', a => a.minutos]], deEntrenos);
  const deEjercicio = [['Ejercicio', b => b.nombre], ['Tipo', b => CATEGORIAS[b.categoria]?.[0] ?? b.categoria], ['Minutos', b => b.minutos], ['Intensidad', b => INTENSIDAD[b.intensidad] ?? b.intensidad], ['Descripción', b => b.descripcion]];
  hoja('Ejercicios de entrenos', 'Lo que se hizo en cada sesión', sesiones.flatMap(s => s.bloques.map((b, i) => ({ ...b, sesion: s, puesto: i + 1 }))), [...elEntreno, ['Orden', b => b.puesto], ...deEjercicio,
    ['Jugadores en la pizarra', b => (b.jugadores ?? []).map(id => jugadores.get(id)).sort(porPlantilla).map(alias).join(', ')]], deEntrenos);
  hoja('Mis ejercicios', 'La biblioteca de ejercicios del equipo', [...entrenos.ejercicios].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), deEjercicio, deEntrenos);

  // ---- Eventos -------------------------------------------------------------------------------
  grupo = 'Eventos';
  const eventos = [...e.eventos].sort((a, b) => aFecha(a.fecha ?? a.created_at) - aFecha(b.fecha ?? b.created_at)).map(x => ({ ...x, cuenta: ev.cuenta(x), menu: ev.decidida(x.id, 'PLAN'), donde: ev.sitio(x), grupos: ev.asistentes(x.id), gente: ev.invitados(x) }));
  const situacionEvento = x => (x.cancelado ? 'Cancelado' : !x.publicado_at ? 'Borrador' : ev.terminado(x) ? 'Terminado' : 'Publicado');
  // Si se paga algo: { le toca, ha pagado } de cada persona que va.
  const cobra = x => !x.cancelado && x.cuenta.cada > 0;
  const pagadores = x => (cobra(x) ? [...x.grupos.van, ...x.gente.filter(i => i.paga)] : []);
  const elEvento = [['Evento', x => x.evento.titulo], ['Fecha', x => x.evento.fecha, 'hora']];
  hoja('Eventos', 'Comidas, cenas y otros planes, con su cuenta', eventos, [['Evento', x => x.titulo], ['Tipo', x => tipoDe(x).texto], ['Fecha', x => x.fecha, 'hora'], ['Situación', situacionEvento], ['Lugar', x => x.donde.lugar], ['Dirección', x => x.donde.direccion], ['Descripción', x => x.descripcion], ['Se responde hasta', x => x.limite, 'hora'],
    ['Menú o plan', x => x.menu?.titulo], ['Van (jugadores)', x => x.grupos.van.length], ['Van (invitados)', x => x.gente.length], ['Dudan', x => x.grupos.dudan.length], ['No van', x => x.grupos.faltan.length],
    ['Precio por persona', x => x.cuenta.precio, 'euros'], ['Pone el bote', x => Number(x.bote), 'euros'], ['Total', x => x.cuenta.todo, 'euros'], ['A pagar cada uno', x => x.cuenta.cada, 'euros'],
    ['Han pagado', x => cobra(x) && pagadores(x).filter(p => p.pagado).length], ['Faltan por pagar', x => cobra(x) && pagadores(x).filter(p => !p.pagado).length], ['Pedido cerrado', x => si(x.platos_cerrados)]], { privada: BORRADORES, tabla: 'eventos' });

  const asistentes = eventos.flatMap(x => {
    const { van, dudan, faltan, sinResponder } = x.grupos;
    const respondido = a => ({ ...a, evento: x, quien: nombre(a.jugador), clase: 'Jugador', respuesta: RESPUESTA[a.estado], va: a.estado === 'VOY', paga: true });
    return [...van.map(respondido),
      ...x.gente.map(i => ({ ...i, evento: x, quien: nombre(i.persona), clase: CARGOS[i.cargo] ?? CARGOS.OTRO, con: i.de_jugador && nombre(jugadores.get(i.de_jugador)), respuesta: RESPUESTA.VOY, va: true })),
      ...[...dudan, ...faltan].map(respondido),
      // Solo mientras se puede responder: después, la plantilla de hoy no es la de entonces.
      ...(x.publicado_at && !x.cancelado && !ev.terminado(x) ? sinResponder.map(j => ({ evento: x, quien: nombre(j), clase: 'Jugador', respuesta: 'Sin responder' })) : [])];
  });
  const enCuenta = a => a.va && cobra(a.evento);
  const platos = p => Object.entries(p ?? {}).map(([g, v]) => `${g}: ${v}`).join(' · ');
  hoja('Asistentes a eventos', 'Jugadores, acompañantes e invitados: respuesta, platos y pago', asistentes, [...elEvento, ['Persona', a => a.quien], ['Quién es', a => a.clase], ['Viene con', a => a.con], ['Respuesta', a => a.respuesta], ['Acompañantes', a => (a.clase === 'Jugador' && a.va ? a.acompanantes : '')],
    ['Platos', a => a.va && platos(a.platos)], ['Le toca pagar', a => (enCuenta(a) ? (a.paga ? a.evento.cuenta.cada : 0) : null), 'euros'], ['Pagado', a => enCuenta(a) && (a.paga ? si(a.pagado) : 'No paga')], ['Respondido', a => a.respondido_at, 'hora']], { privada: BORRADORES, tabla: 'evento_asistencia' });

  const opciones = eventos.flatMap(x => ['FECHA', 'PLAN'].flatMap(c => ev.opciones(x.id, c).map(o => ({ ...o, evento: x, votos: ev.votantes(o).length, ganadora: ev.decidida(x.id, c)?.id === o.id }))));
  const claseDe = o => (o.clase === 'FECHA' ? 'Día' : tipoDe(o.evento).mesa ? 'Menú' : 'Plan');
  hoja('Menús y días', 'Lo que se ha propuesto en cada evento y sus votos', opciones, [...elEvento, ['Se elige', claseDe], ['Opción', o => o.titulo], ['Día propuesto', o => o.fecha, 'hora'], ['Descripción', o => o.descripcion], ['Precio', o => o.precio != null && Number(o.precio), 'euros'], ['Lugar', o => o.lugar],
    ['Carta', o => (o.platos ?? []).map(g => `${g.grupo}: ${g.platos.join(', ')}`).join(' · ')], ['Votos', o => o.votos], ['Elegida', o => si(o.ganadora)]], { privada: BORRADORES, tabla: 'evento_opciones' });
  const porOpcion = new Map(opciones.map(o => [o.id, o]));
  // Los de quien luego dijo que no va no cuentan, igual que en la app.
  const votos = e.evento_votos.filter(v => porOpcion.has(v.opcion_id) && ev.respuesta(v.evento_id, v.jugador_id)?.estado !== 'NO').map(v => ({ ...v, opcion: porOpcion.get(v.opcion_id), evento: porOpcion.get(v.opcion_id).evento, jugador: jugadores.get(v.jugador_id) }))
    .sort((a, b) => opciones.indexOf(a.opcion) - opciones.indexOf(b.opcion) || aFecha(a.votado_at) - aFecha(b.votado_at));
  hoja('Votos de eventos', 'Qué ha votado cada jugador', votos, [...elEvento, ['Se elige', v => claseDe(v.opcion)], ['Opción', v => v.opcion.titulo], ['Día propuesto', v => v.opcion.fecha, 'hora'], ['Jugador', v => nombre(v.jugador)], ['Votado', v => v.votado_at, 'hora']], { privada: BORRADORES, tabla: 'evento_votos' });

  // ---- El grupo (RFFM) --------------------------------------------------------------------------
  grupo = 'El grupo (RFFM)';
  hoja('Clasificación', 'La del grupo, jornada a jornada', [...e.clasificacion].sort((a, b) => recientes(a, b) || b.jornada - a.jornada || a.posicion - b.posicion), [['Temporada', f => f.temporada], ['Jornada', f => f.jornada], ['Puesto', f => f.posicion], ['Equipo', f => f.equipo], ['Puntos', f => f.puntos],
    ['Jugados', f => f.pj], ['Ganados', f => f.pg], ['Empatados', f => f.pe], ['Perdidos', f => f.pp], ['Goles a favor', f => f.gf], ['Goles en contra', f => f.gc], ['Puntos de sanción', f => f.puntos_sancion]], { tabla: 'clasificacion' });
  hoja('Resultados del grupo', 'Todos los partidos de la liga', [...e.partidos_liga].sort((a, b) => recientes(a, b) || a.jornada - b.jornada || (a.fecha ?? '').localeCompare(b.fecha ?? '')), [['Temporada', p => p.temporada], ['Jornada', p => p.jornada], ['Fecha', p => p.fecha, 'dia'], ['Hora', p => p.hora?.slice(0, 5)],
    ['Local', p => p.local], ['Goles local', p => p.goles_local], ['Goles visitante', p => p.goles_visitante], ['Visitante', p => p.visitante]], { tabla: 'partidos_liga' });
  const nombres = new Map(e.clasificacion.map(f => [f.rffm_equipo, f.equipo]));
  hoja('Goleadores', 'Los que publica la RFFM', [...e.goleadores].sort((a, b) => recientes(a, b) || b.goles - a.goles), [['Temporada', g => g.temporada], ['Jugador', g => g.nombre], ['Equipo', g => nombres.get(g.rffm_equipo)], ['Partidos', g => g.partidos], ['Goles', g => g.goles], ['Goles de penalti', g => g.goles_penalti]], { tabla: 'goleadores' });

  return lista;
}

/** Primera hoja: qué hay en las demás, con enlace. Las que no tienen datos no se crean. */
export function indice(lista) {
  const { actualizado, sinConexion } = estado;
  const filas = lista.map(h => ({ ...h, hay: h.filas.length > 0 }));
  if (actualizado) filas.push({ nombre: 'Datos leídos el', cuando: new Date(actualizado).toISOString(), que: sinConexion ? 'Sin conexión: son los últimos guardados en este dispositivo' : '' });
  return { nombre: 'Contenido', filas, columnas: [
    ['Hoja', h => (h.hay ? { hoja: h.nombre } : h.nombre)], ['Qué tiene', h => h.que], ['Filas', h => (h.cuando ? '' : h.hay ? h.filas.length : h.falta || 'Sin datos')],
    ['Quién lo ve en la app', h => (h.cuando ? '' : h.privada === true ? 'Solo gestores' : h.privada || 'Todos')], ['Fecha', h => h.cuando, 'hora']] };
}
