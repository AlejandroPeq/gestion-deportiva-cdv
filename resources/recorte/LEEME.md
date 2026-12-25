# Recortar a las personas de una foto

Lo usa Club > Studio para quitar el fondo de las fotos. Todo ocurre en el móvil: las fotos no se envían a ningún sitio.
Se descarga la primera vez que se entra en Studio y se queda en ese móvil. El trabajo se reparte en varios hilos: cuántos, en `CARTEL.hilos` (`js/config.js`).

| Fichero | Qué es | Origen y licencia |
| --- | --- | --- |
| `personas.onnx` | Encuentra a las personas | MediaPipe Selfie Multiclass, de Google. Apache 2.0 |
| `figura.onnx` | Afina el contorno | U²-Net pequeño (u2netp), de Xuebin Qin y otros. Apache 2.0 |
| `toque.onnx` | Separa a la persona que se toca de las que tiene al lado | MediaPipe Interactive Segmenter (magic touch), de Google. Apache 2.0 |
| `silueta.onnx` | El contorno fino de una persona o de un grupo: pelo, dedos, botas y el balón | IS-Net (DIS), de Xuebin Qin y otros. Apache 2.0 |
| `onnx.js`, `onnx.wasm` | Ejecuta los anteriores | ONNX Runtime Web 1.31.1, de Microsoft. MIT |

`silueta.onnx` es el que más pesa (46 MB) y se baja aparte: en un ordenador, al entrar en Studio; en un móvil, con la primera foto que se recorta. El detalle con que trabaja, en `CARTEL.detalleUno` y `CARTEL.detalleGrupo`. Cuando el contorno duda mucho (`CARTEL.recorteDudoso`), la app propone usar la foto entera.

Los modelos están reducidos a 8 bits para que pesen la cuarta parte. Si cambias alguno, sube `RECORTE` en `js/cartel/figuras-tarea.js`.
