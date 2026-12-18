# Haunted House

Haunted House es un juego de exploración 2D multijugador hecho con Phaser 3,
Vite, Node.js, Express y Socket.IO. Los jugadores recorren una mansión,
comparten la recogida de tres llaves y deben llegar a la salida mientras evitan
al fantasma.

## Arquitectura

- `cliente/`: aplicación web y escenas Phaser. `src/game/` contiene menú, sala
  de espera, mansión, personajes y fantasma; `src/multiplayer/socket.js`
  configura la conexión Socket.IO.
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
cercana, victoria, daño, derrota y emparejamiento público. Durante el
desarrollo también se validaron flujos de Socket.IO contra un servidor local
temporal; esos casos todavía no están integrados en la suite automática. Para
la presentación final se deben probar manualmente dos, tres y cuatro
navegadores/dispositivos, partidas públicas y privadas y desconexiones.

## Recursos y presentación

- Mapa: `cliente/public/assets/maps/mansion-reference.png`.
- Personajes: `cliente/public/assets/images/characters/`.
- Fantasma: `cliente/public/assets/images/enemies/ghst.png`.
- La escala del juego conserva `Phaser.Scale.RESIZE`; la cámara de la mansión
  sigue al jugador y mantiene el mapa sin deformarlo.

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
