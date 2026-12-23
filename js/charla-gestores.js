// Los mensajes entre activos, para los gestores: encenderlos o apagarlos, quién escribe, cuántos y quién es mayor de edad.
// Se guarda en la tabla configuracion (columnas chat_...) y en chat_mayores: lo hace cumplir la base de datos, no la app.
import { estado, config, guardar, refrescar, tablaLeida, edadesChat, confirmarEdades } from './datos.js';
import { edad, porPlantilla, cuerpoActivo, funcionTecnico } from './calculos.js';
import { html, icono, hoja, avatar, alias, mensaje, plural, diaISO, conVolver } from './ui.js';

const LIMITES = { dia: [1, 1000], minuto: [1, 60] }; // los mismos que en la base de datos
const jugadores = () => estado.jugadores.filter(j => j.activo && !j.juvenil).sort(porPlantilla);
const tecnicos = () => cuerpoActivo(estado).filter(m => m.activo !== false);
/** «23 sin confirmar», con lo leído del servidor. */
const resumen = si => {
  const faltan = [...jugadores().map(j => j.id), ...tecnicos().map(m => `t${m.id}`)].filter(id => !si.includes(id)).length;
  return faltan ? `${faltan} sin confirmar: no pueden escribir ni recibir` : 'Todos confirmados';
};

export function ajustesChat() {
  const c = config();
  if (c?.chat_activo === undefined) throw new Error(tablaLeida('configuracion') ? 'Falta poner al día la base de datos: ejecuta 1_base_de_datos.sql.' : 'Sin conexión no se pueden cambiar los mensajes.');
  const interruptor = (nombre, texto, si) => html`<label class="interruptor"><span>${texto}</span><input type="checkbox" role="switch" name="${nombre}" ${si && 'checked'}></label>`;
  const numero = (nombre, texto, valor) => html`<label class="campo"><span>${texto}</span><input name="${nombre}" type="number" inputmode="numeric" required min="${LIMITES[nombre][0]}" max="${LIMITES[nombre][1]}" value="${valor}"></label>`;
  hoja({
    titulo: 'Mensajes', cuerpo: html`<p>Entre dos personas que tengan la app abierta. No se guardan en ningún sitio.</p>
      ${interruptor('activo', 'Mensajes activados', c.chat_activo)}
      <div class="charla-ajustes" data-si>
        <button type="button" class="atajo-preferencias" data-edades>${icono('disponible')}<span><b>Mayores de edad</b><small data-faltan>Solo ellos pueden escribir y recibir</small></span>${icono('siguiente')}</button>
        <fieldset class="campo"><legend>Quién puede escribir</legend><div class="segmentos">${[['TODOS', 'Todos'], ['GESTORES', 'Solo gestores']].map(([v, t]) =>
          html`<label><input type="radio" name="escriben" value="${v}" ${v === c.chat_escriben && 'checked'}><span>${t}</span></label>`)}</div></fieldset>
        <div data-responden>${interruptor('responden', 'Los demás pueden responderles', c.chat_responden)}
          <p class="charla-ayuda">Para escribir, un gestor tiene que elegir su nombre en su cuenta. Se le puede contestar durante 12 horas.</p></div>
        <div class="fila-campos">${numero('dia', 'Mensajes al día', c.chat_dia)}${numero('minuto', 'Por minuto', c.chat_minuto)}</div>
        <p class="charla-ayuda">El límite es para cada persona.</p></div>`,
    alMontar(form) {
      const ver = () => {
        if (!form.activo.checked) for (const i of [form.dia, form.minuto]) if (!i.validity.valid) i.value = i.defaultValue; // ocultos, no pueden impedir guardar
        form.querySelector('[data-si]').hidden = !form.activo.checked;
        form.querySelector('[data-responden]').hidden = form.escriben.value !== 'GESTORES';
      };
      form.addEventListener('change', ver);
      ver();
      const contar = () => edadesChat().then(si => { form.querySelector('[data-faltan]').textContent = resumen(si); }).catch(() => {});
      contar();
      form.querySelector('[data-edades]').addEventListener('click', () => {
        conVolver(() => {}); // se abre encima: al cerrarla sigue aquí lo que se estuviera cambiando
        verEdades().addEventListener('close', contar);
      });
    },
    async alEnviar(d) {
      await guardar('configuracion', { id: c.id, chat_activo: d.has('activo'), chat_escriben: d.get('escriben'), chat_responden: d.has('responden'), chat_dia: Number(d.get('dia')), chat_minuto: Number(d.get('minuto')) });
      mensaje(d.has('activo') ? 'Ajustes guardados' : 'Mensajes desactivados para todos');
    },
  });
}

/** Toda la plantilla en una lista: la fecha de cada uno y si está confirmada. */
export function verEdades() {
  const js = jugadores().sort((a, b) => !a.fecha_nacimiento - !b.fecha_nacimiento), // primero los que ya se pueden confirmar
    ts = tecnicos();
  let si = null, form; // confirmados, según el servidor
  const nota = (fecha, marcado) => { const a = fecha && edad(fecha); return !fecha ? 'Falta su fecha' : a < 18 ? `${a} años: no podrá escribir hasta los 18` : `${a} años${marcado ? '' : ', sin confirmar'}`; };
  const marca = (id, puesto, bloqueada, nombre) => html`<label class="edad-marca"><input type="checkbox" name="ok" value="${id}" ${puesto && 'checked'} ${bloqueada && 'disabled'} aria-label="Confirmar a ${nombre}"><i>${icono('hecho')}</i></label>`;
  return hoja({
    titulo: 'Mayores de edad', boton: 'Guardar',
    cuerpo: html`<p>Revisa la fecha de cada uno y márcalo. Un menor de 18 no podrá escribir ni recibir mensajes, y nadie verá por qué. El día que los cumpla se le activan solos.</p>
      <button type="button" class="boton" data-todos disabled>${icono('hecho')}<span>Marcar los que tienen fecha</span></button>
      <ul class="lista edades">${js.map(j => html`<li class="fila" data-jugador="${j.id}">${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong><small data-nota>${nota(j.fecha_nacimiento, true)}</small>
        <input type="date" value="${j.fecha_nacimiento ?? ''}" min="1940-01-01" max="${diaISO()}" aria-label="Fecha de nacimiento de ${alias(j)}"></span>${marca(j.id, false, true, alias(j))}</li>`)}</ul>
      ${ts.length > 0 && html`<h3>Cuerpo técnico</h3><p class="charla-ayuda">No tienen fecha en la app: al marcarlos dices que son mayores de edad.</p>
      <ul class="lista edades">${ts.map(m => html`<li class="fila" data-tecnico="${m.id}">${avatar(m)}<span class="cuerpo"><strong>${alias(m)}</strong><small>${funcionTecnico(m)}</small></span>${marca(`t${m.id}`, false, true, alias(m))}</li>`)}</ul>`}`,
    alMontar(f0, { fallo }) {
      form = f0;
      const filas = [...form.querySelectorAll('.edades .fila')], enviar = form.querySelector('[data-enviar]'), todos = form.querySelector('[data-todos]');
      const campo = f => f.querySelector('input[type=date]'), casilla = f => f.querySelector('[name=ok]');
      const fechaDe = f => campo(f)?.validity.valid && campo(f).value; // con el año a medio escribir no vale
      const poner = (f, marcar) => {
        const c = casilla(f);
        c.disabled = !!f.dataset.jugador && !fechaDe(f);
        c.checked = marcar && !c.disabled;
        if (f.dataset.jugador) f.querySelector('[data-nota]').textContent = nota(fechaDe(f), c.checked);
        todos.disabled = !filas.some(x => fechaDe(x) && !casilla(x).checked);
      };
      enviar.disabled = true;
      edadesChat().then(r => {
        si = r;
        filas.forEach(f => poner(f, si.includes(casilla(f).value)));
        enviar.disabled = false;
      }).catch(e => fallo(e.message));
      todos.addEventListener('click', () => filas.forEach(f => fechaDe(f) && poner(f, true)));
      // Sin fecha no se puede marcar: el círculo lleva a ponerla.
      form.addEventListener('click', e => {
        const f = e.target.closest('.edad-marca')?.closest('.fila');
        if (!si || !f || !casilla(f).disabled) return;
        campo(f).focus();
        try { campo(f).showPicker(); } catch { /* sin calendario: se escribe */ }
      });
      form.addEventListener('change', e => { const f = e.target.closest('.edades .fila'); if (f) poner(f, e.target.type === 'date' || e.target.checked); }); // quien pone la fecha, la confirma
      form.addEventListener('focusin', e => { if (e.target.type === 'date') e.target.closest('.fila').scrollIntoView({ block: 'nearest' }); });
    },
    async alEnviar(d) {
      const ok = d.getAll('ok'), quitadas = js.filter(j => j.fecha_nacimiento && !form.querySelector(`[data-jugador="${j.id}"] input[type=date]`).value);
      // Solo lo que cambia: así dos gestores a la vez no se pisan.
      const cambios = [
        ...js.filter(j => !quitadas.includes(j)).map(j => ({ jugador: j.id, fecha: form.querySelector(`[data-jugador="${j.id}"] input[type=date]`).value || null, ok: ok.includes(j.id), antes: j.fecha_nacimiento ?? null }))
          .filter(c => c.ok !== si.includes(c.jugador) || (c.fecha && c.fecha !== c.antes)).map(({ antes, ...c }) => c),
        ...ts.map(m => ({ tecnico: m.id, ok: ok.includes(`t${m.id}`) })).filter(c => c.ok !== si.includes(`t${c.tecnico}`)),
      ];
      if (!cambios.length && !quitadas.length) return;
      for (const j of quitadas) await guardar('jugadores', { id: j.id, fecha_nacimiento: null }); // sin fecha, la base de datos le quita la confirmación
      const listos = cambios.length ? await confirmarEdades(cambios) : await edadesChat();
      dispatchEvent(new Event('cdv:edades')); // quien las confirma puede escribir ya, sin esperar
      refrescar();
      mensaje(`${plural(listos.length, 'confirmado')} de ${js.length + ts.length}`);
    },
  });
}
