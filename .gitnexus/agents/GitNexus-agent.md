# GitNexus Agent — Setup & Maintenance Subagent

Subagente especializado para instalar, configurar y mantener GitNexus local para el proyecto `pry-f-eth`.

> **Proyecto**: pry-f-eth (`/home/jav/apps/pry-f-eth`)
> **GitNexus repo**: `~/tools/gitnexus` (clonado de https://github.com/abhigyanpatwari/GitNexus)
> **Sesión de setup**: 2026-05-07
> **Herramienta**: OpenCode con superpowers plugin

---

## 📋 Prerrequisitos

| Requisito | Versión Mínima | Recomendada |
|-----------|---------------|-------------|
| Node.js | ≥20.19.0 o ≥22.12.0 | **v22.22.2** |
| npm | Compatible con Node 22 | v10.9.7 |
| NVM | cualquiera | ~/.nvm/ instalado |

---

## 🚀 Flujo de Setup Completo

### Fase 1: Verificar/Instalar Node.js v22 con NVM

```bash
# Verificar versión actual
node --version

# Si no está, instalar NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

# Recargar NVM
source ~/.nvm/nvm.sh

# Instalar y usar Node 22
nvm install 22
nvm use 22
nvm alias default 22   # Opcional

# Verificar
node --version   # Debe decir v22.x.x
```

### Fase 2: Clonar GitNexus

```bash
mkdir -p ~/tools
cd ~/tools
git clone https://github.com/abhigyanpatwari/GitNexus.git gitnexus
# Resultado: ~/tools/gitnexus/
```

### Fase 3: Instalar Dependencias (SIEMPRE con Node 22)

**⚠️ REGLA CRÍTICA**: Cada comando npm debe ejecutarse con Node 22. Prefixear con:
```bash
source ~/.nvm/nvm.sh && nvm use 22
```

#### 3a. gitnexus-shared (dependencias compartidas)
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-shared
rm -rf node_modules
npm install
npm run build
```

#### 3b. gitnexus-web (frontend)
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-web
rm -rf node_modules package-lock.json
npm install
```

#### 3c. Backend (gitnexus raíz)
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus
rm -rf node_modules
npm install
```

### Fase 4: Indexar pry-f-eth

```bash
cd ~/apps/pry-f-eth
npx gitnexus analyze
# Fuerza re-indexado si es necesario:
npx gitnexus analyze --force
```

---

## 🚦 Iniciar Servidores con tmux

**Por qué tmux**: Los servidores deben ejecutarse en sesiones persistentes. `nohup` NO funciona — el proceso se cierra al terminar la shell.

### Iniciar Backend (puerto 4747)

```bash
# Verificar puerto libre
lsof -i :4747 2>/dev/null || echo "Puerto libre"

# Limpiar procesos anteriores
lsof -ti :4747 | xargs kill -9 2>/dev/null

# Iniciar backend en tmux
source ~/.nvm/nvm.sh && nvm use 22
tmux new-session -d -s gitnexus-backend "cd ~/tools/gitnexus && npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | tee /tmp/gitnexus-backend.log"

# Verificar
sleep 3
tmux list-sessions   # Debe mostrar: gitnexus-backend
curl http://localhost:4747/api/repos   # Debe responder con pry-f-eth
```

### Iniciar Frontend (puerto 5173)

```bash
# Verificar puerto libre
lsof -i :5173 2>/dev/null || echo "Puerto libre"

# Iniciar frontend en tmux
source ~/.nvm/nvm.sh && nvm use 22
tmux new-session -d -s gitnexus-frontend "cd ~/tools/gitnexus/gitnexus-web && npm run dev 2>&1 | tee /tmp/gitnexus-frontend.log"

# Verificar
sleep 5
tmux list-sessions   # Debe mostrar: gitnexus-frontend
curl -s -I http://localhost:5173 | head -5   # Debe responder HTTP 200
```

---

## ✅ Verificación End-to-End

### 1. Backend API responde
```bash
curl http://localhost:4747/api/repos
```
**Esperado:**
```json
[{
  "name": "pry-f-eth",
  "path": "/home/jav/apps/pry-f-eth",
  "indexedAt": "2026-05-06T21:13:57.770Z",
  "stats": {"files": 4, "nodes": 7, "edges": 4}
}]
```

### 2. Frontend accesible
- Local: http://localhost:5173
- Hosted: https://gitnexus.vercel.app/?project=pry-f-eth&server=http%3A%2F%2Flocalhost%3A4747

### 3. MCP config correcta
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

### 4. Índice del proyecto existe
```bash
ls -la ~/apps/pry-f-eth/.gitnexus/
# Debe mostrar: agents/, lbug/, lbug.wal, meta.json
```

### 5. Subagente existe
```bash
ls -la ~/apps/pry-f-eth/.gitnexus/agents/GitNexus-agent.md
```

---

## 🛠️ Gestión de Servidores tmux

| Acción | Comando |
|--------|---------|
| Listar sesiones | `tmux list-sessions` |
| Ver log backend | `tmux capture-pane -t gitnexus-backend -p` o `cat /tmp/gitnexus-backend.log` |
| Ver log frontend | `tmux capture-pane -t gitnexus-frontend -p` o `cat /tmp/gitnexus-frontend.log` |
| Reconectar backend | `tmux attach -t gitnexus-backend` (salir: Ctrl+B luego D) |
| Reconectar frontend | `tmux attach -t gitnexus-frontend` |
| Detener backend | `tmux kill-session -t gitnexus-backend` |
| Detener frontend | `tmux kill-session -t gitnexus-frontend` |
| Matar por puerto | `lsof -ti :4747 \| xargs kill -9` |
| Matar por puerto | `lsof -ti :5173 \| xargs kill -9` |

---

## 🔧 Errores Conocidos y Soluciones

### 1. EBADENGINE — Node version mismatch
**Síntoma:** Warnings/errors de paquetes requiriendo Node ≥20.19.0 o ≥22.12.0.
**Causa:** Ejecutando npm con Node < 22 (ej. Node 20).
**Solución:**
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-web
rm -rf node_modules package-lock.json
npm install
```

### 2. Segmentation fault — Backend crashea
**Síntoma:** Backend inicia pero crashea con "Segmentation fault" (signal 11).
**Causa:** Módulos nativos (C++) compilados para una versión de Node, ejecutándose con otra.
**Solución:**
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus
rm -rf node_modules
npm install
npx gitnexus serve   # Ahora debe funcionar
```

### 3. Cannot find native binding (rolldown) — Frontend fails
**Síntoma:** Error al ejecutar `npm run dev` en frontend: "Cannot find module .../rolldown...".
**Causa:** Dependencias nativas de Vite/rolldown corruptas por instalarse con Node incorrecto.
**Solución:**
```bash
source ~/.nvm/nvm.sh && nvm use 22
cd ~/tools/gitnexus/gitnexus-web
rm -rf node_modules package-lock.json
npm install
```

### 4. EADDRINUSE — Puerto 4747 ocupado
**Síntoma:** "Failed to start GitNexus server: listen EADDRINUSE :::4747".
**Causa:** Proceso previo de GitNexus quedó corriendo.
**Solución:**
```bash
lsof -ti :4747 | xargs kill -9
# Verificar:
lsof -i :4747 2>/dev/null || echo "Puerto libre"
# Iniciar de nuevo
```

### 5. NVM no cargado en bash tool
**Síntoma:** `nvm: command not found` al ejecutar comandos en OpenCode.
**Causa:** Cada invocación de `bash` tool inicia un nuevo shell sin rc files interactivos.
**Solución:** Siempre prefixear comandos npm/node con:
```bash
source ~/.nvm/nvm.sh && nvm use 22
```

### 6. nohup no mantiene backend vivo
**Síntoma:** Backend se cierra al terminar la sesión de terminal.
**Causa:** `nohup` no es suficiente para mantener procesos hijos vivos en entornos no interactivos.
**Solución:** Usar `tmux` para sesiones persistentes.

---

## 🌐 Acceso a la UI

| Opción | URL | Notas |
|--------|-----|-------|
| Frontend Local | http://localhost:5173 | Auto-conecta al backend |
| UI Hosted (Vercel) | https://gitnexus.vercel.app/?project=pry-f-eth&server=http%3A%2F%2Flocalhost%3A4747 | Conéctate a tu backend local desde la web |

---

## 📁 Archivos del Proyecto

| Archivo | Ruta | Propósito |
|---------|------|-----------|
| `GitNexus-agent.md` (este) | `.gitnexus/agents/GitNexus-agent.md` | Subagente dispatchable |
| `GitNexus-setup.md` | `.gitnexus/agents/GitNexus-setup.md` | Documentación completa de setup (531 líneas) |
| `AGENTS.md` | `~/apps/pry-f-eth/AGENTS.md` | Reglas del proyecto (referencia al subagente en líneas 43-50) |
| Config MCP | `~/.config/opencode/config.json` | Configuración MCP de GitNexus para OpenCode |
| Log backend | `/tmp/gitnexus-backend.log` | Log del servidor backend |
| Log frontend | `/tmp/gitnexus-frontend.log` | Log del servidor frontend |

---

## 📝 Cómo Despachar este Subagente

Desde OpenCode, usar el Task tool:

```
Task(
  description: "Setup GitNexus locally",
  prompt: "Follow instructions in .gitnexus/agents/GitNexus-agent.md",
  subagent_type: "ETH/debug"
)
```

**Cuándo despachar:**
- Setup inicial de GitNexus en un entorno nuevo
- Backend crashea con "Segmentation fault"
- Problemas de versión de Node.js
- Reconexión del servidor local al proyecto
- Frontend no inicia (native binding errors)
- Puerto 4747/5173 ocupado

---

## 📚 Referencias

- **Repositorio GitNexus**: https://github.com/abhigyanpatwari/GitNexus
- **Documentación**: https://github.com/abhigyanpatwari/GitNexus/blob/main/README.md
- **Wiki**: https://github.com/abhigyanpatwari/GitNexus/wiki
- **Discord**: https://discord.gg/MgJrmsqr62

---

## ⚙️ Resumen de Configuración Actual (2026-05-07)

```
Node.js:     v22.22.2 (via NVM)
Backend:     corriendo en tmux (sesión: gitnexus-backend) → puerto 4747
Frontend:    corriendo en tmux (sesión: gitnexus-frontend) → puerto 5173
MCP config:  npx -y gitnexus@latest mcp (en ~/.config/opencode/config.json)
Índice:      pry-f-eth: 4 files, 7 nodes, 4 edges (indexado: 2026-05-06)
```

---

## ⚡ Comandos Rápidos (Copy-Paste)

```bash
# === NODE ===
source ~/.nvm/nvm.sh && nvm use 22

# === SETUP COMPLETO (orden) ===
cd ~/tools/gitnexus/gitnexus-shared && rm -rf node_modules && npm install && npm run build
cd ~/tools/gitnexus/gitnexus-web && rm -rf node_modules package-lock.json && npm install
cd ~/tools/gitnexus && rm -rf node_modules && npm install
cd ~/apps/pry-f-eth && npx gitnexus analyze

# === INICIAR BACKEND ===
lsof -ti :4747 | xargs kill -9 2>/dev/null
source ~/.nvm/nvm.sh && nvm use 22
tmux new-session -d -s gitnexus-backend "cd ~/tools/gitnexus && npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | tee /tmp/gitnexus-backend.log"
sleep 3 && curl http://localhost:4747/api/repos

# === INICIAR FRONTEND ===
lsof -ti :5173 | xargs kill -9 2>/dev/null
source ~/.nvm/nvm.sh && nvm use 22
tmux new-session -d -s gitnexus-frontend "cd ~/tools/gitnexus/gitnexus-web && npm run dev 2>&1 | tee /tmp/gitnexus-frontend.log"
sleep 5 && curl -s -I http://localhost:5173 | head -5

# === VERIFICACIÓN COMPLETA ===
echo "--- Backend API ---"
curl http://localhost:4747/api/repos
echo -e "\n--- Frontend ---"
curl -s -I http://localhost:5173 | head -5
echo -e "\n--- tmux sessions ---"
tmux list-sessions
echo -e "\n--- MCP Config ---"
cat ~/.config/opencode/config.json

# === DETENER TODO ===
tmux kill-session -t gitnexus-backend 2>/dev/null
tmux kill-session -t gitnexus-frontend 2>/dev/null
lsof -ti :4747 | xargs kill -9 2>/dev/null
lsof -ti :5173 | xargs kill -9 2>/dev/null
```

---

*Subagente actualizado: 2026-05-07. Basado en sesión de configuración real de GitNexus para pry-f-eth.*
