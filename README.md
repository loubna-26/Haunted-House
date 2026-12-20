# 👻 HAUNTED HOUSE

### Three keys. One way out. Will you survive the night?

\<p align="center">   \<img src="cliente/public/assets/maps/mansion-reference.png" alt="Haunted House Mansion" width="750"> \</p>

\<p align="center">   \<strong>A multiplayer adventure inside a mysterious mansion.\</strong>   \<br>   Explore, collect keys, avoid ghosts and escape together! \</p>

\<p align="center">
&#x20; \<a href="[https://haunted-house-game.onrender.com](https://haunted-house-game.onrender.com)">
&#x20;   🎮 PLAY HAUNTED HOUSE
&#x20; \</a>
\</p>

---

## 🏚️ About the Project

**Haunted House** is a 2D multiplayer survival adventure game developed as part of a DAM (Multiplatform Application Development) project.

Players explore a mysterious mansion, collect hidden keys, avoid ghosts and cooperate with other players to find the exit before getting caught.

The game combines exploration, teamwork, suspense and real-time multiplayer communication.

## ✨ Main Features

- 🎮 **Multiplayer:** Play together with other players.
- 🏚️ **Mansion Exploration:** Discover different rooms inside a mysterious house.
- 👻 **Ghosts:** Avoid supernatural enemies.
- 🔑 **Key Collection:** Find three keys to unlock the exit.
- 🚪 **Escape System:** Work together to escape the mansion.
- 🧍 **Character Selection:** Choose your character before playing.
- 🔊 **Sound Effects:** Immersive sounds for footsteps, ghosts, doors and interactions.
- 🌐 **Online Hosting:** Play through a web browser.

## 🖼️ Game Characters

\<p align="center">   \<img src="cliente/public/assets/images/characters/player-girl.png" alt="Girl Character" width="180">   \&nbsp;\&nbsp;\&nbsp;   \<img src="cliente/public/assets/images/characters/player-boy.png" alt="Boy Character" width="180">   \&nbsp;\&nbsp;\&nbsp;   \<img src="cliente/public/assets/images/enemies/ghst.png" alt="Ghost Enemy" width="180"> \</p>

## 🛠️ Technologies Used

| Technology   | Purpose                             |
| ------------ | ----------------------------------- |
| JavaScript   | Main programming language           |
| Phaser       | 2D game development                 |
| Vite         | Frontend development and build tool |
| Node.js      | Backend runtime                     |
| Express      | Backend server                      |
| Socket.IO    | Real-time multiplayer communication |
| HTML5 / CSS3 | Game interface and styling          |
| Git & GitHub | Version control                     |
| Render       | Online hosting                      |

## 🏗️ Project Architecture

The project is divided into two main parts:

### Frontend — Client

Built with Phaser and Vite. It handles:

- Game scenes and navigation.
- Characters and animations.
- Mansion map and interactions.
- Sound effects.
- User interface.

### Backend — Server

Built with Node.js, Express and Socket.IO. It handles:

- Multiplayer connections.
- Player communication.
- Game rooms.
- Match management.
- Real-time events.

## 📂 Project Structure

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

## 🚀 Run the Project Locally

### Requirements

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/loubna-26/Haunted-House.git
```

```bash
cd Haunted-House
```

### 2. Start the Backend

Open a terminal:

```bash
cd server
npm install
node src/index.js
```

The server will run locally on port 3000.

### 3. Start the Frontend

Open a second terminal:

```bash
cd cliente
npm install
npm run dev
```

Open the local URL provided by Vite in your browser.

## 🌐 Play Online

The game is hosted on Render.

**Game:**
[https://haunted-house-game.onrender.com](https://haunted-house-game.onrender.com)

**Backend:**
[https://haunted-house-eg9d.onrender.com](https://haunted-house-eg9d.onrender.com)

## 🎯 Game Objective

Your mission is simple:

1. Enter the mysterious mansion.
2. Explore its rooms.
3. Find the three hidden keys.
4. Avoid the ghosts.
5. Unlock the exit.
6. Escape together!

**Can you survive the night?**

## 👩‍💻 Development

Developed by **Loubna Houta** as part of the second-year DAM project.

This project explores multiplayer game development, real-time communication, frontend and backend integration, and interactive game design.

---

\<p align="center">
&#x20; \<strong>👻 HAUNTED HOUSE — THE NIGHT IS JUST BEGINNING...\</strong>
\</p>
