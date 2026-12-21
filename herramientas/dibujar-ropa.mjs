// Dibuja las prendas del club y las guarda como imágenes en resources/ropa/. La app no dibuja ropa:
// carga cada imagen con la ruta que tiene la prenda en js/config.js (ROPA.prendas) y solo pone encima
// el dorsal de cada jugador. Hace falta solo para cambiar un dibujo:
//   node herramientas/dibujar-ropa.mjs
// Otro equipo puede saltarse esto y dejar sus propias fotos o dibujos en resources/ropa/.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { html } from '../js/ui.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

// La equipación que se dibuja: colores y patrocinador (VK).
const EQUIPACION = { azul: ['#2d5be0', '#1d3c9f'], rojo: '#ff3d45', patrocinador: ['VK', 'Aquí se peca', 'BAR RESTAURANTE'] };
const MARCA = { logo: 'ESCUDO', acento: '#ff3d45' };

// La marca (MERCURY, en Google Sans cursiva) y el pecho (Vallecas, con resources/fonts/rotulo-cdv.woff2),
// ya pasados a trazos, porque una imagen no carga letras. [ancho, trazo], con letra de 1 y la base en 0.
const MARCA_LETRAS = [4.8410, 'M0.081 0 0.26 -0.716H0.434L0.4983 -0.213H0.5062L0.822 -0.716H0.997L0.818 0H0.684L0.7723 -0.353L0.81 -0.472H0.802L0.502 0H0.397L0.332 -0.472H0.324L0.3023 -0.353L0.214 0ZM0.98 0 1.159 -0.716H1.613L1.581 -0.588H1.262L1.147 -0.128H1.466L1.434 0ZM1.1285 -0.294 1.1605 -0.422H1.5075L1.4755 -0.294ZM1.566 0 1.745 -0.716H2.006Q2.078 -0.716 2.1242 -0.687Q2.1705 -0.658 2.1877 -0.607Q2.205 -0.556 2.1885 -0.49Q2.1762 -0.441 2.1456 -0.4005Q2.115 -0.36 2.0721 -0.3305Q2.0292 -0.301 1.9777 -0.285Q1.9263 -0.269 1.8722 -0.269H1.7082L1.7392 -0.393H1.9242Q1.9552 -0.393 1.9815 -0.406Q2.0077 -0.419 2.0269 -0.4415Q2.046 -0.464 2.053 -0.492Q2.0595 -0.518 2.0536 -0.5405Q2.0477 -0.563 2.0282 -0.577Q2.0088 -0.591 1.9757 -0.591H1.8487L1.701 0ZM1.8053 -0.325H1.9632L2.106 -0.008L2.104 0H1.949ZM2.54 0.016Q2.461 0.016 2.3996 -0.0125Q2.3382 -0.041 2.3 -0.092Q2.2617 -0.143 2.2502 -0.211Q2.2387 -0.279 2.2585 -0.358Q2.2782 -0.437 2.3237 -0.505Q2.3692 -0.573 2.433 -0.624Q2.4967 -0.675 2.5724 -0.7035Q2.648 -0.732 2.727 -0.732Q2.784 -0.732 2.8286 -0.7185Q2.8732 -0.705 2.9072 -0.679Q2.9412 -0.653 2.9657 -0.615L2.8477 -0.523Q2.833 -0.548 2.812 -0.566Q2.791 -0.584 2.7625 -0.594Q2.734 -0.604 2.696 -0.604Q2.629 -0.604 2.5669 -0.5735Q2.5047 -0.543 2.459 -0.488Q2.4132 -0.433 2.3945 -0.358Q2.376 -0.284 2.3941 -0.2285Q2.4122 -0.173 2.4591 -0.1425Q2.506 -0.112 2.573 -0.112Q2.633 -0.112 2.6857 -0.137Q2.7385 -0.162 2.7855 -0.206L2.8587 -0.115Q2.8132 -0.073 2.7619 -0.0435Q2.7105 -0.014 2.6547 0.001Q2.599 0.016 2.54 0.016ZM3.215 0.016Q3.131 0.016 3.0775 -0.02Q3.024 -0.056 3.0064 -0.1235Q2.9887 -0.191 3.0122 -0.285L3.12 -0.716H3.254L3.1442 -0.277Q3.1325 -0.2299 3.1391 -0.1924Q3.1457 -0.155 3.1729 -0.1335Q3.2 -0.112 3.2473 -0.112Q3.2947 -0.112 3.3322 -0.1335Q3.3696 -0.1549 3.395 -0.1924Q3.4205 -0.2299 3.4322 -0.277L3.542 -0.716H3.676L3.5682 -0.285Q3.546 -0.1961 3.495 -0.128Q3.444 -0.06 3.3725 -0.022Q3.301 0.016 3.215 0.016ZM3.65 0 3.829 -0.716H4.09Q4.162 -0.716 4.2082 -0.687Q4.2545 -0.658 4.2717 -0.607Q4.289 -0.556 4.2725 -0.49Q4.2603 -0.441 4.2296 -0.4005Q4.199 -0.36 4.1561 -0.3305Q4.1132 -0.301 4.0617 -0.285Q4.0103 -0.269 3.9562 -0.269H3.7923L3.8232 -0.393H4.0083Q4.0393 -0.393 4.0655 -0.406Q4.0918 -0.419 4.1109 -0.4415Q4.13 -0.464 4.137 -0.492Q4.1435 -0.518 4.1376 -0.5405Q4.1318 -0.563 4.1122 -0.577Q4.0927 -0.591 4.0598 -0.591H3.9327L3.785 0ZM3.8893 -0.325H4.0473L4.19 -0.008L4.188 0H4.033ZM4.459 0 4.5572 -0.393H4.6923L4.594 0ZM4.397 -0.716H4.558L4.6413 -0.477H4.6493L4.847 -0.716H5.01L4.6772 -0.333H4.5423Z'];
const PECHO_LETRAS = [3.1990, 'M0.419 0.064Q0.396 0.076 0.37 0.076Q0.338 0.072 0.3085 0.06Q0.279 0.048 0.265 0.031Q0.257 -0.018 0.252 -0.059Q0.247 -0.1 0.244 -0.1365Q0.241 -0.173 0.24 -0.2065Q0.239 -0.24 0.239 -0.274Q0.239 -0.319 0.24 -0.369Q0.241 -0.419 0.2425 -0.4755Q0.244 -0.532 0.245 -0.5965Q0.246 -0.661 0.246 -0.737Q0.259 -0.737 0.285 -0.7295Q0.311 -0.722 0.3365 -0.712Q0.362 -0.702 0.382 -0.6915Q0.402 -0.681 0.404 -0.674Q0.394 -0.646 0.3865 -0.601Q0.379 -0.556 0.3745 -0.501Q0.37 -0.446 0.368 -0.385Q0.366 -0.324 0.366 -0.264Q0.366 -0.219 0.367 -0.1835Q0.368 -0.148 0.3695 -0.1195Q0.371 -0.091 0.374 -0.0665Q0.377 -0.042 0.381 -0.018Q0.409 -0.103 0.4425 -0.188Q0.476 -0.273 0.5115 -0.3515Q0.547 -0.43 0.582 -0.498Q0.617 -0.566 0.6485 -0.6165Q0.68 -0.667 0.705 -0.6965Q0.73 -0.726 0.746 -0.728Q0.757 -0.726 0.7695 -0.7195Q0.782 -0.713 0.793 -0.704Q0.804 -0.695 0.813 -0.684Q0.822 -0.673 0.827 -0.662Q0.79 -0.649 0.7475 -0.601Q0.705 -0.553 0.662 -0.4855Q0.619 -0.418 0.5785 -0.3385Q0.538 -0.259 0.5055 -0.183Q0.473 -0.107 0.45 -0.041Q0.427 0.025 0.419 0.064ZM1.059 -0.404Q1.069 -0.404 1.0825 -0.4005Q1.096 -0.397 1.107 -0.3915Q1.118 -0.386 1.1255 -0.38Q1.133 -0.374 1.133 -0.369Q1.113 -0.327 1.096 -0.2845Q1.079 -0.242 1.067 -0.203Q1.055 -0.164 1.0485 -0.13Q1.042 -0.096 1.042 -0.071Q1.042 -0.043 1.048 -0.0245Q1.054 -0.006 1.068 0.002Q1.056 0.01 1.037 0.015Q1.018 0.02 1.003 0.02Q0.949 0.02 0.949 -0.054Q0.949 -0.111 0.987 -0.21Q0.967 -0.164 0.941 -0.1235Q0.915 -0.083 0.888 -0.052Q0.861 -0.021 0.8335 -0.0015Q0.806 0.018 0.783 0.022Q0.746 0.02 0.723 -0.0135Q0.7 -0.047 0.7 -0.099Q0.7 -0.155 0.724 -0.217Q0.748 -0.279 0.7855 -0.332Q0.823 -0.385 0.867 -0.4205Q0.911 -0.456 0.952 -0.458Q0.962 -0.455 0.9745 -0.446Q0.987 -0.437 0.9985 -0.425Q1.01 -0.413 1.018 -0.4005Q1.026 -0.388 1.027 -0.379Q0.987 -0.373 0.9445 -0.34Q0.902 -0.307 0.8675 -0.2605Q0.833 -0.214 0.811 -0.161Q0.789 -0.108 0.789 -0.062Q0.789 -0.043 0.803 -0.038Q0.832 -0.044 0.87 -0.0875Q0.908 -0.131 0.962 -0.222Q0.972 -0.24 0.9845 -0.262Q0.997 -0.284 1.01 -0.308Q1.023 -0.332 1.0355 -0.3565Q1.048 -0.381 1.059 -0.404ZM1.183 -0.064Q1.183 -0.108 1.204 -0.1875Q1.225 -0.267 1.263 -0.373Q1.325 -0.542 1.3795 -0.6545Q1.434 -0.767 1.486 -0.83Q1.498 -0.828 1.5155 -0.82Q1.533 -0.812 1.55 -0.8025Q1.567 -0.793 1.5805 -0.783Q1.594 -0.773 1.598 -0.767Q1.52 -0.675 1.461 -0.569Q1.402 -0.463 1.353 -0.326Q1.311 -0.208 1.289 -0.1135Q1.267 -0.019 1.267 0.044Q1.267 0.061 1.267 0.065Q1.267 0.069 1.268 0.073Q1.254 0.071 1.244 0.066Q1.234 0.061 1.231 0.054Q1.229 0.049 1.22 0.0395Q1.211 0.03 1.204 0.025Q1.195 0.019 1.189 -0.0065Q1.183 -0.032 1.183 -0.064ZM1.419 -0.064Q1.419 -0.108 1.44 -0.1875Q1.461 -0.267 1.499 -0.373Q1.561 -0.542 1.6155 -0.6545Q1.67 -0.767 1.722 -0.83Q1.734 -0.828 1.7515 -0.82Q1.769 -0.812 1.786 -0.8025Q1.803 -0.793 1.8165 -0.783Q1.83 -0.773 1.834 -0.767Q1.756 -0.675 1.697 -0.569Q1.638 -0.463 1.589 -0.326Q1.547 -0.208 1.525 -0.1135Q1.503 -0.019 1.503 0.044Q1.503 0.061 1.503 0.065Q1.503 0.069 1.504 0.073Q1.49 0.071 1.48 0.066Q1.47 0.061 1.467 0.054Q1.465 0.049 1.456 0.0395Q1.447 0.03 1.44 0.025Q1.431 0.019 1.425 -0.0065Q1.419 -0.032 1.419 -0.064ZM2.014 -0.414Q2.01 -0.352 1.992 -0.3075Q1.974 -0.263 1.9405 -0.2295Q1.907 -0.196 1.859 -0.169Q1.811 -0.142 1.747 -0.117Q1.747 -0.111 1.7465 -0.1045Q1.746 -0.098 1.746 -0.091Q1.746 -0.078 1.748 -0.064Q1.75 -0.05 1.755 -0.038Q1.76 -0.026 1.769 -0.0185Q1.778 -0.011 1.792 -0.011Q1.819 -0.011 1.845 -0.023Q1.871 -0.035 1.8945 -0.0525Q1.918 -0.07 1.9385 -0.0905Q1.959 -0.111 1.975 -0.128Q1.985 -0.119 1.992 -0.111Q1.947 -0.051 1.8935 -0.0115Q1.84 0.028 1.792 0.039Q1.723 0.031 1.6845 -0.0115Q1.646 -0.054 1.646 -0.114Q1.646 -0.155 1.6575 -0.1975Q1.669 -0.24 1.6895 -0.2795Q1.71 -0.319 1.7375 -0.354Q1.765 -0.389 1.7965 -0.415Q1.828 -0.441 1.8615 -0.456Q1.895 -0.471 1.928 -0.471Q1.974 -0.465 2.014 -0.414ZM1.945 -0.381Q1.918 -0.377 1.889 -0.359Q1.86 -0.341 1.8345 -0.311Q1.809 -0.281 1.788 -0.241Q1.767 -0.201 1.755 -0.155Q1.835 -0.195 1.888 -0.2535Q1.941 -0.312 1.945 -0.381ZM2.066 -0.176Q2.066 -0.233 2.0895 -0.2865Q2.113 -0.34 2.1515 -0.3815Q2.19 -0.423 2.2395 -0.4485Q2.289 -0.474 2.342 -0.474Q2.394 -0.474 2.422 -0.448Q2.45 -0.422 2.45 -0.374Q2.45 -0.351 2.4435 -0.3295Q2.437 -0.308 2.4265 -0.291Q2.416 -0.274 2.402 -0.2635Q2.388 -0.253 2.374 -0.253Q2.362 -0.253 2.3495 -0.2605Q2.337 -0.268 2.329 -0.28Q2.396 -0.341 2.396 -0.391Q2.396 -0.42 2.373 -0.42Q2.353 -0.42 2.323 -0.401Q2.293 -0.382 2.265 -0.351Q2.222 -0.303 2.1995 -0.2445Q2.177 -0.186 2.177 -0.122Q2.177 -0.041 2.213 -0.025Q2.228 -0.027 2.248 -0.034Q2.268 -0.041 2.291 -0.0525Q2.314 -0.064 2.3385 -0.079Q2.363 -0.094 2.386 -0.111Q2.39 -0.108 2.393 -0.102Q2.396 -0.096 2.396 -0.091Q2.379 -0.07 2.357 -0.05Q2.335 -0.03 2.311 -0.0135Q2.287 0.003 2.2645 0.0145Q2.242 0.026 2.225 0.029Q2.192 0.026 2.163 0.0085Q2.134 -0.009 2.1125 -0.037Q2.091 -0.065 2.0785 -0.101Q2.066 -0.137 2.066 -0.176ZM2.825 -0.404Q2.835 -0.404 2.8485 -0.4005Q2.862 -0.397 2.873 -0.3915Q2.884 -0.386 2.8915 -0.38Q2.899 -0.374 2.899 -0.369Q2.879 -0.327 2.862 -0.2845Q2.845 -0.242 2.833 -0.203Q2.821 -0.164 2.8145 -0.13Q2.808 -0.096 2.808 -0.071Q2.808 -0.043 2.814 -0.0245Q2.82 -0.006 2.834 0.002Q2.822 0.01 2.803 0.015Q2.784 0.02 2.769 0.02Q2.715 0.02 2.715 -0.054Q2.715 -0.111 2.753 -0.21Q2.733 -0.164 2.707 -0.1235Q2.681 -0.083 2.654 -0.052Q2.627 -0.021 2.5995 -0.0015Q2.572 0.018 2.549 0.022Q2.512 0.02 2.489 -0.0135Q2.466 -0.047 2.466 -0.099Q2.466 -0.155 2.49 -0.217Q2.514 -0.279 2.5515 -0.332Q2.589 -0.385 2.633 -0.4205Q2.677 -0.456 2.718 -0.458Q2.728 -0.455 2.7405 -0.446Q2.753 -0.437 2.7645 -0.425Q2.776 -0.413 2.784 -0.4005Q2.792 -0.388 2.793 -0.379Q2.753 -0.373 2.7105 -0.34Q2.668 -0.307 2.6335 -0.2605Q2.599 -0.214 2.577 -0.161Q2.555 -0.108 2.555 -0.062Q2.555 -0.043 2.569 -0.038Q2.598 -0.044 2.636 -0.0875Q2.674 -0.131 2.728 -0.222Q2.738 -0.24 2.7505 -0.262Q2.763 -0.284 2.776 -0.308Q2.789 -0.332 2.8015 -0.3565Q2.814 -0.381 2.825 -0.404ZM3.295 -0.398Q3.294 -0.379 3.2885 -0.3585Q3.283 -0.338 3.275 -0.3215Q3.267 -0.305 3.258 -0.294Q3.249 -0.283 3.241 -0.283Q3.23 -0.284 3.228 -0.298Q3.228 -0.301 3.2305 -0.3075Q3.233 -0.314 3.236 -0.322Q3.239 -0.33 3.2415 -0.338Q3.244 -0.346 3.244 -0.352Q3.244 -0.366 3.2375 -0.3755Q3.231 -0.385 3.22 -0.385Q3.18 -0.385 3.159 -0.335Q3.138 -0.285 3.138 -0.188Q3.138 -0.178 3.139 -0.176Q3.16 -0.177 3.1765 -0.1775Q3.193 -0.178 3.209 -0.178Q3.21 -0.176 3.21 -0.17Q3.21 -0.161 3.206 -0.157Q3.183 -0.152 3.1695 -0.1485Q3.156 -0.145 3.149 -0.142Q3.142 -0.139 3.1405 -0.1355Q3.139 -0.132 3.139 -0.126Q3.139 -0.118 3.1395 -0.11Q3.14 -0.102 3.14 -0.09Q3.14 -0.006 3.0945 0.045Q3.049 0.096 2.968 0.104Q2.954 0.103 2.939 0.096Q2.924 0.089 2.9105 0.078Q2.897 0.067 2.887 0.0535Q2.877 0.04 2.873 0.026Q2.873 -0.012 2.889 -0.0465Q2.905 -0.081 2.9325 -0.1075Q2.96 -0.134 2.9975 -0.1505Q3.035 -0.167 3.079 -0.17Q3.079 -0.195 3.074 -0.219Q3.069 -0.243 3.0635 -0.2655Q3.058 -0.288 3.053 -0.3095Q3.048 -0.331 3.048 -0.352Q3.048 -0.379 3.059 -0.4055Q3.07 -0.432 3.088 -0.4545Q3.106 -0.477 3.13 -0.493Q3.154 -0.509 3.18 -0.515Q3.191 -0.512 3.2095 -0.4975Q3.228 -0.483 3.246 -0.465Q3.264 -0.447 3.278 -0.4285Q3.292 -0.41 3.295 -0.398ZM2.965 0.058Q2.989 0.048 3.0105 0.029Q3.032 0.01 3.048 -0.014Q3.064 -0.038 3.0735 -0.065Q3.083 -0.092 3.083 -0.118Q3.063 -0.115 3.039 -0.0995Q3.015 -0.084 2.994 -0.0625Q2.973 -0.041 2.959 -0.018Q2.945 0.005 2.945 0.022Q2.945 0.044 2.965 0.058Z'];
/** Una palabra centrada en x, con la base en y, `tam` de letra y `largo` de ancho total. */
const redondo = v => +v.toFixed(4);
const palabra = ([ancho, d], { x, y, tam, largo, filo = 0 }) =>
  html`<path d="${d}" transform="translate(${redondo(x - largo / 2)} ${y}) scale(${redondo(largo / ancho)} ${tam})" ${filo ? html`stroke-width="${redondo(filo / tam)}"` : ''}/>`;

// Camiseta y polo, en un lienzo de 200 × 200: mangas raglán y bajo curvo.
const CAMISETA = 'M82 26C92 31 108 31 118 26L146 33C160 38 170 46 178 58L190 84 162 98 152 82 150 176C118 184 82 184 50 176L48 82 38 98 10 84 22 58C30 46 40 38 54 33Z';
const PUNOS = 'M10 84L38 98 41.5 91.5 13.5 77.5ZM190 84L162 98 158.5 91.5 186.5 77.5Z';
const CUELLO = { CAMISETA: 'M80 25C92 33 108 33 120 25L116 22C106 28 94 28 84 22Z', POLO: 'M80 24L100 50 120 24 114 21 100 40 86 21Z' };
// El resto, en un lienzo de 100 × 100 (se dibuja al doble). `ribete`: puños, cuellos y cremalleras en
// el tono claro; `detalle`: costuras en trazo fino.
const FORMAS = {
  SUDADERA: { cuerpo: 'M34 15l8-3c0 9 16 9 16 0l8 3 18 25-3 45H72l-1-40v43H29V45l-1 40H19l-3-45z', ribete: 'M19 81h9v4h-9zM72 81h9v4h-9zM29 84h42v4H29z', detalle: 'M42 12c-4 6-3 14 8 15 11-1 12-9 8-15M37 64h26v14H37z' },
  CHAQUETA: { cuerpo: 'M34 13l8-2 8 6 8-6 8 2 18 27-3 45H72l-1-40v43H29V45l-1 40H19l-3-45z', ribete: 'M49 17h2v71h-2zM19 81h9v4h-9zM72 81h9v4h-9zM42 11l8 6 8-6 1.5 2.5L50 21l-9.5-7.5z', detalle: 'M36 60h9M55 60h9' },
  CHANDAL: { cuerpo: 'M34 13l8-2 8 6 8-6 8 2 18 27-3 45H72l-1-40v43H29V45l-1 40H19l-3-45z', ribete: 'M49 17h2v71h-2zM42 11l8 6 8-6 1.5 2.5L50 21l-9.5-7.5zM21 31l3 .5-5 52-3-.5zM79 31l-3 .5 5 52 3-.5z', detalle: 'M36 60h9M55 60h9' },
  ABRIGO: { cuerpo: 'M33 12l9-3 8 5 8-5 9 3 18 28-3 48H72l-1-42v46H29V46l-1 42H19l-3-48z', ribete: 'M49 14h2v78h-2zM19 84h9v4h-9zM72 84h9v4h-9z', detalle: 'M29 34h42M29 50h42M29 66h42M29 82h42' },
  PANTALON: { cuerpo: 'M22 16h56l7 62-30 5-5-36-5 36-30-5z', ribete: 'M22 16h56v5H22zM17.6 72l29.4 5-.5 3.5-29.4-5zM82.4 72L53 77l.5 3.5 29.4-5z', detalle: 'M50 21v26' },
  MEDIAS: { cuerpo: 'M36 8h24v54c0 8 6 11 14 14l10 4c8 4 6 13-2 13H48c-12 0-14-8-14-16z', ribete: 'M36 8h24v6H36zM36 20h24v4H36zM36 28h24v2H36z', detalle: 'M60 83c4 0 8-2 10-6' },
  MOCHILA: { cuerpo: 'M30 26c0-9 6-15 14-15h12c8 0 14 6 14 15v57c0 5-4 8-9 8H39c-5 0-9-3-9-8z', ribete: 'M25 36h5v42h-5zM70 36h5v42h-5zM34 60h32v4H34z', detalle: 'M44 11c0-7 12-7 12 0M36 64h28v18c0 3-2 5-5 5H41c-3 0-5-2-5-5zM42 22h16' },
  BOLSA: { cuerpo: 'M12 42c0-7 5-11 12-11h52c7 0 12 4 12 11v35c0 5-4 9-9 9H21c-5 0-9-4-9-9z', ribete: 'M12 50h76v4H12z', detalle: 'M36 31c0-14 28-14 28 0M44 54v8h12v-8' },
  OTRA: { cuerpo: 'M18 30l32-16 32 16v40L50 86 18 70z', ribete: '', detalle: 'M18 30l32 16 32-16M50 46v40' },
};
// Tono de cada prenda: [claro, oscuro, banda]. Las prendas claras llevan la banda en azul.
const TONO = { CAMISETA: ['#3d6bff', '#111a40', 'claro'], POLO: ['#8fb4ff', '#3d6bff', 'blanco'], SUDADERA: ['#2a3c8c', '#0b1133', 'claro'],
  CHAQUETA: ['#3d6bff', '#111a40', 'claro'], CHANDAL: ['#3d6bff', '#111a40', 'claro'], ABRIGO: ['#343949', '#0a0b0e', 'claro'],
  PANTALON: ['#1b2a6b', '#0b1133', 'claro'], MEDIAS: ['#c7cef5', '#8fb4ff', 'azul'], MOCHILA: ['#2a3c8c', '#0b1133', 'claro'],
  BOLSA: ['#343949', '#13151a', 'claro'], OTRA: ['#8fb4ff', '#3d6bff', 'blanco'] };
const BANDA = { claro: ['#8fb4ff', '#c9d4ff'], blanco: ['#e8edff', '#ffffff'], azul: ['#3d6bff', '#8fb4ff'] };
// La banda, en el lienzo de 200: ancha y otra fina en paralelo. Medias y calzado, más baja.
const FRANJA = { normal: ['M-10 150L210 40V64L-10 174Z', 'M-10 182L210 72V78L-10 188Z'], bajo: ['M-10 190L210 100V122L-10 212Z', 'M-10 220L210 130V136L-10 226Z'] };

let n = 0;

// ---- Camiseta de partido: la equipación real del club --------------------------------
// Por delante: blanca arriba, con el borde azul en las mangas; pecho azul liso con el borde de pincel,
// bandas laterales en rojo con un filete azul fino y estrellas abajo; la marca, el escudo, el nombre del
// club rotulado en rojo con filo blanco y el patrocinador. Por detrás: toda azul, la bandera de la
// Comunidad de Madrid bajo el cuello (el dorsal lo pone la app, js/ropa/dibujos.js).
// Sin nombre.
const KIT = EQUIPACION, AZUL_KIT = KIT.azul ?? ['#2d5be0', '#1d3c9f'], ROJO_KIT = KIT.rojo ?? MARCA.acento, ESTRELLA = '#4a82ff';
const PUNTAS = (cx, cy, r, giro = 0) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + giro + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
  return `${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`; }).join('L');
const estrellas = lista => lista.map(([x, y, r, g = 0]) => `M${PUNTAS(x, y, r, g)}Z`).join('');
// Las estrellas del pecho: una rejilla irregular desde el patrocinador hasta el bajo, en un azul más claro.
const ESTRELLAS_KIT = estrellas([
  [62, 105, 4.6, .3], [139, 103, 4.4, -.2], [66, 120, 5, -.25], [134, 118, 5, .2], [82, 128, 4.8, .1], [118, 130, 5, -.1], [100, 133, 3.6, .3],
  [60, 136, 4.6, .2], [140, 138, 4.6, -.3], [72, 146, 5.2, -.1], [96, 148, 5, .25], [124, 147, 5.2, .05], [60, 160, 4.8, .35], [86, 162, 5.4, -.2],
  [112, 163, 5, .15], [138, 161, 5, -.25], [72, 177, 5.2, .1], [100, 178, 5.2, -.3], [128, 177, 5.4, .2], [60, 190, 5, -.1], [88, 192, 5, .3],
  [114, 193, 5, -.15], [140, 191, 5, .1]]);
// La bandera de Madrid: siete estrellas, cuatro arriba y tres abajo.
const BANDERA = estrellas([[95.4, 40.6, 1.05], [98.5, 40.6, 1.05], [101.5, 40.6, 1.05], [104.6, 40.6, 1.05], [97, 43.6, 1.05], [100, 43.6, 1.05], [103, 43.6, 1.05]]);
// El borde de pincel del pecho: una pasada de brocha casi horizontal, algo más alta a la izquierda, con el filo
// mordido, dedos que se escapan hacia arriba y salpicaduras sueltas por encima. Siempre sale igual (semilla fija).
const PINCEL = (() => {
  let r = 7; const azar = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const borde = [];
  let dedo = 0;
  for (let x = 58; x <= 143; x += 1.1) {
    dedo = dedo > 0 ? dedo * .45 : azar() < .1 ? 1.4 + azar() * 1.4 : 0;
    const base = 49.5 + (x - 58) * .045;
    borde.push(`${x.toFixed(1)} ${(base + (azar() - .5) * 1.1 - dedo).toFixed(1)}`);
  }
  return `M58 200V53L${borde.join('L')}L143 56V200Z`;
})();
const HEBRAS = 'M61 51.2L54.6 52 61 52.8ZM141.5 53.4L148 54.4 141.5 55ZM66 46.2l2.4-.5.4.9-2.2.4zM73 45.6l1.3-.2.2.6-1.2.1zM96 46.4l2-.3.3.7-1.9.2z'
  + 'M118 47.4l1.6-.2.2.6-1.5.2zM134 48.4l2.6-.4.3.8-2.4.3zM139.5 49.6l1.2-.1.2.5-1.1.1zM83 46.8l3.4-.5-.5.8-2.6.3z';
// Las mangas, enteras en azul, desde la costura del hombro.
const MANGAS = 'M54 33C40 38 30 46 22 58L10 84 38 98 48 82C49.5 64 51 48 55.5 34ZM146 33C160 38 170 46 178 58L190 84 162 98 152 82C150.5 64 149 48 144.5 34Z';
// El cuello redondo: por detrás asoma su reborde y el interior; por delante, el reborde azul.
const CUELLO_KIT = { atras: 'M80 24.5C90 29.5 110 29.5 120 24.5L118 22C108 26.5 92 26.5 82 22Z', dentro: 'M80 24.5C90 29.5 110 29.5 120 24.5L117 26C109 34 91 34 83 26Z',
  delante: 'M78 25C87 38.6 113 38.6 122 25L117 26C109 34 91 34 83 26Z' };

function partido({ clase, detras = false }) {
  const id = `ro-g${++n}`;
  const defs = html`<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2e6f0"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${AZUL_KIT[0]}"/><stop offset="1" stop-color="${AZUL_KIT[1]}"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ROJO_KIT}"/><stop offset="1" stop-color="#d81c35"/></linearGradient>
    <clipPath id="${id}c"><path d="${CAMISETA}"/></clipPath>`;
  const sombra = html`<path d="M48 82L50 180M152 82L150 180" stroke="#000" stroke-opacity=".12" stroke-width="8"/>`;
  const cierre = html`<path d="${CUELLO.CAMISETA}" fill="${AZUL_KIT[1]}"/><path d="${PUNOS}" fill="${AZUL_KIT[1]}"/>
    <path d="${CAMISETA}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>`;
  if (detras) {
    return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
      <path d="${CAMISETA}" fill="url(#${id}b)"/>
      <g clip-path="url(#${id}c)">${sombra}</g>
      ${cierre}
      <rect x="93" y="38" width="14" height="8.6" rx=".4" fill="${ROJO_KIT}"/><path d="${BANDERA}" fill="#fff"/>
    </svg>`;
  }
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
    <path d="${CAMISETA}" fill="url(#${id}w)"/>
    <g clip-path="url(#${id}c)">
      <path d="M50.6 40V200M149.4 40V200" stroke="${AZUL_KIT[0]}" stroke-width=".7"/>
      <path d="${PINCEL}" fill="url(#${id}b)"/><path d="${HEBRAS}" fill="${AZUL_KIT[0]}"/>
      <path d="${ESTRELLAS_KIT}" fill="${ESTRELLA}" opacity=".55"/>
      <path d="M54 200V59.6Q55.3 55.2 58 53V200ZM146 200V59.6Q144.7 55.2 142 53V200Z" fill="url(#${id}r)"/>
      <path d="M54 200V59.6l.9-1.6V200ZM146 200V59.6l-.9-1.6V200Z" fill="#000" opacity=".18"/>
      <path d="${MANGAS}" fill="url(#${id}b)"/>
      <path d="M48 82C49.5 64 51 48 55.5 34M152 82C150.5 64 149 48 144.5 34" fill="none" stroke="#000" stroke-opacity=".12" stroke-width=".8"/>
    </g>
    <path d="${PUNOS}" fill="${AZUL_KIT[1]}"/>
    <path d="${CUELLO_KIT.atras}" fill="${AZUL_KIT[1]}"/><path d="${CUELLO_KIT.dentro}" fill="#d5dbe8"/><path d="${CUELLO_KIT.delante}" fill="${AZUL_KIT[0]}"/>
    <path d="${CAMISETA}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>
    ${html`<g fill="#fff"><path d="M75 60.4L77.6 56 80.2 60.4H78.9L77.6 58.2 76.3 60.4Z"/>
      ${palabra(MARCA_LETRAS, { x: 77.6, y: 64, tam: 3.4, largo: 16 })}</g>`}
    <image href="${MARCA.logo}" x="113.4" y="50.4" width="12" height="16.4"/>
    <g transform="rotate(-7 99 83)" fill="${ROJO_KIT}" stroke="#a8122a" paint-order="stroke">${palabra(PECHO_LETRAS, { x: 99, y: 89, tam: 26, largo: 64, filo: .35 })}</g>
    ${KIT.patrocinador?.length > 0 && html`<g fill="#fff" text-anchor="middle" transform="translate(100 110) scale(.76) translate(-100 -156)">
      <circle cx="100" cy="156" r="20" fill="none" stroke="#fff" stroke-width="1.1"/>
      <g class="ro-serif"><text x="100" y="153" font-size="11" letter-spacing="3.4">${KIT.patrocinador[0]}</text>
        <text x="100" y="160.8" font-size="5.4" font-style="italic">${KIT.patrocinador[1] ?? ''}</text></g>
      <path d="M96.4 141.6H103.6L100 146.4Z"/><path d="M100 146V152.6M98.3 152.8h3.4M101.4 141.2l2.2-3.6" stroke="#fff" stroke-width=".55" fill="none"/>
      <ellipse cx="100" cy="141.3" rx="4.6" ry="1.1" fill="none" stroke="#fff" stroke-width=".4"/>
      <path d="M89 162.6h22" stroke="#fff" stroke-width=".35"/>
      <text x="100" y="166.4" font-size="2.6" letter-spacing=".35">${KIT.patrocinador[2] ?? ''}</text></g>`}
  </svg>`;
}

// ---- Sudadera del club, calcada de la real ---------------------------------------------------------
// Con capucha y forro azul, cordones cruzados con puntas metálicas, bolsillo canguro, la marca bordada
// en blanco a la derecha del pecho, el escudo a la izquierda y, por fuera de cada manga, una cinta con
// filos blancos y el triángulo de la marca repetido. Por detrás: azul liso, capucha y las cintas.
const SUD = {
  cuerpo: 'M60 50C55 60 52 80 52 96V176H148V96C148 80 145 60 140 50L124 45H76Z',
  manga: 'M62 49C50 52 44 60 40 74L18 167 41 169 50 112C51 104 52 100 53 96C55 80 58 62 64 52Z',
  puno: 'M18 166.5L41 168.6 40.2 184.4 17.6 183Z',
  bajo: 'M52 175H148V188.5Q100 191 52 188.5Z',
  capucha: 'M68 53C61 33 73 12 100 6C127 12 139 33 132 53Z',
  forro: 'M82 52C80 36 87 22.6 100 19.6C113 22.6 120 36 118 52L104 64.5H96Z',
  bolsillo: 'M75 138Q100 136.6 125 138L135 175H65Z',
};
// Cinta de la manga, en recto: 7 de ancho y `largo` hacia abajo; se gira para seguir la manga.
function cinta(largo, fondo) {
  const paso = 7.2, n = Math.floor((largo - 2) / paso);
  const tri = Array.from({ length: n }, (_, i) => {
    const y = 1.2 + i * paso, d = i % 2 ? -1 : 1, a = -2.45 * d, b = 2.55 * d, cx = (a + a + b) / 3, cy = y + 3;
    return `<path d="M${a} ${y}L${a} ${y + 6}L${b} ${y + 3}Z" fill="#fff"/><path d="M${cx} ${cy}L${a} ${y}M${cx} ${cy}L${a} ${y + 6}M${cx} ${cy}L${b} ${y + 3}" stroke="${fondo}" stroke-width=".5"/>`;
  }).join('');
  return `<rect x="-3.6" y="0" width="7.2" height="${largo}" fill="${fondo}"/><path d="M-3.1 0V${largo}M3.1 0V${largo}" stroke="#fff" stroke-width=".7"/>${tri}`;
}
const CINTA = cinta(113, '#16399a');
const CINTAS = `<g transform="translate(56 55) rotate(14.04)">${CINTA}</g><g transform="translate(200 0) scale(-1 1)"><g transform="translate(56 55) rotate(14.04)">${CINTA}</g></g>`;
const RIBS = (x0, x1, y0, y1, paso) => Array.from({ length: Math.floor((x1 - x0) / paso) }, (_, i) => `M${x0 + paso / 2 + i * paso} ${y0}V${y1}`).join('');

function sudadera({ clase, detras = false }) {
  const id = `ro-g${++n}`, [a, b] = AZUL_KIT;
  const espejo = d => `<path d="${d}"/><path d="${d}" transform="translate(200 0) scale(-1 1)"/>`;
  const defs = html`<linearGradient id="${id}b" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="#1a3a98"/></linearGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16328a"/><stop offset="1" stop-color="#2450c4"/></linearGradient>
    <clipPath id="${id}c"><path d="${SUD.cuerpo}"/></clipPath>`;
  const mangas = html`<g fill="url(#${id}m)">${html([espejo(SUD.manga)])}</g>
    <g fill="none" stroke="#000" stroke-opacity=".16" stroke-width=".8">${html([espejo('M62 49C58 62 55 80 53 96')])}</g>
    ${html([CINTAS])}
    <g fill="${b}">${html([espejo(SUD.puno)])}</g>
    <g stroke="#000" stroke-opacity=".18" stroke-width=".5">${html([espejo('M21 169V183M24 169.3V183.3M27 169.6V183.5M30 169.8V183.7M33 170V183.9M36 170.3V184.1')])}</g>`;
  const cuerpo = html`<path d="${SUD.cuerpo}" fill="url(#${id}b)"/>
    <g clip-path="url(#${id}c)"><path d="M52 96V176M148 96V176" stroke="#000" stroke-opacity=".14" stroke-width="5"/></g>
    <path d="${SUD.bajo}" fill="${b}"/><path d="${RIBS(52, 148, 176.5, 188, 3)}" stroke="#000" stroke-opacity=".16" stroke-width=".5"/>`;
  if (detras) return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
    ${cuerpo}${mangas}
    <path d="M68 53C61 33 73 12 100 6C127 12 139 33 132 53C124 61 76 61 68 53Z" fill="url(#${id}b)"/>
    <path d="M100 6V57" stroke="#000" stroke-opacity=".2" stroke-width=".7"/>
    <path d="M68 53C76 61 124 61 132 53" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>
  </svg>`;
  // Cordones: salen de cada ojal, se cruzan bajo el cuello y acaban en puntas metálicas.
  const cordon = (d, x, y, g) => html`<path d="${d}" fill="none" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${a}" stroke-width="1.5" stroke-linecap="round"/>
    <rect x="${x - .85}" y="${y}" width="1.7" height="4.4" rx=".6" fill="#9fb2d8" transform="rotate(${g} ${x} ${y})"/><rect x="${x - .85}" y="${y}" width=".6" height="4.4" fill="#fff" opacity=".5" transform="rotate(${g} ${x} ${y})"/>`;
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
    <path d="${SUD.capucha}" fill="url(#${id}b)"/>
    ${cuerpo}
    <path d="M75 138Q100 136.6 125 138L135 175H65Z" fill="#000" opacity=".05"/>
    <path d="M75 138Q100 136.6 125 138" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1"/>
    <path d="M75 138L65 175M125 138L135 175" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".8"/>
    <path d="M75.6 139.6Q100 138.2 124.4 139.6" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".4" stroke-dasharray="1 .8"/>
    ${mangas}
    <path d="${SUD.forro}" fill="url(#${id}f)"/>
    <path d="M82 52C80 36 87 22.6 100 19.6C113 22.6 120 36 118 52L104 64.5H96Z" fill="none" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M84.4 50C83 36 90 22.4 100 21.2C110 22.4 117 36 115.6 50" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.2"/>
    <path d="M79.6 52.5C77.6 34 85 19 100 15.6C115 19 122.4 34 120.4 52.5" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width=".4" stroke-dasharray="1 .8"/>
    <path d="M96 64.5L118 52M104 64.5L82 52" fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".7"/>
    <circle cx="94.6" cy="59.4" r="1.25" fill="${b}"/><circle cx="105.4" cy="59.4" r="1.25" fill="${b}"/>
    ${cordon('M94.6 59.4C96 66 101 70 103.4 78C104.6 82 104.8 86 104.6 88', 104.6, 87.6, 4)}
    ${cordon('M105.4 59.4C104 67 98.6 72 97 80C96.2 84 96.4 89 96.8 92', 96.8, 91.6, -3)}
    ${html`<g fill="#fff"><path d="M76 61.2L79.8 67.6H72.2Z"/><path d="M76 65.4L76 61.2M76 65.4L72.2 67.6M76 65.4L79.8 67.6" stroke="#2d5be0" stroke-width=".42"/>
      ${palabra(MARCA_LETRAS, { x: 76, y: 72.6, tam: 4.2, largo: 19 })}</g>`}
    <image href="${MARCA.logo}" x="115" y="62" width="13.6" height="18.6"/>
  </svg>`;
}

// ---- Abrigo del club, calcado del real ---------------------------------------------------------------
// Plumífero acolchado: capucha, canesú, hombros y parte alta de las mangas en gris; el resto, marino. Entre
// los dos, un vivo blanco que baja suave hacia la cremallera. Escudo a la izquierda del pecho, la marca
// bordada a la derecha y el triángulo de la marca en cada manga. Por detrás, los mismos colores, liso.
const ABR = {
  cuerpo: 'M58 48C52 56 48 72 47 92V183Q100 189 153 183V92C152 72 148 56 142 48L124 42H76Z',
  manga: 'M60 47C46 50 37 60 33 76L15 168 42 172 50 116C51 106 52 100 53 94C55 78 58 62 64 50Z',
  // La parte gris de la manga: del hombro a por debajo del codo, cortada en diagonal.
  mangaGris: 'M60 47C46 50 37 60 33 76L24.4 120 50.6 128 50 116C51 106 52 100 53 94C55 78 58 62 64 50Z',
  puno: 'M15 167L42 171 41.2 184 14.4 181Z',
  canesu: 'M40 40H160V95C140 97 120 100.5 104 101.6H96C80 100.5 60 97 40 95Z',
  vivo: 'M47 95.6C62 97.6 80 100.4 96 101.4M153 95.6C138 97.6 120 100.4 104 101.4',
  capucha: 'M65 52C58 30 73 7 100 5C127 7 142 30 135 52Z',
  hueco: 'M80 46C78 31 87 17 100 16C113 17 122 31 120 46Q100 40 80 46Z',
  cuello: 'M77 47Q100 55 123 47L121 33Q100 39 79 33Z',
};
const GRIS = ['#88898c', '#68696d'], MARINO = ['#1f2d58', '#111936'];
// Pespuntes del acolchado: líneas casi rectas, con la luz justo encima de cada una.
const COSTURAS = [58, 72, 86, 114, 130, 146, 162, 175].map(y => `M40 ${y}Q100 ${y + 2.4} 160 ${y}`).join('');
const COSTURAS_MANGA = [70, 88, 106, 150].map(y => `M10 ${y + 8}L56 ${y}`).join('');
const TRIANGULO = 'M0 -4.2L3.8 2.4H-3.8Z';

function abrigo({ clase, detras = false }) {
  const id = `ro-g${++n}`;
  const espejo = d => `<path d="${d}"/><path d="${d}" transform="translate(200 0) scale(-1 1)"/>`;
  const defs = html`<linearGradient id="${id}g" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${GRIS[0]}"/><stop offset="1" stop-color="${GRIS[1]}"/></linearGradient>
    <linearGradient id="${id}m" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${MARINO[0]}"/><stop offset="1" stop-color="${MARINO[1]}"/></linearGradient>
    <clipPath id="${id}c"><path d="${ABR.cuerpo}"/></clipPath><clipPath id="${id}s">${html([espejo(ABR.manga)])}</clipPath>`;
  const mangas = html`<g fill="url(#${id}m)">${html([espejo(ABR.manga)])}</g>
    <g fill="url(#${id}g)">${html([espejo(ABR.mangaGris)])}</g>
    <g clip-path="url(#${id}s)">
      <g fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".6">${html([espejo(COSTURAS_MANGA)])}</g>
      <g fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2.4" transform="translate(0 1.2)">${html([espejo(COSTURAS_MANGA)])}</g></g>
    <g fill="${MARINO[1]}">${html([espejo(ABR.puno)])}</g>
    <g fill="none" stroke="#000" stroke-opacity=".2" stroke-width=".8">${html([espejo('M60 47C57 62 55 78 53 94')])}</g>
    <g fill="#fff">${html([`<path d="${TRIANGULO}" transform="translate(36.5 110) rotate(12)"/><path d="${TRIANGULO}" transform="translate(163.5 110) rotate(-12)"/>`])}</g>
    <g stroke="url(#${id}g)" stroke-width=".55">${html([`<path d="M36.5 110.2L36.5 106M36.5 110.2L32.8 112.6M36.5 110.2L40.2 112.6" transform="rotate(12 36.5 110)"/><path d="M163.5 110.2L163.5 106M163.5 110.2L159.8 112.6M163.5 110.2L167.2 112.6" transform="rotate(-12 163.5 110)"/>`])}</g>`;
  const cuerpo = html`<path d="${ABR.cuerpo}" fill="url(#${id}m)"/>
    <g clip-path="url(#${id}c)"><path d="${detras ? 'M40 40H160V93C140 97 60 97 40 93Z' : ABR.canesu}" fill="url(#${id}g)"/>
      <path d="${COSTURAS}" transform="translate(0 1.2)" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2.6"/>
      <path d="${COSTURAS}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".6"/>
      <path d="M47 92V183M153 92V183" stroke="#000" stroke-opacity=".18" stroke-width="5"/>
      <path d="${detras ? 'M40 93C60 97 140 97 160 93' : ABR.vivo}" fill="none" stroke="#f2f4f8" stroke-width="1.3"/></g>
    <path d="M47 180Q100 186 153 180V183Q100 189 47 183Z" fill="#000" opacity=".25"/>`;
  if (detras) return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
    ${cuerpo}${mangas}
    <path d="M65 52C58 30 73 7 100 5C127 7 142 30 135 52C126 62 74 62 65 52Z" fill="url(#${id}g)"/>
    <path d="M67 26Q100 32 133 26M63 40Q100 47 137 40" fill="none" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>
    <path d="M100 6V60" stroke="#000" stroke-opacity=".22" stroke-width=".7"/>
    <path d="M65 52C74 62 126 62 135 52" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.2"/>
  </svg>`;
  // Tope del cordón de la capucha: bolita con el cordón en lazo.
  const tope = (x, y) => html`<path d="M${x} ${y - 3}V${y + 5.4}" stroke="#2e3034" stroke-width=".6"/><rect x="${x - 1.3}" y="${y}" width="2.6" height="3.4" rx="1" fill="#2e3034"/><rect x="${x - .9}" y="${y + .5}" width=".7" height="2.4" rx=".3" fill="#fff" opacity=".2"/>`;
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
    <path d="${ABR.capucha}" fill="url(#${id}g)"/>
    <path d="M67 26Q100 32 133 26" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".6"/>
    ${cuerpo}${mangas}
    <path d="${ABR.hueco}" fill="#3a3c41"/><path d="M84 44C83 33 90 22 100 21C110 22 117 33 116 44Q100 39.5 84 44Z" fill="${MARINO[1]}" opacity=".55"/>
    <path d="${ABR.hueco}" fill="none" stroke="${GRIS[0]}" stroke-width="3.4"/>
    <path d="${ABR.cuello}" fill="url(#${id}g)"/><path d="M79 33Q100 39 121 33" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".8"/>
    ${tope(82.5, 40.5)}${tope(117.5, 40.5)}
    <path d="M100 35V184" stroke="${MARINO[1]}" stroke-width="3.6"/><path d="M100 35V184" stroke="#3a4a7c" stroke-width="1.6" stroke-dasharray=".5 .7"/>
    <rect x="98.4" y="36" width="3.2" height="6.4" rx="1" fill="${MARINO[1]}"/><rect x="99.2" y="42" width="1.6" height="4.6" rx=".8" fill="#3a4a7c"/>
    ${html`<g fill="#fff"><path d="M80 76.2L83.8 82.6H76.2Z"/><path d="M80 80.4V76.2M80 80.4L76.2 82.6M80 80.4L83.8 82.6" stroke="${GRIS[1]}" stroke-width=".42"/>
      ${palabra(MARCA_LETRAS, { x: 80, y: 88, tam: 4.2, largo: 19 })}</g>`}
    <image href="${MARCA.logo}" x="111.5" y="70" width="15" height="20.5"/>
  </svg>`;
}

// ---- Pantalones de partido, calcados de los reales -----------------------------------------------------
// Largos y holgados, con cintura elástica fruncida y cordón con puntas. La marca bordada abajo en la
// pernera izquierda: blanca en el azul, marino en el blanco, que además lleva un ribete azul en el bajo.
const PAN = {
  cuerpo: 'M50 42H150L160 161Q131 167 104 163L100 106 96 163Q69 167 40 161Z',
  cintura: 'M50 40H150L151.2 56H48.8Z',
  bajo: 'M40 161Q69 167 96 163M104 163Q131 167 160 161',
};
const FRUNCE = Array.from({ length: 33 }, (_, i) => `M${51.5 + i * 3} ${41.5 + (i % 2) * .6}V${54.5 - (i % 3) * .5}`).join('');
const PANTALONES = {
  PANTALON_AZUL: { tela: ['#2d5be0', '#1d3c9f'], cordon: ['#1d3c9f', '#3d6bff'], marca: '#fff', ribete: null },
  PANTALON_BLANCO: { tela: ['#ffffff', '#dde2ec'], cordon: ['#aab3c6', '#ffffff'], marca: '#141e40', ribete: '#2d5be0' },
};

function pantalon(tipo, { clase }) {
  const id = `ro-g${++n}`, c = PANTALONES[tipo], claro = tipo === 'PANTALON_BLANCO';
  const sombra = claro ? '#5a6788' : '#000';
  const cordon = (d, x, y, g) => html`<path d="${d}" fill="none" stroke="${c.cordon[0]}" stroke-width="2.1" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c.cordon[1]}" stroke-width="1.2" stroke-linecap="round"/>
    <rect x="${x - .7}" y="${y}" width="1.4" height="3.6" rx=".5" fill="${claro ? '#e8ebf2' : '#2a2f3a'}" transform="rotate(${g} ${x} ${y})"/>`;
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>
      <linearGradient id="${id}t" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${c.tela[0]}"/><stop offset="1" stop-color="${c.tela[1]}"/></linearGradient>
      <clipPath id="${id}c"><path d="${PAN.cuerpo}"/></clipPath></defs>
    <path d="${PAN.cuerpo}" fill="url(#${id}t)"/>
    <g clip-path="url(#${id}c)" fill="none" stroke="${sombra}">
      <path d="M100 56V107" stroke-opacity=".14" stroke-width=".7"/>
      <path d="M62 70Q74 100 70 140M84 64Q92 92 88 120M118 70Q128 96 124 130M140 64Q148 100 150 140" stroke-opacity="${claro ? .035 : .05}" stroke-width="7" stroke-linecap="round"/>
      <path d="M72 66Q82 92 78 128M130 66Q138 94 134 128" stroke="#fff" stroke-opacity="${claro ? .25 : .05}" stroke-width="4" stroke-linecap="round"/>
      <path d="M100 106L96 163M100 106L104 163" stroke-opacity=".22" stroke-width="1"/>
      <path d="M40.4 157.4Q69 163.4 96 159.4M104 159.4Q131 163.4 159.6 157.4" stroke-opacity=".3" stroke-width=".5" stroke-dasharray="1.2 .8"/></g>
    ${c.ribete && html`<path d="${PAN.bajo}" fill="none" stroke="${c.ribete}" stroke-width="2.6" stroke-linecap="round"/>`}
    <path d="${PAN.cintura}" fill="${c.tela[0]}"/><path d="${FRUNCE}" stroke="${sombra}" stroke-opacity=".2" stroke-width=".7"/>
    <path d="M48.8 56H151.2" stroke="${sombra}" stroke-opacity=".25" stroke-width=".8"/><path d="M50 43.6H150" stroke="${sombra}" stroke-opacity=".15" stroke-width=".5"/>
    <path d="M96.6 50.6a1 1 0 1 0 .01 0M103.4 50.6a1 1 0 1 0 .01 0" fill="none" stroke="${sombra}" stroke-opacity=".4" stroke-width=".6"/>
    ${!claro && html`<path d="M97 51.6C93 44 93 33 98.5 32.6C103 32.4 104 40 103 51.6" fill="none" stroke="${c.cordon[0]}" stroke-width="2.1" stroke-linecap="round"/><path d="M97 51.6C93 44 93 33 98.5 32.6C103 32.4 104 40 103 51.6" fill="none" stroke="${c.cordon[1]}" stroke-width="1.2" stroke-linecap="round"/>`}
    ${cordon('M97 51.6C95 62 96.6 76 95.4 90', 95.4, 89.6, 3)}
    ${cordon('M103 51.6C106 60 103.4 72 104.6 84', 104.6, 83.6, -3)}
    ${html`<g fill="${c.marca}"><path d="M132 133.4L136 140H128Z"/><path d="M132 137.8V133.4M132 137.8L128 140M132 137.8L136 140" stroke="${c.tela[0]}" stroke-width=".42"/>
      ${palabra(MARCA_LETRAS, { x: 132, y: 145.6, tam: 4.6, largo: 21 })}</g>`}
  </svg>`;
}

// ---- Medias de partido: azul (la del pantalón) y roja (la del escudo), con la marca en la espinilla ----
const MED = {
  pie: 'M80 14H120V126C120 135 125 141 133 145L157 155C168 160 170 177 161 183C153 189 137 187 121 185L97 181C83 179 77 167 78 152Z',
  vuelta: 'M80 14H120V34Q100 36.4 80 34Z',
};
const MEDIAS = { MEDIAS_AZUL: ['#2d5be0', '#1d3c9f'], MEDIAS_ROJAS: [KIT.rojo ?? '#ff3d45', '#c81c30'] };
const CANALES = Array.from({ length: 9 }, (_, i) => `M${84 + i * 4} 36V${128 - Math.abs(i - 4) * 2}`).join('');
function medias(tipo, { clase }) {
  const id = `ro-g${++n}`, [a, b] = MEDIAS[tipo];
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>
      <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="${b}"/><stop offset=".45" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <clipPath id="${id}c"><path d="${MED.pie}"/></clipPath></defs>
    <path d="${MED.pie}" fill="url(#${id}t)"/>
    <g clip-path="url(#${id}c)">
      <path d="${CANALES}" stroke="#000" stroke-opacity=".1" stroke-width=".7"/>
      <path d="M78 150C86 150 92 160 94 182L70 186Z" fill="#000" opacity=".16"/>
      <path d="M152 150C164 156 168 172 160 186L176 186V150Z" fill="#000" opacity=".14"/></g>
    <path d="${MED.vuelta}" fill="${b}"/>
    <path d="${Array.from({ length: 10 }, (_, i) => `M${82 + i * 4} 15.5V33.5`).join('')}" stroke="#000" stroke-opacity=".16" stroke-width=".7"/>
    <path d="M80 34Q100 36.4 120 34" fill="none" stroke="#000" stroke-opacity=".3" stroke-width=".8"/>
    ${html`<g fill="#fff"><path d="M107 52L111.4 59.4H102.6Z"/><path d="M107 56.8V52M107 56.8L102.6 59.4M107 56.8L111.4 59.4" stroke="${a}" stroke-width=".45"/>
      ${palabra(MARCA_LETRAS, { x: 107, y: 65.4, tam: 4.6, largo: 22 })}</g>`}
  </svg>`;
}

/** Una prenda dibujada, por delante o por detrás. */
function dibujo(tipo, { detras = false } = {}) {
  const clase = '';
  if (tipo === 'PARTIDO') return partido({ clase, detras });
  if (tipo === 'SUDADERA') return sudadera({ clase, detras });
  if (tipo === 'ABRIGO') return abrigo({ clase, detras });
  if (PANTALONES[tipo]) return pantalon(tipo, { clase });
  if (MEDIAS[tipo]) return medias(tipo, { clase });
  // El resto, estilo «Franja». La camiseta lisa es igual por detrás.
  const camiseta = tipo === 'CAMISETA' || tipo === 'POLO', f = FORMAS[tipo] ?? FORMAS.OTRA;
  const [claro, oscuro, banda] = TONO[tipo] ?? TONO.OTRA, [b1, b2] = BANDA[banda], id = `ro-g${++n}`;
  const cuerpo = camiseta ? CAMISETA : f.cuerpo, escala = camiseta ? '' : 'scale(2)';
  const [ancha, fina] = FRANJA[tipo === 'MEDIAS' ? 'bajo' : 'normal'];
  const linea = banda === 'azul' ? 'rgb(10 11 14 / .3)' : 'rgb(255 255 255 / .3)';
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true">
    <defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${claro}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient>
      <linearGradient id="${id}d" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></linearGradient>
      <clipPath id="${id}c"><path d="${cuerpo}" transform="${escala}"/></clipPath></defs>
    <path d="${cuerpo}" transform="${escala}" fill="url(#${id}b)"/>
    <g clip-path="url(#${id}c)"><path d="${ancha}" fill="url(#${id}d)" opacity=".95"/><path d="${fina}" fill="${b1}" opacity=".5"/>
      <path d="M100 0V200" stroke="#000" stroke-opacity=".08" stroke-width="80"/></g>
    ${camiseta ? html`<path d="${CUELLO[tipo]}" fill="${b2}"/><path d="${PUNOS}" fill="${b2}"/>`
      : html`<g transform="scale(2)">${f.ribete && html`<path d="${f.ribete}" fill="${b2}" opacity=".9"/>`}
        <path d="${f.detalle}" fill="none" stroke="${linea}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/></g>`}
    <path d="${cuerpo}" transform="${escala}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="${camiseta ? 1 : .5}"/>
  </svg>`;
}

// ---- Ficheros ---------------------------------------------------------------------------------
// [fichero, dibujo, por detrás]. La espalda va sin dorsal: lo pone la app encima.
const FICHEROS = [
  ['camiseta-partido-azul', 'PARTIDO'], ['camiseta-partido-azul-espalda', 'PARTIDO', true],
  ['pantalon-azul-partido', 'PANTALON_AZUL'], ['pantalon-blanco-partido', 'PANTALON_BLANCO'],
  ['camiseta', 'CAMISETA'], ['camiseta-espalda', 'CAMISETA', true],
  ['medias-azul', 'MEDIAS_AZUL'], ['medias-rojas', 'MEDIAS_ROJAS'],
  ['chandal', 'CHANDAL'], ['sudadera', 'SUDADERA'], ['sudadera-espalda', 'SUDADERA', true],
  ['chaqueta', 'CHAQUETA'], ['abrigo', 'ABRIGO'], ['abrigo-espalda', 'ABRIGO', true],
  ['mochila', 'MOCHILA'], ['bolsa', 'BOLSA'], ['otra', 'OTRA'],
];

// El escudo va dentro de cada imagen, porque una imagen no carga otra.
const icono = readFileSync(join(RAIZ, 'resources/iconos/icono.svg'), 'utf8');
const [, caja, dentro] = icono.match(/viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
const escudo = (x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${caja}">${dentro}</svg>`;

for (const [nombre, tipo, detras = false] of FICHEROS) {
  const svg = String(dibujo(tipo, { detras }))
    .replace(/<svg class="ro-dibujo\s*" viewBox="0 0 200 200" aria-hidden="true">/,
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><style>text{font-family:Georgia,\'Times New Roman\',serif}</style>')
    .replace(/<image href="ESCUDO" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"\/>/g, (_, x, y, w, h) => escudo(x, y, w, h))
    .replace(/ class="ro-serif"/g, '').replace(/\n\s*/g, '');
  writeFileSync(join(RAIZ, `resources/ropa/${nombre}.svg`), `${svg}\n`);
  console.log(`✓ resources/ropa/${nombre}.svg`);
}
