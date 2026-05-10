# GitNexus Setup - pry-f-eth Project

Guía completa de configuración local de GitNexus para el proyecto `pry-f-eth`, basada en la sesión de setup del 2026-05-07.

---

## 📋 Información Importante

### Ubicaciones Clave
| Componente | Ruta |
|------------|------|
| **GitNexus repo** | `~/tools/gitnexus` |
| **Proyecto pry-f-eth** | `~/apps/pry-f-eth` |
| **Backend (API/MCP)** | Puerto `4747` |
| **Frontend (Web UI)** | Puerto `5173` |
| **Config MCP OpenCode** | `~/.config/opencode/config.json` |
| **Índice del proyecto** | `~/apps/pry-f-eth/.gitnexus/` |
| **Subagente setup** | `.gitnexus/agents/GitNexus-agent.md` |
| **Archivo de reglas** | `~/apps/pry-f-eth/AGENTS.md` |

### Versiones Requeridas
- **Node.js**: ≥20.19.0 o ≥22.12.0 (recomendado: v22.22.2)
- **npm**: Compatible con Node 22 (v10.9.7)
- **NVM**: Para gestión de versiones (instalado en `~/.nvm/`)

---

## 🚀 Instalación Paso a Paso

### 1. Instalar/Verificar Node.js v22 con NVM

```bash
# Verificar versión actual
node --version
# Si es < 22, instalar NVM y Node 22:

# Instalar NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

# Recargar terminal o ejecutar:
source ~/.nvm/nvm.sh

# Instalar y usar Node 22
nvm install 22
nvm use 22
nvm alias default 22  # Opcional: hacer default

# Verificar
node --version  # Debe decir v22.x.x
```

### 2. Clonar GitNexus (si no está)

```bash
# Clonar fuera del proyecto (mismo nivel que pry-f-eth)
cd ~/tools/
git clone https://github.com/abhigyanpatwari/GitNexus.git gitnexus

# Resultado: ~/tools/gitnexus/
```

### 3. Configurar gitnexus-shared (dependencias compartidas)

```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-shared
rm -rf node_modules
npm install
npm run build
```

### 4. Configurar gitnexus-web (frontend)

```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-web
rm -rf node_modules package-lock.json
npm install
# NO ejecutar npm run dev todavía (ver sección de servidores)
```

### 5. Configurar Backend (gitnexus repo raíz)

```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus
rm -rf node_modules
npm install
# Verificar scripts disponibles:
npm run
```

### 6. Indexar el proyecto pry-f-eth

```bash
cd ~/apps/pry-f-eth
npx gitnexus analyze
# Fuerza re-indexado si es necesario:
npx gitnexus analyze --force
```

---

## 🚦 Iniciar Servidores (Usando tmux)

### Por qué tmux?
Los servidores deben ejecutarse en sesiones persistentes para que no se cierren al salir de la terminal. Tmux permite mantenerlos vivos.

### Iniciar Backend (puerto 4747)

```bash
# Verificar que puerto 4747 esté libre
lsof -i :4747 2>/dev/null || echo "Puerto libre"

# Limpiar procesos anteriores si es necesario
lsof -ti :4747 | xargs kill -9 2>/dev/null

# Iniciar backend en tmux
source ~/.nvm/nvm.sh && nvm use 22
tmux new-session -d -s gitnexus-backend "cd ~/tools/gitnexus && npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | tee /tmp/gitnexus-backend.log"

# Verificar que inició
sleep 3
tmux list-sessions  # Debe mostrar: gitnexus-backend
curl http://localhost:4747/api/repos  # Debe mostrar pry-f-eth
```

**Salida esperada:**
```
MCP HTTP endpoints mounted at /api/mcp
GitNexus server running on http://localhost:4747
```

### Iniciar Frontend (puerto 5173)

```bash
# Verificar que puerto 5173 esté libre
lsof -i :5173 2>/dev/null || echo "Puerto libre"

# Iniciar frontend en tmux
source ~/.nvm/nvm.sh && nvm use 22
tmux new-session -d -s gitnexus-frontend "cd ~/tools/gitnexus/gitnexus-web && npm run dev 2>&1 | tee /tmp/gitnexus-frontend.log"

# Verificar que inició
sleep 5
tmux list-sessions  # Debe mostrar: gitnexus-frontend
curl -s -I http://localhost:5173 | head -5  # Debe responder HTTP 200
```

**Salida esperada:**
```
VITE v8.x.x  ready in xxx ms
➜  Local:   http://localhost:5173/
```

---

## ✅ Verificación de Configuración

### 1. Backend API responde
```bash
curl http://localhost:4747/api/repos
```
**Resultado esperado:**
```json
[
  {
    "name": "pry-f-eth",
    "path": "/home/jav/apps/pry-f-eth",
    "indexedAt": "2026-05-06T21:13:57.770Z",
    "stats": {"files": 4, "nodes": 7, "edges": 4, ...}
  }
]
```

### 2. Frontend auto-detecta backend
- Abrir en navegador: `http://localhost:5173`
- La página debe decir "Waiting for server..." y luego conectarse automáticamente
- Debe mostrar `pry-f-eth` en la lista de repos

### 3. OpenCode MCP configurado
```bash
cat ~/.config/opencode/config.json
```
**Contenido esperado:**
```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "gitnexus": {
      "type": "local",
      "command": ["gitnexus", "mcp"]
    }
  }
}
```

**Mejor opción (usar npx):**
```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "gitnexus": {
      "type": "local",
      "command": ["npx", "-y", "gitnexus@latest", "mcp"]
    }
  }
}
```

### 4. Índice del proyecto existe
```bash
ls -la ~/apps/pry-f-eth/.gitnexus/
# Debe mostrar: lbug/, lbug.wal, meta.json, agents/
```

### 5. Subagente creado
```bash
ls -la ~/apps/pry-f-eth/.gitnexus/agents/GitNexus-agent.md
```

---

## 🌐 Acceso a la UI

### Opción A: Frontend Local (Recomendado)
```
http://localhost:5173
```
- Auto-conecta al backend en `localhost:4747`
- Muestra `pry-f-eth` indexado

### Opción B: UI Hosted (Vercel)
```
https://gitnexus.vercel.app/?project=pry-f-eth&server=http%3A%2F%2Flocalhost%3A4747
```
- Usa la UI alojada pero se conecta a tu backend local

---

## 🛠️ Gestión de Servidores (tmux)

### Ver sesiones activas
```bash
tmux list-sessions
# Debe mostrar:
# gitnexus-backend: 1 windows
# gitnexus-frontend: 1 windows
```

### Ver logs de los servidores
```bash
# Backend log
tmux capture-pane -t gitnexus-backend -p
# o ver archivo:
cat /tmp/gitnexus-backend.log

# Frontend log
tmux capture-pane -t gitnexus-frontend -p
# o ver archivo:
cat /tmp/gitnexus-frontend.log
```

### Reconectar a una sesión (ver salida en vivo)
```bash
# Reconectar al backend
tmux attach -t gitnexus-backend
# Para salir sin detener: Ctrl+B luego D

# Reconectar al frontend
tmux attach -t gitnexus-frontend
```

### Detener servidores
```bash
# Detener backend
tmux kill-session -t gitnexus-backend

# Detener frontend
tmux kill-session -t gitnexus-frontend

# O matar por puerto:
lsof -ti :4747 | xargs kill -9
lsof -ti :5173 | xargs kill -9
```

---

## 🔧 Solución de Problemas

### Error: EBADENGINE (Node version)
**Síntoma:** Warnings de paquetes requiriendo Node ≥20.19.0 o ≥22.12.0
**Causa:** Ejecutando con Node < 22
**Solución:**
```bash
source ~/.nvm/nvm.sh
nvm use 22
# Reinstalar dependencias:
cd ~/tools/gitnexus/gitnexus-web
rm -rf node_modules package-lock.json
npm install
```

### Error: Segmentation fault (Backend crashea)
**Síntoma:** Backend inicia pero crashea con "Segmentation fault"
**Causa:** Módulos nativos compilados para Node 20, ejecutando con Node 22 (o viceversa)
**Solución:**
```bash
# Limpiar e instalar con Node 22
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus
rm -rf node_modules
npm install
# Iniciar con Node 22:
npx gitnexus serve
```

### Error: Cannot find native binding (rolldown)
**Síntoma:** Error en `npm run dev` del frontend
**Causa:** Dependencias nativas corruptas por versión de Node incorrecta
**Solución:**
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-web
rm -rf node_modules package-lock.json
npm install
```

### Error: Port 4747 already in use
**Síntoma:** "Failed to start GitNexus server: listen EADDRINUSE"
**Solución:**
```bash
# Matar proceso ocupando el puerto
lsof -ti :4747 | xargs kill -9
# O usar puerto diferente:
npx gitnexus serve --port 4748
```

### Frontend no conecta al backend
**Verificación:**
```bash
# 1. Backend responde?
curl http://localhost:4747/api/repos

# 2. Frontend corriendo?
curl http://localhost:5173

# 3. CORS? Backend debe iniciarse con --host 0.0.0.0
cd ~/tools/gitnexus
npx gitnexus serve --host 0.0.0.0 --port 4747
```

---

## 📝 Configuración de OpenCode

### Ubicación
`~/.config/opencode/config.json`

### Configuración recomendada
```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"],
  "mcp": {
    "gitnexus": {
      "type": "local",
      "command": ["npx", "-y", "gitnexus@latest", "mcp"]
    }
  }
}
```

### Verificar que GitNexus MCP está disponible
1. Reiniciar OpenCode
2. Abrir proyecto `pry-f-eth`
3. Verificar herramientas disponibles: `gitnexus_query`, `gitnexus_context`, `gitnexus_impact`, etc.

---

## 🤖 Subagente GitNexus

### Ubicación
`.gitnexus/agents/GitNexus-agent.md` (relativo a `~/apps/pry-f-eth/`)

### Propósito
Subagente especializado para automatizar:
- Instalación de GitNexus
- Configuración de Node.js v22+
- Resolución de errores (segmentation fault, EBADENGINE)
- Configuración de OpenCode MCP
- Verificación end-to-end

### Cuándo usarlo
- Setup inicial
- Backend crashes (segmentation fault)
- Problemas de versión de Node.js
- Reconexión del servidor local al proyecto

### Cómo despacharlo (desde OpenCode)
```
Task(
  description: "Setup GitNexus locally",
  prompt: "Follow instructions in .gitnexus/agents/GitNexus-agent.md",
  subagent_type: "ETH/debug"
)
```

---

## 📚 Referencias

- **Repositorio GitNexus**: https://github.com/abhigyanpatwari/GitNexus
- **Documentación**: https://github.com/abhigyanpatwari/GitNexus/blob/main/README.md
- **Wiki**: https://github.com/abhigyanpatwari/GitNexus/wiki
- **Discord**: https://discord.gg/MgJrmsqr62

---

## 📋 Resumen de Comandos Útiles

```bash
# === NODE.JS / NVM ===
node --version                    # Ver versión actual
nvm use 22                       # Cambiar a Node 22
source ~/.nvm/nvm.sh              # Cargar NVM en shell

# === GITNEXUS SETUP ===
cd ~/tools/gitnexus/gitnexus-shared && npm install && npm run build
cd ~/tools/gitnexus/gitnexus-web && npm install
cd ~/tools/gitnexus && npm install

# === INDEXAR PROYECTO ===
cd ~/apps/pry-f-eth && npx gitnexus analyze

# === INICIAR SERVIDORES (TMUX) ===
# Backend
tmux new-session -d -s gitnexus-backend "cd ~/tools/gitnexus && npx gitnexus serve --host 0.0.0.0 --port 4747"
# Frontend
tmux new-session -d -s gitnexus-frontend "cd ~/tools/gitnexus/gitnexus-web && npm run dev"

# === VERIFICAR ===
curl http://localhost:4747/api/repos    # Backend API
curl http://localhost:5173                # Frontend responde
tmux list-sessions                      # Servidores corriendo

# === DETENER SERVIDORES ===
tmux kill-session -t gitnexus-backend
tmux kill-session -t gitnexus-frontend
# O por puerto:
lsof -ti :4747 | xargs kill -9
lsof -ti :5173 | xargs kill -9
```

---

*Documento generado automáticamente basado en la sesión de configuración del 2026-05-07.*


¡Configuración completada! Aquí está el resumen final de todo lo que logramos:
---
✅ Configuración GitNexus Completada
1. Backend corriendo ✅
- Sesión tmux: gitnexus-backend
- Puerto: 4747
- API responde: curl http://localhost:4747/api/repos muestra pry-f-eth indexado
- Sin crashes: Node v22.22.2 activo, sin "Segmentation fault"
2. Frontend corriendo ✅
- Sesión tmux: gitnexus-frontend
- Puerto: 5173
- Vite listo: http://localhost:5173/
- Auto-conecta al backend en 4747
3. OpenCode MCP config ✅
~/.config/opencode/config.json
{
  "mcp": {
    "gitnexus": {
      "type": "local",
      "command": ["gitnexus", "mcp"]
    }
  }
}
4. Subagente creado ✅
- Ubicación: .gitnexus/agents/GitNexus-agent.md
- Referenciado en AGENTS.md (líneas 43-50)
---
🌐 Cómo acceder a la UI
Opción A: Frontend local (recomendado)
http://localhost:5173
La página detectará automáticamente el backend y mostrará pry-f-eth.
Opción B: UI hosted (ya funciona)
https://gitnexus.vercel.app/?project=pry-f-eth&server=http%3A%2F%2Flocalhost%3A4747
---
📋 Comandos útiles para gestionar los servidores
# Ver sesiones tmux activas
tmux list-sessions
# → gitnexus-backend: 1 windows
# → gitnexus-frontend: 1 windows
# Ver logs del backend
tmux capture-pane -t gitnexus-backend -p
# Ver logs del frontend
tmux capture-pane -t gitnexus-frontend -p
# Detener backend
tmux kill-session -t gitnexus-backend
# Detener frontend
tmux kill-session -t gitnexus-frontend
# Reconectar a una sesión (para ver la salida en vivo)
tmux attach -t gitnexus-backend
# Salir de tmux sin detener: Ctrl+B luego D
---
⚠️ Mejora recomendada para MCP config
Actualiza ~/.config/opencode/config.json para usar npx (más confiable):
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "gitnexus": {
      "type": "local",
      "command": ["npx", "-y", "gitnexus@latest", "mcp"]
    }
  }
}
---
✅ Todo listo
- ✅ Node.js v22+ instalado y configurado
- ✅ GitNexus repo en ~/tools/gitnexus
- ✅ Backend corriendo en 4747
- ✅ Frontend corriendo en 5173
- ✅ pry-f-eth indexado y accesible
- ✅ OpenCode MCP configurado
- ✅ Subagente de setup creado y referenciado
¡Disfruta de GitNexus con pry-f-eth! 🎉