// Cómo llegar a cada campo. Lo que se ponga aquí manda sobre lo que dice la RFFM.
//
// Para corregir un campo basta con rellenar su `ruta`. Admite tres formas:
//   '40.377678, -3.659818'                 coordenadas: en Google Maps, mantén pulsado el punto y cópialas
//   'https://maps.app.goo.gl/...'          enlace de Compartir de Google Maps
//   'Calle Alhambra 37, 28047 Madrid'      una dirección
// Con `ruta: ''` se usa la ubicación de la RFFM.
//
//   rffm       código del campo en la RFFM: no se cambia, es lo que lo une con el calendario
//   campo      nombre que se enseña en la app
//   equipos    quién juega ahí como local (solo para orientarse, la app no lo usa)
//   direccion  opcional: el texto que se enseña en lugar de la dirección de la RFFM
//
// Para añadir otro campo (por ejemplo, de un amistoso) sin código de la RFFM, quita la línea
// `rffm` y escribe en `campo` el mismo nombre que tenga el partido.

import { SEDE } from './config.js';

export const CAMPOS = [
  {
    // Nuestro campo: se cambia en SEDE, en js/config.js. La RFFM apunta a unos 200 m.
    rffm: SEDE.rffmCampo,
    campo: SEDE.campo,
    equipos: 'CD Vallecas, Españoleto B',
    direccion: SEDE.direccion,
    ruta: SEDE.punto,
  },
  {
    rffm: 613,
    campo: 'José Durán',
    equipos: 'AD Madrid Sur',
    ruta: '40.380167, -3.664824', // la RFFM apunta a unos 130 m
  },
  {
    rffm: 508,
    campo: 'Asoc. Vec. Orcasitas',
    equipos: 'AD Orcasitas C',
    ruta: '40.367059, -3.711456', // la RFFM apunta a unos 290 m
  },
  {
    rffm: 621,
    campo: 'Asoc. Vec. del Pozo',
    equipos: 'Sección Deportiva del Pozo B',
    ruta: '40.369570, -3.657726', // la RFFM apunta a unos 200 m
  },
  {
    rffm: 603,
    campo: 'Pvo. Palomeras',
    equipos: 'Racing de Moratalaz, ADEPO Palomeras B',
    ruta: '',
  },
  {
    rffm: 681029,
    campo: 'Ciudad Dptva. Fund. Rayo Vallecano 2',
    equipos: 'Sport Villa de Vallecas, AD Nueva Castilla',
    ruta: '',
  },
  {
    rffm: 12292303,
    campo: 'Ciudad Dptva. Fund. Rayo Vallecano 4',
    equipos: 'Rayo Vallecano D',
    ruta: '',
  },
  {
    rffm: 12297817,
    campo: 'Los Cármenes 2',
    equipos: 'Madrid Sur Latina B',
    ruta: '',
  },
  {
    rffm: 601,
    campo: 'Pvo. Entrevías 1',
    equipos: 'AD Cosmos Huracán',
    ruta: '',
  },
  {
    rffm: 611,
    campo: 'Pvo. Alberto García',
    equipos: 'Independiente de Vallecas',
    ruta: '',
  },
  {
    rffm: 505,
    campo: 'IDB Parque Lineal del Manzanares - Victoriano González',
    equipos: 'ADC San Fermín B',
    ruta: '',
  },
  {
    rffm: 614,
    campo: 'Santa Eugenia',
    equipos: 'Santa Eugenia 1976',
    ruta: '',
  },
  {
    rffm: 604,
    campo: 'IDB Camino de la Suerte - Antiguo Mar Abierto',
    equipos: 'Atlético Vallecas A',
    ruta: '',
  },
];
