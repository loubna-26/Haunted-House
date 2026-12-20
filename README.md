# 👻 HAUNTED HOUSE

### Tres llaves. Una sola salida. ¿Sobrevivirás a la noche?

<img width="1290" height="900" alt="Mansión de Haunted House" src="https://github.com/user-attachments/assets/2af94203-ae14-4d81-912d-b4bf6aea0fdc" />

<p align="center">
  <strong>Una aventura multijugador dentro de una misteriosa mansión.</strong>
  <br>
  ¡Explora, recoge llaves, evita fantasmas y escapa junto a otros jugadores!
</p>

<p align="center">
  <a href="https://haunted-house-game.onrender.com">
    🎮 JUGAR A HAUNTED HOUSE
  </a>
</p>

---

## 🏚️ Sobre el proyecto

**Haunted House** es un videojuego de supervivencia y aventura multijugador en 2D, desarrollado como parte del proyecto de segundo curso del ciclo formativo de grado superior de **Desarrollo de Aplicaciones Multiplataforma (DAM)**.

Los jugadores deben explorar una misteriosa mansión, encontrar llaves escondidas, evitar a los fantasmas y colaborar para descubrir la salida antes de ser atrapados.

El juego combina exploración, trabajo en equipo, suspense y comunicación multijugador en tiempo real.

## ✨ Características principales

- 🎮 **Modo multijugador:** juega y coopera con otros participantes.
- 🏚️ **Exploración de la mansión:** descubre las diferentes habitaciones de una casa misteriosa.
- 👻 **Fantasmas:** evita a los enemigos sobrenaturales que aparecen durante la partida.
- 🔑 **Recogida de llaves:** encuentra las tres llaves necesarias para desbloquear la salida.
- 🚪 **Sistema de escape:** trabaja en equipo para conseguir escapar de la mansión.
- 🧍 **Selección de personaje:** elige tu personaje antes de comenzar.
- 🔊 **Efectos de sonido:** sonidos ambientales y efectos para pasos, fantasmas, puertas e interacciones.
- 🌐 **Juego online:** accede al videojuego directamente desde el navegador.

## 📸 Capturas del videojuego

### 🏠 Pantalla de bienvenida

<img width="1573" height="903" alt="Captura de pantalla 2026-12-20 014531" src="https://github.com/user-attachments/assets/372fb74b-ffce-4027-833c-cf329b6f9f8e" />


### 🎮 Menú principal

<img width="1097" height="891" alt="Captura de pantalla 2026-12-20 014556" src="https://github.com/user-attachments/assets/39e3cfd4-2906-4319-9418-4ccf7c114890" />

### 🧍 Selección de personaje

<img width="792" height="596" alt="Captura de pantalla 2026-12-20 014639" src="https://github.com/user-attachments/assets/d35d1a58-3a98-4dba-852f-129d8ade6111" />

### 👥 Sala de espera

<img width="1151" height="762" alt="Captura de pantalla 2026-12-20 014722" src="https://github.com/user-attachments/assets/d16765f8-0d5e-4525-a9f9-b1395af28ca1" />


### 🏚️ Exploración y jugabilidad

<img width="1915" height="907" alt="Captura de pantalla 2026-12-20 015022" src="https://github.com/user-attachments/assets/6549a9c2-8029-4fcb-a8af-a740846f790f" />

### 🌐 Resultados de la partida

**🏆 Victoria**

<img width="1133" height="587" alt="Captura de pantalla 2026-12-20 015047" src="https://github.com/user-attachments/assets/a04abed9-2ff8-4e3b-82af-ccb6e037959a" />

**💀 Derrota**

<img width="846" height="570" alt="Captura de pantalla 2026-12-20 015100" src="https://github.com/user-attachments/assets/62fd50ea-3171-48e5-8ada-8e4ad1fd8d95" />

## 🛠️ Tecnologías utilizadas

| Tecnología | Utilidad |
|---|---|
| JavaScript | Lenguaje principal de programación |
| Phaser | Desarrollo del videojuego 2D |
| Vite | Herramienta de desarrollo y compilación del frontend |
| Node.js | Entorno de ejecución del backend |
| Express | Gestión del servidor |
| Socket.IO | Comunicación multijugador en tiempo real |
| HTML5 / CSS3 | Estructura e interfaz del videojuego |
| Git y GitHub | Control de versiones y alojamiento del código |
| Render | Publicación y alojamiento online |

## 🏗️ Arquitectura del proyecto

El proyecto está dividido en dos partes principales:

### Frontend: Cliente

Desarrollado con Phaser y Vite. Se encarga de:

- Gestionar las escenas y la navegación del juego.
- Mostrar los personajes y sus animaciones.
- Representar el mapa de la mansión y sus interacciones.
- Reproducir los efectos de sonido.
- Gestionar la interfaz de usuario.

### Backend: Servidor

Desarrollado con Node.js, Express y Socket.IO. Se encarga de:

- Gestionar las conexiones multijugador.
- Permitir la comunicación entre jugadores.
- Crear y gestionar las salas de juego.
- Administrar las partidas.
- Gestionar los eventos en tiempo real.

## 📂 Estructura del proyecto

```text
Haunted-House/
│
├── cliente/
│   ├── public/
│   │   └── assets/
│   │       ├── audio/
│   │       ├── images/
│   │       └── maps/
│   │
│   ├── src/
│   │   ├── game/
│   │   ├── multiplayer/
│   │   └── main.js
│   │
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── rooms/
│   │   ├── routes/
│   │   ├── sockets/
│   │   └── index.js
│   │
│   └── package.json
│
└── README.md
```

## 🚀 Cómo ejecutar el proyecto en local

### Requisitos previos

Antes de empezar, necesitas tener instalados:

- Node.js
- npm
- Git

### 1. Clonar el repositorio

Abre una terminal y ejecuta:

```bash
git clone https://github.com/loubna-26/Haunted-House.git
```

Accede a la carpeta del proyecto:

```bash
cd Haunted-House
```

### 2. Iniciar el Backend (Servidor)

Abre una primera terminal:

```bash
cd server
npm install
node src/index.js
```

El servidor se ejecutará localmente en el puerto 3000.

### 3. Iniciar el Frontend (Cliente)

Abre una segunda terminal:

```bash
cd cliente
npm install
npm run dev
```

Abre en tu navegador la dirección local que te proporciona Vite.

## 🌐 Jugar online

**Haunted House** está publicado en Render y se puede acceder desde un navegador web.

🎮 **Videojuego:**

[https://haunted-house-game.onrender.com](https://haunted-house-game.onrender.com)

⚙️ **Servidor Backend:**

[https://haunted-house-eg9d.onrender.com](https://haunted-house-eg9d.onrender.com)

## 🎯 Objetivo del juego

Tu misión es sencilla, pero escapar no será tan fácil:

1. Entra en la misteriosa mansión.
2. Explora sus diferentes habitaciones.
3. Encuentra las tres llaves escondidas.
4. Evita a los fantasmas.
5. Desbloquea la salida.
6. ¡Escapa junto a los demás jugadores!

**¿Serás capaz de sobrevivir a la noche?**

## 👩‍💻 Desarrollo

Proyecto desarrollado por **Loubna Houta**, estudiante de segundo curso del ciclo formativo de grado superior de Desarrollo de Aplicaciones Multiplataforma (DAM).

---

<p align="center">
  <strong>👻 HAUNTED HOUSE — LA NOCHE NO HA HECHO MÁS QUE EMPEZAR...</strong>
</p>
