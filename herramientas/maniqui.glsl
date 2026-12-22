#version 300 es
// El maniquí de la convocatoria, en 3D y ya vestido. Lo dibuja herramientas/vestir-maniqui.mjs; la app solo carga
// las imágenes que salen de aquí. Es un modelo hecho con fórmulas (campos de distancia): cada función devuelve a qué
// distancia está un punto de esa pieza. Medidas en metros: el suelo en y = 0, mira hacia +z y su derecha es -x.
precision highp float;
uniform vec2 tam, mover;    // tamaño de la imagen y desplazamiento del píxel, para suavizar los bordes
uniform int cero;           // siempre 0: evita que la tarjeta desenrolle los bucles y tarde en preparar el dibujo
const int capa = CAPA;      // 0 el cuerpo, 1 las medias, 2 el pantalón, 3 la camiseta, 4 los guantes
uniform sampler2D delante, detras;
out vec4 salida;

const float GIRO = .21;     // cuánto se vuelve hacia la derecha de quien mira
const float PI = 3.14159265;

// ---- Piezas básicas ----------------------------------------------------------------------------
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float bola(vec3 p, vec3 c, float r) { return length(p - c) - r; }
float huevo(vec3 p, vec3 c, vec3 r) { p -= c; float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
float hueso(vec3 p, vec3 a, vec3 b, float r1, float r2) { // cono de puntas redondas
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2;
  vec3 pa = p - a; float y = dot(pa, ba), z = y - l2; vec3 q = pa * l2 - ba * y;
  float x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
float azar(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(azar(i), azar(i + vec3(1, 0, 0)), f.x), mix(azar(i + vec3(0, 1, 0)), azar(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(azar(i + vec3(0, 0, 1)), azar(i + vec3(1, 0, 1)), f.x), mix(azar(i + vec3(0, 1, 1)), azar(i + vec3(1, 1, 1)), f.x), f.y), f.z) - .5;
}
mat2 gira(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// ---- Postura -----------------------------------------------------------------------------------
// Los puntos de cada lado: s = -1 es la derecha del maniquí (izquierda de quien mira).
vec3 hombro(float s) { return vec3(s * .170, 1.430, -.012); }
vec3 codo(float s) { return s < 0. ? vec3(-.224, 1.158, -.035) : vec3(.230, 1.160, -.045); }
vec3 muneca(float s) { return s < 0. ? vec3(-.243, .922, .050) : vec3(.253, .925, .036); }
vec3 cadera(float s) { return vec3(s * .078, .985, 0.); }
vec3 rodilla(float s) { return s < 0. ? vec3(-.100, .535, .022) : vec3(.110, .535, .040); }
vec3 tobillo(float s) { return s < 0. ? vec3(-.118, .092, -.022) : vec3(.142, .092, -.005); }
// Hacia dónde apunta cada pie: los dos hacia fuera. El de la derecha se abre más porque el maniquí está algo girado.
float abre(float s) { return s < 0. ? .17 : -.66; }

// ---- Cuerpo ------------------------------------------------------------------------------------
float cabeza(vec3 p) {
  p -= vec3(0, 1.588, 0); p /= .88; p.xz = gira(-.10) * p.xz; p.yz = gira(.05) * p.yz;
  float d = huevo(p, vec3(0, .146, -.010), vec3(.090, .092, .102));
  d = smin(d, huevo(p, vec3(0, .096, .018), vec3(.075, .078, .078)), .07);
  d = smin(d, huevo(p, vec3(0, .036, .044), vec3(.040, .026, .036)), .06);      // barbilla
  d = smin(d, huevo(p, vec3(0, .100, .082), vec3(.016, .046, .020)), .05);      // el eje de la cara, apenas
  vec3 q = vec3(abs(p.x), p.yz);
  return smax(d, -huevo(q, vec3(.044, .118, .135), vec3(.040, .024, .045)), .06) * .88; // las cuencas, insinuadas
}
float cuello(vec3 p) {
  return hueso(p, vec3(0, 1.45, -.030), vec3(0, 1.62, -.008), .050, .042);
}
float tronco(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz);
  float d = huevo(p, vec3(0, 1.318, -.008), vec3(.140, .175, .100));
  d = smin(d, hueso(q, vec3(.03, 1.490, -.03), vec3(.125, 1.447, -.015), .040, .045), .07);
  d = smin(d, huevo(q, vec3(.066, 1.358, .058), vec3(.070, .054, .044)), .03);
  float v = huevo(p, vec3(0, 1.135, 0), vec3(.106, .12, .080)), c = huevo(p, vec3(0, 1.005, -.004), vec3(.130, .095, .096));
  return min(min(d, v), c);
}
/** Una pieza que acaba en una articulación: se le quita sitio para la bola y queda una ranura. */
float encaja(float d, vec3 p, vec3 c, float r) { return smax(d, -(length(p - c) - r - .0035), .006); }
float brazo(vec3 p, float s) {
  vec3 h = hombro(s), c = codo(s), m = muneca(s);
  float d = bola(p, h, .052);
  float a = hueso(p, mix(h, c, .12), mix(h, c, .93), .046, .033);
  a = smin(a, huevo(p, mix(h, c, .5) + vec3(0, 0, .012), vec3(.036, .085, .037)), .04);
  a = encaja(a, p, c, .032);
  float b = hueso(p, mix(c, m, .10), mix(c, m, .94), .033, .0230);
  b = smin(b, huevo(p, mix(c, m, .30) + vec3(s * .006, 0, .004), vec3(.034, .080, .036)), .05);
  b = encaja(encaja(b, p, c, .032), p, m, .021);
  return min(min(min(d, a), b), min(bola(p, c, .032), bola(p, m, .021)));
}
vec3 enMano(vec3 p, float s) { // en las medidas de la mano: x, hacia el muslo; y, hacia los dedos; z, hacia el pulgar
  vec3 m = muneca(s), y = normalize(muneca(s) - codo(s) + vec3(0, -.06, -.02)), z = normalize(vec3(-s * .42, 0, 1.)), x;
  z = normalize(z - y * dot(z, y)); x = cross(y, z) * s;           // x: del dorso a la palma; y: hacia los dedos; z: hacia el pulgar
  p = (p - m) / .93; p = vec3(dot(p, x), dot(p, y), dot(p, z));
  p.x *= dot(x, vec3(-s, 0, 0)) > 0. ? 1. : -1.;
  return p;
}
float mano(vec3 p, float s) {
  p = enMano(p, s);
  float d = huevo(p, vec3(.002, .052, .002), vec3(.0165, .046, .040));
  d = smin(d, hueso(p, vec3(0, .018, 0), vec3(.001, .070, .004), .019, .017), .02);
  for (int i = 0; i < 4; i++) {
    float f = float(i), zz = .031 - f * .0195, l = i == 1 ? 1.08 : i == 3 ? .80 : 1., cu = .010 + f * .004;
    vec3 a = vec3(.001, .088 - abs(f - 1.2) * .004, zz), b = a + vec3(cu * .7, .036 * l, .001 - f * .0008), e = b + vec3(cu * 1.5, .024 * l, 0.), g = e + vec3(cu * 1.7, .015 * l, 0.);
    float q = min(hueso(p, a, b, .0100, .0088), min(hueso(p, b, e, .0088, .0080), hueso(p, e, g, .0080, .0068)));
    d = i == 0 ? smin(d, q, .010) : smin(d, q, .006);
  }
  vec3 a = vec3(.008, .030, .030), b = vec3(.018, .062, .054), e = vec3(.024, .090, .060);
  return smin(d, min(hueso(p, a, b, .0145, .0108), hueso(p, b, e, .0106, .0085)), .012) * .93;
}
float pierna(vec3 p, float s) {
  vec3 c = cadera(s), r = rodilla(s), t = tobillo(s);
  float a = encaja(hueso(p, c, mix(c, r, .90), .078, .049), p, r, .046);
  float b = hueso(p, mix(r, t, .12), mix(r, t, .95), .044, .030);
  b = smin(b, huevo(p, mix(r, t, .30) + vec3(s * .004, 0, -.019), vec3(.045, .120, .047)), .05);
  b = smin(b, hueso(p, mix(r, t, .13) + vec3(0, 0, .018), mix(r, t, .85) + vec3(0, 0, .008), .030, .020), .02);
  b = encaja(b, p, r, .046);
  float k = smin(bola(p, r, .046), huevo(p, r + vec3(0, 0, .027), vec3(.030, .037, .027)), .015);
  return min(min(a, b), k);
}
float empeine(vec3 p, float s) { p -= tobillo(s); return hueso(p, vec3(0, .02, 0), vec3(0, -.040, 0), .031, .032); } // lo que entra en la bota

// ---- Botas -------------------------------------------------------------------------------------
// Forman parte del maniquí: no se eligen. En sus medidas el tobillo es el origen, +z la puntera y el suelo está en y = -.092.
vec3 enBota(vec3 p, float s) { p -= tobillo(s); p.xz = gira(abre(s)) * p.xz; p.x *= s; return p; } // +x, siempre el lado de fuera
float horma(vec3 p) {
  float d = hueso(p, vec3(0, .010, -.004), vec3(0, -.040, -.020), .0425, .0425);
  d = smin(d, hueso(p, vec3(0, -.030, .020), vec3(-.004, -.055, .132), .042, .024), .045);
  return smin(d, huevo(p, vec3(-.002, -.060, .130), vec3(.043, .025, .074)), .035);
}
float boca(vec3 p) { return p.y - .004 - .016 * smoothstep(-.012, -.045, p.z) - .030 * smoothstep(.010, .030, p.z) * smoothstep(.030, .018, abs(p.x)); } // sube en el talón y en la lengüeta
float cordones(vec3 p) { // cinco pasadas sobre la lengüeta
  float k = (p.z - .044) / .0125; if (k < -.5 || k > 4.5 || p.y < -.05) return 0.;
  return smoothstep(.34, .12, abs(fract(k + .5) - .5 + p.x * 6. * (mod(floor(k + .5), 2.) - .5))) * smoothstep(.021, .017, abs(p.x));
}
float botaLocal(vec3 p, out float parte) { // parte: 0 la piel, 1 la suela y los tacos
  float lejos = length(p - vec3(0, -.04, .04)) - .22; parte = 0.; if (lejos > .05) return lejos;
  float d = horma(vec3(p.x, max(p.y, -.056), p.z));
  float planta = horma(vec3(p.x, -.056, p.z));
  d -= .0022 * cordones(p);
  d += .0012 * smoothstep(.0016, .0, abs(abs(p.x) - .0235 + .05 * (p.z - .06))) * step(-.045, p.y) * smoothstep(.030, .036, p.z) * smoothstep(.108, .102, p.z); // costura del cordaje
  d -= .0007 * sin(p.z * 560. + abs(p.x) * 160.) * smoothstep(.108, .118, p.z) * smoothstep(.178, .165, p.z);                                              // relieve de la puntera
  d -= .0024 * smoothstep(-.010, -.004, boca(p));                                                                                              // el ribete de la boca
  d = smax(smax(d, boca(p), .006), -(p.y + .073), .002);
  float suela = smax(planta - .0030, abs(p.y + .076) - .0052, .003);
  float q = 1.; vec3 a = vec3(abs(p.x + .002), p.yz);
  for (int i = 0; i < 5; i++) {
    vec2 c = i == 0 ? vec2(.022, -.044) : i == 1 ? vec2(.022, -.012) : i == 2 ? vec2(.028, .078) : i == 3 ? vec2(.030, .112) : vec2(.020, .150);
    q = min(q, smax(length(a.xz - c) - .0062 - (p.y + .092) * .35, abs(p.y + .084) - .0080, .002));
  }
  suela = min(suela, q);
  if (suela < d) parte = 1.;
  return min(d, suela);
}
float bota(vec3 p, float s) { float x; return botaLocal(enBota(p, s), x) * .85; }
vec3 colorBota(vec3 p, float s) {
  float parte; vec3 q = enBota(p, s); botaLocal(q, parte);
  const vec3 BLANCO = vec3(.93, .95, 1.), AZUL = vec3(.239, .42, 1.), NOCHE = vec3(.09, .13, .33);
  if (parte > .5) return AZUL;
  if (abs(q.x) < .0225 - .05 * (q.z - .06) && q.z > .008 && q.z < .106 && q.y > -.045) return cordones(q) > .3 ? BLANCO : NOCHE; // lengüeta y cordones
  if (boca(q) > -.0065) return NOCHE;
  float talon = q.z + .55 * (q.y + .07); // el talón, y una franja que lo acompaña
  if (talon < .000 || (talon > .010 && talon < .018)) return AZUL;
  return BLANCO;
}
float cuerpo(vec3 p, bool entero) {
  float s = p.x < 0. ? -1. : 1.;
  float d = min(cabeza(p), smax(cuello(p), -(cabeza(p) - .004), .006));
  d = min(d, min(brazo(p, s), mano(p, s)));
  if (entero) d = min(d, tronco(p));
  return min(d, min(pierna(p, s), empeine(p, s)));
}

// ---- Medias ------------------------------------------------------------------------------------
const float ALTO_MEDIA = .447;
float medias(vec3 p) {
  float s = p.x < 0. ? -1. : 1.;
  vec3 r = rodilla(s), t = tobillo(s); vec2 c = mix(t, r, clamp((p.y - t.y) / (r.y - t.y), 0., 1.)).xz;
  float an = atan(p.x - c.x, p.z - c.y);
  float d = smin(pierna(p, s), empeine(p, s), .03) - .0065;
  d += .0050 * smoothstep(.150, .105, p.y); // se recoge al entrar en la bota
  float vuelta = smoothstep(ALTO_MEDIA - .046, ALTO_MEDIA - .043, p.y);
  d -= vuelta * .0028 + sin(an * 46.) * .0005 * smoothstep(.12, .16, p.y);
  float arruga = p.y + .012 * sin(an * 2. + s) + .02 * ruido(p * 14.);
  d -= .0016 * sin(arruga * 210.) * (smoothstep(.155, .125, p.y) * smoothstep(.07, .10, p.y));
  return max(max(d, p.y - ALTO_MEDIA - .003 * cos(an + .5)), .055 - p.y) * .8; // por abajo acaba dentro de la bota
}

// ---- Pantalón ----------------------------------------------------------------------------------
const float CINTURA = 1.055, BAJO = .638, TIRO = .878;
vec3 ejePernera(float y, float s) { vec3 c = cadera(s) + vec3(s * .010, 0, .002), r = rodilla(s) + vec3(s * .010, 0, .002); return mix(r, c, (y - r.y) / (c.y - r.y)); }
float pantalonLleno(vec3 p) {
  float s = p.x < 0. ? -1. : 1.;
  float k = clamp((CINTURA - p.y) / (CINTURA - TIRO), 0., 1.2);
  vec2 ab = mix(vec2(.132, .101), vec2(.158, .118), smoothstep(0., .9, k));
  float d = (length(p.xz / ab) - 1.) * ab.y;
  d = smax(d, -(p.y - TIRO + .045), .06);
  vec3 e = ejePernera(p.y, s); float t = clamp((.94 - p.y) / (.94 - BAJO), 0., 1.);
  vec2 r = mix(vec2(.079, .098), vec2(.084, .092), t); vec2 q = p.xz - e.xz;
  float an = atan(q.x, q.y), l = (length(q / r) - 1.) * r.x;
  l = smax(l, p.y - .97, .06);
  float h = min(d, l) == d ? smin(d, l, .035) : smin(d, l, .035);
  // pliegues: caen desde la goma, tiran desde la entrepierna y se abren en el bajo
  float cae = smoothstep(CINTURA - .02, .82, p.y) ;
  h -= .0055 * cae * smoothstep(.97, .86, p.y) * sin(an * 5. + s * 1.3 + 5. * ruido(vec3(q * 7., p.y * 3.5)));
  vec2 u = vec2(abs(p.x), p.y - TIRO + .01); float ra = length(u), aa = atan(u.y, u.x);
  h -= .0042 * sin(aa * 9. + 3. * ruido(p * 8.)) * smoothstep(.02, .07, ra) * smoothstep(.20, .09, ra) * step(0., p.z);
  h -= .006 * ruido(vec3(p.x * 13., p.y * 6., p.z * 13. + 4.));
  float goma = smoothstep(CINTURA - .040, CINTURA - .036, p.y);
  float ap = atan(p.x, p.z);
  h += goma * .003 - goma * .0016 * sin(ap * 60.) - (1. - goma) * .0016 * sin(ap * 34.) * smoothstep(CINTURA - .10, CINTURA - .04, p.y);
  return h;
}
float pantalon(vec3 p) {
  float s = p.x < 0. ? -1. : 1.; vec3 e = ejePernera(p.y, s);
  float d = abs(pantalonLleno(p)) - .0024;
  float bajo = BAJO + .005 * sin(atan(p.x - e.x, p.z - e.z) * 2. + s) - (p.x - e.x) * s * .02;
  d = smax(d, bajo - p.y, .003);
  return smax(d, p.y - CINTURA, .004) * .62;
}

// ---- Camiseta ----------------------------------------------------------------------------------
const float FALDON = .918;
vec3 finManga(float s) { return mix(hombro(s), codo(s), .73); }
vec2 talle(float y) { // media anchura y medio fondo a cada altura
  vec2 a = mix(vec2(.172, .131), vec2(.149, .104), smoothstep(FALDON, 1.10, y));
  return mix(a, vec2(.170, .110), smoothstep(1.12, 1.35, y));
}
float mangaLlena(vec3 p, float s) {
  vec3 h = hombro(s), c = codo(s);
  return hueso(p, h + vec3(-s * .006, -.006, -.006), mix(h, c, .95) + vec3(s * .004, 0, .004), .063, .062);
}
float pecho(vec3 p) {
  vec2 ab = talle(p.y);
  float d = (length(p.xz / ab) - 1.) * ab.y;
  vec3 q = vec3(abs(p.x), p.yz);
  d = smax(d, p.y - 1.457, .13);
  d = smin(d, hueso(q, vec3(0, 1.470, -.018), vec3(.134, 1.440, -.014), .061, .057), .07);
  return smin(d, huevo(q, vec3(.068, 1.352, .062), vec3(.072, .058, .055)), .05);
}
float escote(vec3 p) { vec3 q = p - vec3(0, 1.560, .008); q.yz = gira(-.32) * q.yz; return huevo(q, vec3(0), vec3(.077, .078, .083)); }
float camisetaLlena(vec3 p) {
  float s = p.x < 0. ? -1. : 1.;
  float baja = dot(p - hombro(s), codo(s) - hombro(s)) / dot(codo(s) - hombro(s), codo(s) - hombro(s));
  float t = pecho(p), m = mangaLlena(p, s), d = smin(t, m, mix(.045, .003, smoothstep(.20, .55, baja))); // hacia el puño, la manga ya va suelta
  float an = atan(p.x / .165, p.z / .115);
  // el faldón ondea; del sobaco salen pliegues hacia el pecho y hacia la cintura; el resto, arrugas sueltas
  float torso = smoothstep(-.01, .02, m - t);
  d -= torso * .0065 * smoothstep(1.19, .94, p.y) * sin(an * 5. + .9 + 4. * ruido(vec3(p.xz * 5., p.y * 2.5)));
  vec3 q = p - vec3(s * .156, 1.325, .055); float lejos = length(q);
  float dir = atan(q.y, -s * q.x);
  d -= torso * .0030 * sin(dir * 8. + 2.6 * ruido(p * 7. + s)) * smoothstep(.02, .06, lejos) * smoothstep(.26, .07, lejos);
  float cin = p.y + abs(p.x) * .55 + .05 * ruido(p * 6.);
  d -= torso * .0036 * sin(cin * 62.) * smoothstep(.93, 1.01, p.y) * smoothstep(1.20, 1.09, p.y) * smoothstep(.05, .16, abs(p.x));
  d -= .0065 * ruido(vec3(p.x * 9. + p.y * 5., p.y * 8., p.z * 9.));
  vec3 h = hombro(s), eje = normalize(codo(s) - h); float a = dot(p - h, eje);
  vec3 r = p - h - eje * a; float ar = atan(r.z, r.x * s);
  d -= (1. - torso) * .0045 * sin(ar * 3. + a * 26. + 3. * ruido(p * 9.)) * smoothstep(.03, .14, a);
  d += .0016 * smoothstep(.0035, .0, abs(m - t - .004)) * smoothstep(1.462, 1.42, p.y); // la costura de la manga
  return d;
}
float camiseta(vec3 p) {
  float s = p.x < 0. ? -1. : 1.; vec3 h = hombro(s), eje = normalize(codo(s) - h);
  float lleno = camisetaLlena(p), e = escote(p);
  lleno -= .0022 * smoothstep(.0165, .0145, e);              // el cuello, un poco más grueso
  float d = abs(lleno) - .0024;
  float an = atan(p.x, p.z), bajo = FALDON - .016 * cos(an * 2.) + .004 * sin(an * 5.);
  d = smax(d, bajo - p.y, .003);
  d = smax(d, dot(p - finManga(s), eje) - max(mangaLlena(p, s) - pecho(p) + .01, 0.) * 5., .003); // el puño: solo corta la manga
  return smax(d, -e, .004) * .62;
}

// ---- Guantes de portero -------------------------------------------------------------------------
float guantes(vec3 p) {
  float s = p.x < 0. ? -1. : 1.; vec3 m = muneca(s), arriba = normalize(codo(s) - m), q = enMano(p, s);
  float d = mano(p, s) - .0068;
  float puno = hueso(p, m + arriba * .040, m - arriba * .020, .0375, .0330);
  puno = smax(puno, dot(p - m, arriba) - .046, .004);
  puno -= .0018 * smoothstep(.016, .013, abs(dot(p - m, arriba) - .012)); // la cinta de la muñeca
  d = smin(d, puno, .012);
  return (d + .0010 * smoothstep(.0016, 0., abs(q.y - .080)) * step(q.x, 0.)) * .9;
}
vec3 colorGuantes(vec3 p) {
  float s = p.x < 0. ? -1. : 1.; vec3 m = muneca(s), q = enMano(p, s); float a = dot(p - m, normalize(codo(s) - m));
  const vec3 BLANCO = vec3(.93, .95, 1.), AZUL = vec3(.239, .42, 1.), NOCHE = vec3(.09, .13, .33);
  if (abs(a - .012) < .015) return AZUL;
  if (a > .0) return NOCHE;
  if (q.y > .040 && q.y < .080 && q.x < .012 && abs(q.z - .002) < .031) return AZUL; // el refuerzo del dorso
  return BLANCO;
}

// ---- Todo junto --------------------------------------------------------------------------------
float botas(vec3 p) { return min(bota(p, -1.), bota(p, 1.)); }
float escena(vec3 p) { float d = min(min(min(cuerpo(p, false), medias(p)), botas(p)), min(pantalon(p), camiseta(p))); return capa == 4 ? min(d, guantes(p)) : d; }
/** Lo que se ve en esta capa. x: distancia; y: 1 si es la prenda (o la bota, en el cuerpo), 0 si el cuerpo. El cuerpo tapado no cuenta. */
vec2 visible(vec3 p) {
  if (capa == 0) { float c = cuerpo(p, true), b = botas(p); return b < c ? vec2(b, 1.) : vec2(c, 0.); }
  float s = p.x < 0. ? -1. : 1., resto, prenda;
  resto = min(brazo(p, s), mano(p, s));
  if (capa == 1) { prenda = medias(p); resto = min(resto, botas(p)); }
  else if (capa == 2) { prenda = pantalon(p); resto = min(resto, max(pierna(p, s), p.y - .70)); }
  else if (capa == 4) { prenda = guantes(p); resto = min(pantalon(p), min(pierna(p, s), pecho(p))); }
  else { prenda = camiseta(p); resto = min(resto, min(cabeza(p), cuello(p))); }
  return prenda < resto ? vec2(prenda, 1.) : vec2(resto, 0.);
}
vec3 normal(vec3 p, float e) {
  vec3 n = vec3(0);
  for (int i = cero; i < 4; i++) { vec3 k = .5773 * (2. * vec3(((i + 3) >> 1) & 1, (i >> 1) & 1, i & 1) - 1.); n += k * visible(p + k * e * 1.7).x; }
  return normalize(n);
}
float sombra(vec3 p, vec3 l) {
  float r = 1., t = .012;
  for (int i = cero; i < 46; i++) { float d = escena(p + l * t); r = min(r, 9. * d / t); t += clamp(d, .008, .07); if (r < .01 || t > 1.4) break; }
  r = clamp(r, 0., 1.); return r * r * (3. - 2. * r);
}
float rincon(vec3 p, vec3 n) { // oscurece donde hay poco hueco
  float o = 0., k = 1.;
  for (int i = cero + 1; i <= 6; i++) { float h = .006 + .020 * float(i * i) / 6.; o += (h - escena(p + n * h)) * k; k *= .72; }
  return clamp(1. - 2.6 * o, 0., 1.);
}

// ---- El color de cada prenda, sacado de su imagen de frente (lienzo de 200 × 200) -----------------
vec4 lee(sampler2D t, vec2 u) { return texture(t, u / 200.); }
float reparte(float an) { return mix(sin(clamp(an, -PI / 2., PI / 2.)), an / (PI / 2.), .55); } // cuánto rodea el cuerpo
vec3 telaCamiseta(vec3 p) {
  float s = p.x < 0. ? -1. : 1.;
  if (escote(p) < .0150) return lee(delante, vec2(100, 33.6)).rgb;
  vec3 h = hombro(s), eje = normalize(codo(s) - h); float a = dot(p - h, eje);
  if (mangaLlena(p, s) < pecho(p) - .004) {
    vec3 r = p - h - eje * a; float an = atan(r.x * s, r.z), largo = dot(finManga(s) - h, eje);
    float t = clamp(a / largo, -.1, .985); vec2 u = mix(vec2(147, 50), vec2(176, 91), t) + vec2(.85, -.45) * 9. * sin(an);
    if (s < 0.) u.x = 200. - u.x;
    return lee(delante, u).rgb;
  }
  vec2 ab = talle(p.y); float an = atan(p.x / ab.x, p.z / ab.y);
  bool atras = abs(an) > PI / 2.; if (atras) an = sign(an) * PI - an;
  else { float f = p.x / ab.x; an = mix(asin(clamp(f, -1., 1.)), an, smoothstep(.66, .90, abs(f))); } // que el bulto del pecho no tuerza el escudo ni las letras
  // por delante, el dibujo sin estirar; los costados se reparten las franjas del borde
  float lado = abs(an), x = 100. + sign(an) * (lado < 1.07 ? 39. * lado : 41.7 + 6.6 * (lado - 1.07) / .501), y = 35.5 + (1.472 - p.y) / (1.472 - FALDON) * 137.;
  y = max(y, 28. + max(abs(x - 100.) - 18., 0.) * .28 + 1.5); y = min(y, 176.);
  if (abs(x - 100.) > 46.) y = max(y, 40.);
  if (abs(x - 100.) < 26.) y = max(y, 37.8); // el cuello dibujado en la imagen no cuenta: aquí tiene su propio relieve
  return atras ? lee(detras, vec2(200. - x, y)).rgb : lee(delante, vec2(x, y)).rgb;
}
vec3 telaPantalon(vec3 p) {
  float s = p.x < 0. ? -1. : 1.; vec3 e = ejePernera(p.y, s);
  float y = 41. + (CINTURA - p.y) / (CINTURA - BAJO) * 117.; y = clamp(y, 41., 157.);
  float a = atan(p.x / .15, p.z / .11), b = atan(p.x - e.x, p.z - e.z);
  float x1 = 100. + mix(48., 53., (y - 41.) / 65.) * reparte(abs(a) > PI / 2. ? sign(a) * PI - a : a);
  float x2 = 100. + s * mix(28., 31., (y - 106.) / 55.) + 23.5 * reparte(abs(b) > PI / 2. ? sign(b) * PI - b : b);
  return lee(delante, vec2(mix(x1, x2, smoothstep(98., 114., y)), y)).rgb;
}
vec3 telaMedias(vec3 p) {
  float s = p.x < 0. ? -1. : 1.; vec3 r = rodilla(s), t = tobillo(s);
  vec2 c = mix(t, r, clamp((p.y - t.y) / (r.y - t.y), 0., 1.)).xz;
  float an = atan(p.x - c.x, p.z - c.y);
  float y = 15. + (ALTO_MEDIA - p.y) * 420.;
  return lee(delante, vec2(107. + clamp(17.5 * (an - .12), -13., 12.), clamp(y, 18., 112.))).rgb;
}

// ---- Luz ---------------------------------------------------------------------------------------
vec3 lineal(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  vec2 u = (vec2(gl_FragCoord.x, gl_FragCoord.y) + mover) / tam; u -= .5;
  const float ALTO = 1.925;
  vec3 ojo = vec3(.012, 1.16, 6.), punto = vec3(.012 + u.x * ALTO * tam.x / tam.y, .910 + u.y * ALTO, 0.);
  vec3 dir = normalize(punto - ojo);
  ojo.xz = gira(GIRO) * ojo.xz; dir.xz = gira(GIRO) * dir.xz;
  float t = 5.2; vec2 r; bool toca = false;
  for (int i = cero; i < 260; i++) { r = visible(ojo + dir * t); if (r.x < .00025) { toca = true; break; } t += r.x * .8; if (t > 7.) break; }
  if (!toca) {
    // en el suelo solo queda la sombra de los pies
    salida = vec4(0);
    if (capa == 0 && dir.y < 0.) {
      vec3 q = ojo - dir * (ojo.y / dir.y); float d = 1.;
      for (int i = 0; i < 2; i++) { float s = i == 0 ? -1. : 1.; vec3 k = q - tobillo(s); k.xz = gira(abre(s)) * k.xz; k.y = 0.; d *= 1. - .62 * exp(-pow(length((k.xz - vec2(0, .045)) / vec2(.075, .135)), 2.) * 1.5); }
      salida = vec4(0, 0, 0, 1. - d);
    }
    return;
  }
  if (capa > 0 && r.y < .5) { salida = vec4(0); return; }
  vec3 p = ojo + dir * t, n = normal(p, capa == 0 ? .0006 : .0009);
  if (dot(n, dir) > 0.) n = -n;
  vec3 color = lineal(vec3(.545, .625, .86)); float brillo = .30, dureza = 34.;
  if (capa == 0 && r.y > .5) { color = lineal(colorBota(p, p.x < 0. ? -1. : 1.)); brillo = .34; dureza = 40.; }
  if (capa == 1) { color = lineal(telaMedias(p)); brillo = .05; dureza = 10.; }
  if (capa == 2) { color = lineal(telaPantalon(p)); brillo = .13; dureza = 16.; }
  if (capa == 3) { color = lineal(telaCamiseta(p)); brillo = .10; dureza = 14.; }
  if (capa == 4) { color = lineal(colorGuantes(p)); brillo = .12; dureza = 16.; }
  vec3 x = vec3(cos(GIRO), 0, 0), z; mat2 g = gira(GIRO);
  vec3 l1 = vec3(-.52, .72, .72), l2 = vec3(.85, .15, .55), l3 = vec3(.75, .45, -.85), l4 = vec3(-.9, .2, -.75);
  l1.xz = g * l1.xz; l2.xz = g * l2.xz; l3.xz = g * l3.xz; l4.xz = g * l4.xz;
  l1 = normalize(l1); l2 = normalize(l2); l3 = normalize(l3); l4 = normalize(l4);
  float o = rincon(p, n), so = sombra(p + n * .004, l1);
  float k1 = max(dot(n, l1), 0.) * so, k2 = max(dot(n, l2) * .5 + .5, 0.);
  vec3 luz = vec3(1.0, .985, .96) * k1 * 1.02 + vec3(.55, .66, 1.) * k2 * .20 * o + mix(vec3(.10, .12, .22), vec3(.34, .38, .50), n.y * .5 + .5) * o;
  float filo = pow(1. - max(dot(n, -dir), 0.), 3.);
  vec3 c = color * luz;
  c += vec3(.30, .47, 1.) * filo * (max(dot(n, l3), 0.) * 1.0 + max(dot(n, l4), 0.) * .55) * mix(.4, 1., o);
  c += brillo * pow(max(dot(n, normalize(l1 - dir)), 0.), dureza) * so;
  c = c / (1. + max(c - .82, 0.) * .8);
  salida = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}
