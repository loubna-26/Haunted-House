# Haunted House

Haunted House es un juego de exploración 2D multijugador hecho con Phaser 3,
Vite, Node.js, Express y Socket.IO. Los jugadores recorren una mansión,
comparten la recogida de tres llaves y deben llegar a la salida mientras evitan
al fantasma.

## Arquitectura

- `cliente/`: aplicación web y escenas Phaser. `src/game/scenes/` contiene las
  pantallas; `entities/`, los jugadores y fantasmas; `audio/`, el ambiente y
  sus controles; `utils/`, la navegación y utilidades de interfaz. La conexión
  Socket.IO está en `src/multiplayer/socket.js`.
- `cliente/src/game/utils/BrowserNavigation.js` mantiene el historial de
  escenas con las flechas del navegador, conserva los datos de formularios y
  bloquea esos cambios mientras hay una sala o partida activa.
- `server/`: servidor Express y Socket.IO. `src/rooms/RoomManager.js` conserva
  el estado de las salas y aplica reglas de partida; `src/sockets/gameSocket.js`
  valida y distribuye eventos.
- `shared/gameWorld.json`: coordenadas compartidas del mapa, obstáculos,
  límites, puntos de inicio, zonas de llaves, salida y ruta/velocidad del
  fantasma. El cliente y el servidor usan el mismo archivo para evitar
  discrepancias de colisión.
- `cliente/public/assets/`: mapa y sprites que carga Phaser.

El servidor es autoritativo para los códigos de sala, el límite de cuatro
jugadores, las posiciones aceptadas, la recogida de llaves, el daño y el
resultado de la partida. El cliente envía controles y representa el estado
confirmado por el servidor.

## Reglas actuales

1. Las salas admiten de dos a cuatro jugadores.
2. Cada jugador elige nombre y personaje (chica o chico).
3. La sala comparte tres llaves con posiciones aleatorias dentro de zonas
   transitables.
4. El fantasma patrulla y persigue a jugadores cercanos. El servidor valida el
   contacto, aplica el tiempo de invulnerabilidad y resta vidas.
5. La salida requiere las tres llaves. El primer jugador validado en la puerta
   gana; si todos pierden sus vidas, la partida termina en derrota.
6. El equipo dispone de dos minutos desde el inicio para recoger las llaves y
   escapar. El servidor sincroniza la cuenta atrás y declara la derrota si se
   agota el tiempo.

## Haunted House 2.0: progreso implementado

- Cada llave recogida concede puntos y XP al jugador que la encuentra.
- Hay dos misiones cooperativas: recoger las tres llaves y sobrevivir durante
  60 segundos. Sus recompensas las concede el servidor una sola vez.
- El servidor genera eventos temporizados de apagón, niebla o pista de llave y
  los transmite a todos los jugadores de la sala. Si el equipo tarda en
  encontrar llaves, aumenta la posibilidad de recibir una pista.
- La interfaz avisa cuando el fantasma está cerca. Si un jugador logra salir
  de una persecución validada por el servidor, recibe una recompensa y el logro
  «Escapista» una sola vez por partida.
- Se generan una poción (recupera una vida, hasta el máximo de tres) y una
  bomba de humo de un solo uso (ralentiza al fantasma durante nueve segundos;
  se activa con ESPACIO). El servidor valida proximidad, disponibilidad y uso.
- El ambiente sonoro usa el bucle original
  `cliente/public/assets/audio/ambience/haunted-house.mp3`. Suena en la portada,
  el menú y la sala de espera; se detiene al entrar en cualquiera de las
  escenas de la mansión y al terminar la partida. Al volver al menú se reanuda.
  El control global permite silenciarlo y abrir ajustes independientes para
  volumen general, música y efectos; los valores se guardan en `localStorage`.
- Los pasos, las llaves, objetos, avisos y persecuciones del fantasma, eventos
  de la mansión, recompensas, botones, daño y resultado final usan efectos
  sintetizados con Web Audio. Se reproducen localmente al recibir los eventos
  existentes de Socket.IO, sin enviar audio por la red.
- Durante la partida solo suenan efectos; los cambios de ambiente del fantasma
  no reactivan la música. Al terminar se reproduce una señal sintetizada de
  victoria o derrota sin reanudarla. Los navegadores que bloquean la
  reproducción automática requieren una interacción para activar el audio.
  No se añaden dependencias.
- Al terminar, se muestra la duración, las llaves, las misiones, los puntos,
  la XP, el nivel de sesión y los logros.

La XP y los niveles son por partida y se guardan únicamente en la memoria del
servidor; no hay cuentas ni persistencia entre partidas o reinicios. El único
archivo de audio disponible es el bucle ambiental. Las señales sintetizadas
son efectos provisionales, no grabaciones; faltan pistas musicales separadas y
grabaciones profesionales de efectos.

## Preparación y ejecución

Instala las dependencias en cada paquete:

```powershell
npm.cmd --prefix server install
npm.cmd --prefix cliente install
```

Inicia el servidor en una terminal:

```powershell
npm.cmd --prefix server run start
```

Inicia Vite en otra terminal:

```powershell
npm.cmd --prefix cliente run dev
```

El cliente conecta por defecto a `http://localhost:3000`. El servidor ofrece
esa dirección y la ruta `/` como comprobación básica.

## Comprobaciones

Desde la raíz del repositorio:

```powershell
node --test server/test/RoomManager.test.js
npm.cmd --prefix cliente run build
```

Las pruebas de `RoomManager` cubren posiciones de llaves, límites y duplicados
de sala, permisos de inicio, validación de movimiento y paredes, recogida
cercana, recompensas idempotentes, misiones cooperativas, eventos, generación y
uso validado de objetos, victoria, daño, derrota y emparejamiento público. Durante el
desarrollo también se validaron flujos de Socket.IO contra un servidor local
temporal; esos casos todavía no están integrados en la suite automática. Para
la presentación final se deben probar manualmente dos, tres y cuatro
navegadores/dispositivos, partidas públicas y privadas y desconexiones.

## Recursos y presentación

- Recursos organizados en `cliente/public/assets/`:
  - `audio/ambience/`: bucle ambiental del juego.
  - `images/characters/`: sprites de jugadores.
  - `images/enemies/`: sprites de fantasmas.
  - `images/maps/`: mapa de la mansión.
- La escala del juego conserva `Phaser.Scale.RESIZE`; la cámara ajusta el zoom
  al tamaño del mapa para mostrar la mansión completa sin deformarla.

## Uso de inteligencia artificial

Se utilizó un asistente de programación con IA para apoyar la lectura de la
estructura existente, localizar causas de errores de navegación, proponer e
implementar cambios acotados, revisar sincronización cliente-servidor y crear
pruebas. Las decisiones de diseño y la validación final del juego corresponden
al equipo del proyecto. El código generado se debe revisar, probar y explicar
antes de su entrega académica.

## Estado y límites conocidos

Las colisiones se representan mediante rectángulos configurados en
`shared/gameWorld.json`; conviene contrastarlas en el juego con cada habitación
y recorrido. La sincronización de posición es autoritativa y frecuente, pero
los personajes remotos todavía se actualizan por instantáneas y no por
interpolación. La compilación no sustituye las pruebas multijugador manuales.
