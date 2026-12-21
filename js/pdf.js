// Escribe un PDF A4 a mano, sin librerías. Cada página es una imagen a toda la hoja (así se
// ve igual en todas partes, con la tipografía y los degradados de la app) y lleva encima el
// mismo texto, invisible, para poder buscarlo y copiarlo.
import { CLUB } from './config.js';

export const ANCHO = 595, ALTO = 842; // A4 en puntos

// Windows-1252, la codificación de las fuentes básicas del PDF, más allá de Latin-1.
const EXTRA = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '′': 39 };
const literal = t => [...t].map(c => {
  const n = EXTRA[c] ?? c.codePointAt(0);
  return n > 255 ? '?' : n < 32 || n > 126 || '()\\'.includes(c) ? `\\${n.toString(8).padStart(3, '0')}` : String.fromCharCode(n);
}).join('');
const utf16 = t => `<FEFF${Array.from({ length: t.length }, (_, i) => t.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;

/** `paginas`: [{ jpeg: Uint8Array, ancho, alto, textos: [{ t, x, y, cuerpo }] }], con x e y en puntos desde arriba. */
export function crearPdf(paginas, titulo) {
  const texto = new TextEncoder(), partes = [], inicios = [];
  let pos = 0;
  const poner = x => { const b = typeof x === 'string' ? texto.encode(x) : x; partes.push(b); pos += b.length; };
  const objeto = (n, ...cuerpo) => { inicios[n] = pos; poner(`${n} 0 obj\n`); cuerpo.forEach(poner); poner('\nendobj\n'); };
  poner('%PDF-1.4\n');
  poner(Uint8Array.of(37, 226, 227, 207, 211, 10)); // marca el fichero como binario
  const hoja = i => 5 + i * 3;
  objeto(1, '<< /Type /Catalog /Pages 2 0 R /Lang (es-ES) >>');
  objeto(2, `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => `${hoja(i)} 0 R`).join(' ')}] >>`);
  objeto(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objeto(4, `<< /Title ${utf16(titulo)} /Creator ${utf16(CLUB.nombre)} >>`);
  paginas.forEach(({ jpeg, ancho, alto, textos }, i) => {
    const n = hoja(i);
    const c = `q ${ANCHO} 0 0 ${ALTO} 0 0 cm /Im Do Q\nBT 3 Tr\n${textos.map(({ t, x, y, cuerpo }) =>
      `/F ${cuerpo.toFixed(1)} Tf 1 0 0 1 ${x.toFixed(1)} ${(ALTO - y).toFixed(1)} Tm (${literal(t)}) Tj`).join('\n')}\nET`;
    objeto(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Contents ${n + 1} 0 R /Resources << /Font << /F 3 0 R >> /XObject << /Im ${n + 2} 0 R >> >> >>`);
    objeto(n + 1, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    objeto(n + 2, `<< /Type /XObject /Subtype /Image /Width ${ancho} /Height ${alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
  });
  const tabla = pos, total = hoja(paginas.length);
  poner(`xref\n0 ${total}\n0000000000 65535 f \n${inicios.slice(1).map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${total} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${tabla}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}
