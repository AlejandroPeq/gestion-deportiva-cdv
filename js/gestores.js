// «Gestores», en la cuenta del superusuario: quién puede editar y quién es cada uno. Solo la ve él.
// Que solo él pueda lo hace cumplir la base de datos (dar_gestor, quitar_gestor y corregir_cuenta): esconder el botón es comodidad.
// Crear un usuario y poner una contraseña pasan por la función gestores de Supabase. La contraseña provisional se ve una vez y no se guarda.
import { GESTORES as G } from './config.js';
import { persona, cuentasGestores, corregirCuenta, darGestor, quitarGestor, claveGestor } from './datos.js';
import { html, icono, hoja, avatar, alias, mensaje, confirmar, conVolver } from './ui.js';
import { abrirPersonas } from './personas.js';

const foto = p => (p ? avatar(p) : html`<span class="avatar">${icono('usuario')}</span>`);
const quien = c => (persona(c.persona) ? `Es ${alias(persona(c.persona))}` : 'Sin unir a nadie');

/** La lista de gestores. `volver`: a dónde lleva «Atrás». */
export async function verGestores(volver) {
  const cuentas = await cuentasGestores();
  const otraVez = () => verGestores(volver).catch(e => mensaje(e.message, { error: true }));
  conVolver(volver);
  hoja({
    titulo: 'Gestores', boton: 'Añadir gestor',
    cuerpo: html`<p>${G.textos.lista}</p>
      <ul class="lista compacta cuentas gestores">${cuentas.map(c => html`<li><button type="button" class="fila" data-gestor="${c.cuenta}">${foto(persona(c.persona))}<span class="cuerpo"><strong>${c.nombre}</strong><small>${c.superusuario ? `${G.nombre} · Tu cuenta` : quien(c)}</small></span>${icono('siguiente')}</button></li>`)}</ul>`,
    alMontar(form, { cerrar }) {
      form.querySelector('.gestores').addEventListener('click', e => {
        const c = cuentas.find(x => x.cuenta === e.target.closest('[data-gestor]')?.dataset.gestor);
        if (c) { cerrar(); conVolver(otraVez); verGestor(c, otraVez); }
      });
    },
    alEnviar() { setTimeout(() => { conVolver(otraVez); formGestor(otraVez); }); },
  });
}

/** Uno: quién es, una contraseña nueva o quitarle el permiso. */
function verGestor(c, volver) {
  const p = persona(c.persona);
  const opcion = (dato, ico, titulo, texto) => html`<button type="button" class="entera" data-${dato}>${icono(ico)}<span><b>${titulo}</b><small>${texto}</small></span>${icono('siguiente')}</button>`;
  hoja({
    titulo: c.nombre, boton: 'Hecho', alEnviar() { setTimeout(volver); },
    extra: !c.superusuario && html`<button type="button" class="boton discreto-peligro" data-quitar>Quitar</button>`,
    cuerpo: html`<div class="gestor-ficha">${foto(p)}<span><strong>${c.correo ?? ''}</strong><small>${c.superusuario ? G.textos.super : 'Gestor del equipo'}</small></span></div>
      <div class="atajos">${opcion('quien', 'usuario', p ? `Es ${alias(p)}` : 'Decir quién es', p ? 'Cambiar o dejar sin nadie' : 'Unir su cuenta a alguien del equipo')}
        ${!c.superusuario && opcion('clave', 'candado', 'Contraseña nueva', 'Si la ha olvidado')}</div>`,
    alMontar(form, { cerrar, fallo }) {
      form.querySelector('[data-quien]').addEventListener('click', () => abrirPersonas({
        titulo: `¿Quién es ${c.nombre}?`, vacia: 'Nadie de la lista', actual: c.persona ?? '',
        async alElegir(id) {
          if (id === (c.persona ?? '')) return;
          try {
            await corregirCuenta(c.cuenta, id);
            cerrar();
            mensaje(id ? `${c.nombre} es ${alias(persona(id))}` : `${c.nombre} ya no está unido a nadie`);
            volver();
          } catch (e) { fallo(e.message); }
        },
      }));
      form.querySelector('[data-clave]')?.addEventListener('click', async () => {
        if (!await confirmar({ titulo: 'Contraseña nueva', boton: 'Crear', peligro: false, texto: `La que tiene ${c.nombre} dejará de valer y la app te dará una provisional para que se la pases.` })) return;
        try { const clave = await claveGestor(c.cuenta); cerrar(); verClave({ ...c, clave }, volver); } catch (e) { fallo(e.message); }
      });
      form.querySelector('[data-quitar]')?.addEventListener('click', async () => {
        if (!await confirmar({ titulo: `Quitar a ${c.nombre}`, boton: 'Quitar', texto: G.textos.quitar })) return;
        try { await quitarGestor(c.cuenta); cerrar(); mensaje(`${c.nombre} ya no es gestor`); volver(); } catch (e) { fallo(e.message); }
      });
    },
  });
}

function formGestor(volver) {
  hoja({
    titulo: 'Añadir gestor', boton: 'Dar permiso',
    cuerpo: html`<p>${G.textos.alta}</p>
      <label class="campo"><span>Nombre</span><input name="nombre" required maxlength="60" autocomplete="off"></label>
      <label class="campo"><span>Correo</span><input name="correo" type="email" required maxlength="254" autocomplete="off" autocapitalize="none" spellcheck="false" data-error="Escribe un correo completo, como nombre@correo.com"></label>`,
    async alEnviar(d) {
      const nombre = d.get('nombre').trim(), correo = d.get('correo').trim();
      if (!nombre) throw new Error('Escribe su nombre.');
      const clave = await darGestor(correo, nombre);
      setTimeout(() => (clave ? verClave({ nombre, correo, clave, nuevo: true }, volver) : (mensaje(`${nombre} ya puede editar. Entra con la contraseña que tenía`), volver())));
    },
  });
}

/** En el móvil abre el menú de compartir; en el ordenador, copia. No usa compartirTexto(), que invita a pegarlo en el grupo. */
async function pasar(texto) {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try { return await navigator.share({ text: texto }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(texto); } catch { throw new Error('No se ha podido copiar en este navegador.'); }
  mensaje('Copiado: envíaselo solo a esa persona');
}

/** La contraseña provisional. No se vuelve a ver: si se pierde, se crea otra. */
function verClave({ nombre, correo, clave, nuevo }, volver) {
  const web = new URL('./', location.href).href;
  hoja({
    titulo: nuevo ? `${nombre} ya puede editar` : 'Contraseña nueva', boton: 'Hecho', alEnviar() { setTimeout(volver); },
    cuerpo: html`<p>${G.textos.clave}</p><dl class="gestor-clave"><div><dt>Correo</dt><dd>${correo}</dd></div><div><dt>Contraseña</dt><dd>${clave}</dd></div></dl>
      <button type="button" class="boton" data-enviar-clave>${icono('compartir')}Compartir con ${nombre}</button>`,
    alMontar(form, { fallo }) {
      form.querySelector('[data-enviar-clave]').addEventListener('click', () =>
        pasar(G.textos.mensaje.replace('{web}', web).replace('{correo}', correo).replace('{clave}', clave)).catch(e => fallo(e.message)));
    },
  });
}
