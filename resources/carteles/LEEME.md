# Diseños de las imágenes para redes

La app enseña en Club > Studio **los diseños que haya en esta carpeta**. Para añadir uno, guarda aquí su fichero. Para quitarlo, bórralo. No hay que tocar nada más: al publicar se rehace sola la lista (`indice.json`) y en tu ordenador se lee la carpeta directamente.

## Lo más fácil: una imagen

Guarda un `.jpg`, `.png` o `.webp`. Sale como un diseño más: tu imagen de fondo y, encima, el título, los datos, los escudos y las fotos que elijas. En la pantalla puedes cambiar dónde van los textos, su color y la sombra que llevan detrás, y mover o agrandar las fotos.

- **Tamaño**: 2160 × 2700 píxeles (vertical, 4:5). Como mínimo, 1080 × 1350.
- **Peso**: mejor por debajo de 1 MB. Un JPG suele bastar.
- **Sin textos ni escudos**: los pone la app. Si ya los trae, se verían dos veces.
- **Zona libre**: deja tranquilo el 40 % de abajo, para los textos, y el centro, para las fotos. Si lo tranquilo está arriba, la app lo nota y pone los textos arriba.
- **Historias**: si guardas otra igual terminada en `-historia` (`noche-historia.jpg`), se usa en ese formato. Lo ideal, 2160 × 3840. Sin ella, se recorta la normal.

### El nombre

El nombre del fichero es el del diseño: `Noche de liga.jpg` sale como «Noche de liga». Si empieza por una de estas palabras, sale solo en esa clase; si no, en todas:

| Empieza por | Sale en |
| --- | --- |
| `once-` | Once inicial |
| `previa-` | Match day |
| `resultado-` | Full time |
| `proximo-` | Next match |
| `victoria-` | Victoria |
| `convocatoria-` | Convocatoria |
| `jugador-` | Jugador del partido |
| `partido-` | Match day, Full time, Next match y Victoria |

Por ejemplo, `previa-noche de liga.jpg` sale solo en Match day, como «Noche de liga».

### Afinarla (opcional)

Junto a la imagen puedes poner un `.json` con su mismo nombre. Todo es opcional; lo que falte lo elige la app:

```json
{ "nombre": "Noche de liga", "para": ["PREVIA", "PROXIMO"], "orden": 5, "posicion": "abajo", "texto": "claro", "velo": 0.5, "letra": "alta", "efecto": "color" }
```

- `para`: las clases, con su nombre en `CARTEL.tipos` (`js/config.js`).
- `orden`: los números bajos salen antes. Los diseños de la app van de 10 en 10.
- `posicion`: `arriba`, `centro` o `abajo`. `texto`: `claro` u `oscuro`. `velo`: la sombra detrás de los textos, de 0 a 1.
- `letra`: una de `CARTEL.letras`. `efecto`: uno de `CARTEL.efectos`.

## Con todo a medida: una plantilla

Los diseños que trae la app son ficheros `.json` con `capas`, y sus fondos están en `fondos/`. Puedes borrar los que no quieras. Para hacer otro, copia uno parecido con otro nombre y cámbialo. Arriba lleva `nombre`, `para` y `orden`.

`node herramientas/comprobar.mjs` avisa si a uno le falta un fichero o tiene un error. Un diseño con errores no sale, pero no impide publicar ni estropea los demás.

## Cómo es una plantilla

`capas` se dibuja en orden: la primera, al fondo. `grano` (opcional) multiplica la textura de `CARTEL.grano`.

- **Medidas**: sobre 1080 de ancho, sea cual sea el tamaño final. Negativas, desde el otro lado. `"50%"`, del total.
- **`alta`**: lo que cambia en las historias. `{ "y": 400, "alta": { "y": 640 } }`.
- **`si`**: solo sale si hay ese dato (`"resultado"`), o si no lo hay (`"!resultado"`). `figuras`: si sale alguien recortado. `pie`: si la figura no llega de cuerpo entero hasta abajo. `izquierda` y `derecha`: el lado que deja libre.
- **`opacidad`**: de 0 a 1.
- **Colores**: `principal`, `acento`, `claro` y `noche`, los de `CARTEL.colores`. `principal+claro.3` mezcla un 30 % del segundo, `noche/.5` es transparente y también vale `#rrggbb`. En los `.svg`, igual pero entre llaves: `fill="{principal+noche.2}"`. Así un diseño sirve para otro club sin tocarlo.
- **`efecto`** (de toda la plantilla o de un sitio): cómo se tratan las fotos. Los efectos están en `CARTEL.efectos`.
- **`deshace`**: de 0 a 1, cuánto se deshace la figura por donde está cortada.
- **`gasta`**: una textura que desgasta la letra (`fondos/letra-gastada.webp`). **`metal`**: `true` le da brillo y filo.
- **`letra`** (de la plantilla o de una pieza): una de `CARTEL.letras`. `letraDatos`, la de los datos. `minusculas` las respeta y `espacio` separa las letras.
- **`inclina`** (en cualquier pieza): la gira, en grados. **`tumba`**: la inclina como una cursiva.
- **`ventana`** (en `titulo` y `texto`): las letras enseñan otras capas.
- **`a`**: `left`, `center` o `right`.

## Fotos: ninguna, una o varias

La pantalla solo ofrece los diseños que valen para las fotos elegidas:

- `"sinFoto": true`: vale sin ninguna.
- Con la pieza `foto`: vale para una.
- `grupos`: para cuántas fotos vale y dónde va cada una. Con varias listas en un mismo número, «Otra composición» pasa de una a otra. La primera foto es la protagonista.

```json
"grupos": { "2": [ [ { "x": 0.64, "y": 1, "h": 0.56 }, { "x": 0.4, "y": 0.6, "h": 0.56, "capa": "fondo", "efecto": "club" } ] ] }
```

En cada sitio: `x` (el centro) e `y` (el pie), de 0 a 1; `h` y `w`, lo que ocupa como mucho; `capa: "fondo"` (detrás del título, si la plantilla lleva dos piezas `composicion`), `orden`, `giro`, `opacidad`, `halo`, `efecto`, `deshace`, `alta`, `tira: true` (va a la tira de fotos), `repite` (vuelve a usar la foto de ese número, contando desde 0) `cuerpo` (su sitio si es alguien de cuerpo entero), `desde` (a la izquierda de ese punto hay texto: la figura se deshace antes) y `caja` (solo se ve dentro de ese hueco).

`grupo` (de toda la plantilla): el sitio de un equipo entero recortado junto, que es más ancho que alto. Con él, cada pieza puede llevar su `grupo`, con lo que cambia en ese caso, igual que `alta`; y `si: "grupo"` o `si: "!grupo"`.

Una foto entera, sin recortar, va también en el sitio de `grupo`: la gente queda en él y lo de alrededor se deshace con el color del diseño. Si debajo hay textos, `abajo` dice cuánto baja de los pies (0.03 es casi nada). Lo demás se ajusta en `CARTEL.funde`.

`"profundo": true` (de toda la plantilla): la primera foto llena el fondo y su persona se separa, para que el título quede entre medias. Pide las piezas `escena` y `sobre`.

## Piezas

| `tipo` | Qué dibuja | Lo suyo |
| --- | --- | --- |
| `pila` | Sus `capas`, de arriba abajo. Lo que falta no deja hueco, y si no cabe se encoge | `x`, `w`, `arriba`, `abajo`, `alinea` (`arriba`, `centro`, `abajo`), `hueco`. En cada capa: `antes` (separación), `ancho` y `estira` (ocupa lo que sobra) |
| `imagen` | Un fichero de esta carpeta | `src`, `x`, `y`, `w`, `h`, `dentro` (entera, sin deformar), `llena` (tapa su hueco), `tinta` (un color, con la imagen como máscara), `tonos` (de sombra a luz), `mezcla` (`multiply`, `screen`…), `giro`, `espejo`, `sombra` |
| `composicion` | Las figuras, cada una en su sitio de `grupos` | `capa` (`fondo` o `delante`), `sombra` |
| `tira` | Una fila de fotos en recuadros | `x`, `y`, `w`, `h`, `hueco` |
| `escena` | Una foto de fondo, con la opción «De fondo» | `x`, `y`, `w`, `h`, `efecto`, `mezcla`, `desenfoca`, `vacio` (lo que sale sin ella) |
| `sobre` | La persona de la foto de fondo, delante de lo ya dibujado | `sombra` |
| `ventanas` | Sus `capas`, vistas a través de unos huecos | `trozos` (`[[x, y, w, h]]`), `sombra`, `fondo` |
| `velo` | Una sombra para que se lea lo de encima | `de` (`abajo`, `arriba`, `centro`, `todo`), `color`, `fuerza` |
| `lateral` | Un texto girado que se repite | `texto`, `veces`, `raya` |
| `versus` | Los dos escudos, uno sobre otro | `x`, `y`, `lado`, `color` |
| `color` | Un color liso | `color` |
| `foto` | El jugador o la foto elegida | `figura` (`x` del centro de 0 a 1, `w`, `abajo`, `funde`), `escena` (esquinas de la foto, de 0 a 1), `filo`, `halo`, `vacio` (la pieza que sale sin foto) |
| `titulo` | El título | `alto`, `colores`; `apilado` (un renglón por línea), `max`, `solo`, `junto`, `contorno`, `estira` (más alta, sin ensanchar), `silueta` (solo la línea de esas filas, para repetirlas delante de la figura) |
| `vertical` | El título girado | `x`, `y`, `alto`, `sesgo`, `largo` |
| `texto` | Un texto con datos: `"{rival}"` | `texto`, `alto`, `color`, `placa`, `contorno`; `llena: true` lo estira justo a su `w` × `h`; `suelo` lo tumba en perspectiva: de 0 a 1, lo que mide el borde de lejos sobre el de cerca |
| `columna` | Un texto de pie, tan alto como su hueco | `texto`, `x`, `y`, `w`, `h`, `color`, `baja` (se lee hacia abajo), `reparte` (separa las letras en vez de estirarlas), `max` (lo que se estira como mucho), `gasta` |
| `logo` | Un logo de `CARTEL.logos`, que en la pantalla se puede quitar | `de` (`club`, `rffm`), `x`, `y`, `w`, `h`, `tinta` (en un solo color), `sombra` |
| `linea` | Varios datos separados por puntos | `partes`, `alto`, `color` |
| `frase` | La frase libre | `alto`, `color` |
| `equipos` | Los dos nombres | `alto`, `color` |
| `cita` | El día y, debajo, hora y campo | `alto`, `color`, `segundo` |
| `marcador` | Escudo, resultado, escudo. Sin resultado, «VS» | `alto`, `escudo` (su tamaño), `hora` (la hora en vez de «VS»), `hueco` |
| `cifra` | Los goles de uno | `de` (`local`, `visitante`), `alto` |
| `escudo` | Un escudo | `de` (`club`, `rival`, `local`, `visitante`), `lado`, `nombre` (alto de su nombre) |
| `enfrentados` | Los dos escudos en la banda derecha | `y`, `lado`, `nuestro`, `suyo`, `filo` |
| `sello` | El escudo del club, de fondo | `x`, `y`, `w`, `h`, `color: true` (en color) |
| `nombres` | Suplentes o goleadores | `de`, `alto`, `cabeza`, `colores`, `titular` |
| `lista` | El once o los convocados | `de`, `columnas`, `casilla`, `numero`, `color`, `tope`, `max` |
| `campo` | El once en su sitio | |
| `cifras` | Los números del jugador | `alto`, `color`, `segundo` |
| `barra` | Una barra | `largo`, `alto`, `color` |

Datos para `texto` y `linea`: `club`, `rival`, `local`, `visitante`, `competicion`, `fecha`, `hora`, `campo`, `frase`, `titular` (el título en una línea), `jugador`, `dorsal`, `versus`, `marcador` («2-1»), `dia` («17 ene»), `diaN` («17»), `mes` («enero»), `siglas`, `equipo`, y `nombreA` y `nombreB` (el nombre del club, partido en dos).

## Logos

El escudo del club y el de la federación están en `CARTEL.logos` (`js/config.js`), cada uno con su nombre, su imagen (`logos/` de esta carpeta) y si sale de entrada. Para cambiar de federación, guarda ahí su logo, mejor sin fondo, y cambia la ruta. Para ponerlo en un diseño, añade la pieza `logo`.
