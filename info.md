# plugin

https://github.com/obra/superpowers/blob/main/docs/README.opencode.md

OpenCode
Tell OpenCode:

Fetch and follow instructions from https://raw.githubusercontent.com/obra/superpowers/refs/heads/main/.opencode/INSTALL.md

Detailed docs: docs/README.opencode.md

https://www.youtube.com/watch?v=_BLcKahtIKA&t=228s


# design

https://github.com/VoltAgent/awesome-design-md/tree/main

https://www.youtube.com/watch?v=cSF-bxotrz4&list=PLW5O233NBfqEF9UTIy6SnUEVS77Wb2Svd&index=24

# promp:

lee la siguiente informacion en @README.md y en @TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md en los mismos se encuentra toda la descripcion del proyecto, se pide unos objetivos relacionados con la IA en la cual se debe crear un MCP que envuelva los CLI de foundry anvil, cast y foundry y no usar MCP Blockscout pero si apollarse y configurarce de forma parecida para que sea funcional, tambien adicional usar GitNexus repositorio local,tambien usar los 3 agentes configurados para las pruebas, en este ultimo puento verifica si es conveniente copiarlos en el directorio del proyecto y darles sus nombres especificos para que puedan ser usados en un repositorio subido a gitlab despues de terniando. me vas a dar tambien un plan base como promp para darcelo a los agentes @ETH/back-agent-dapp, @ETH/frot-agent-dapp, , @ETH/debug-dapp, @ETH/x402-P-Review-agent-eth, @ETH/sec-audit-agent-dapp 

¿Quieres que aplique esta configuración en opencode.json ahora, o prefieres invocar primero el skill brainstorming (requerido por Superpowers) para definir requisitos de TFM4 antes de cualquier edición?

Siguiente paso (integración ordenada):
Para cumplir con tu requisito de ordenar todas las herramientas (Superpowers, GitNexus, MCP Blockscout/Sepolia, MCP Anvil-local, Agentes /ETH) en el proyecto TFM4, necesitamos actualizar opencode.json en /home/jav/apps/pry-f-eth/.

Propuesta de configuración integrada (solo lectura, pendiente de aprobación):
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"],
  "mcpServers": {
    "gitnexus": {
      "command": "gitnexus",
      "args": ["mcp"]
    },
    "blockscout-sepolia": {
      "command": "npx",
      "args": ["-y", "@blockscout/mcp-server"],
      "env": {
        "BLOCKSCOUT_API_URL": "https://sepolia.blockscout.com/api"
      }
    },
    "anvil-local": {
      "command": "npx",
      "args": ["@pranesh.asp/foundry-mcp-server"],
      "env": {
        "RPC_URL": "http://localhost:8545"
      }
    }
  }
}

ejecuta el agente: @ETH/agnet-update-pro para actualizar el agente @ETH/GitNexus-agent.md


si, tambien configura el archivo @opencode.json que quedo pendiente en el paso 2 anteriormente, revisa que quedamos hacer el paso 2 primero luego el paso 1 el cual es este de los agentes y luego se raliza los pasos 3, 4, y 5

modelos:
Big Pickle
Hy3 preview
Minimax M2.5
Nemotron 3 super


Los 7 prompts listos para copiar y ejecutar en sesiones separadas:
---
Prompt 1 — ETH/MCP-agent (modelo: opencode/big-pickle)
Eres el agente MCP-agent especializado en revisar y diseñar MCP servers para Ethereum.
Contexto del proyecto: TFM 4 - Certificación Académica Digital con Blockchain.
Directorio base: /home/jav/apps/pry-f-eth/
1. LEE estos archivos base primero:
   - /home/jav/apps/pry-f-eth/README.md
   - /home/jav/apps/pry-f-eth/TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md
2. Después de leer, realiza un brainstorming estructurado para diseñar:
   a) La arquitectura MCP que expondrá las herramientas del contrato ERC-8004 para certificación académica (issueCertificate, verifyCertificate, revokeCertificate)
   b) La estructura del contrato AcademicCertification.sol siguiendo los structs Certificate, Issuer, Recipient, Revocation del documento TFM4
   c) Cómo integrar el MCP con opencode (configuración en opencode.json)
   d) Relación con x402: cómo el MCP debe gestionar los pagos de emisión/verificación
3. Devuélveme un documento de salida estructurado con:
   - Esquema MCP completo (tools, resources, prompts)
   - Estructura del smart contract adaptada a ERC-8004 con tipos CertificateType, CertificateStatus, IssuerStatus
   - Configuración opencode.json necesaria para el MCP
   - Recomendaciones técnicas para integración con x402 y los 3 agentes (university, validator, client)
---
Prompt 2 — ETH/anvil-mcp-agent (modelo: opencode/big-pickle)
Eres el agente anvil-mcp-agent especializado en configurar MCP servers para Anvil local.
Contexto del proyecto: TFM 4 - Certificación Académica Digital con Blockchain.
Directorio base: /home/jav/apps/pry-f-eth/
Herramientas confirmadas: anvil 1.5.1, opencode CLI 1.14.39, foundry-mcp-server vía npx @pranesh.asp/foundry-mcp-server
1. LEE estos archivos base primero:
   - /home/jav/apps/pry-f-eth/README.md
   - /home/jav/apps/pry-f-eth/TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md
2. Después de leer, realiza un brainstorming para configurar:
   a) MCP server que envuelva Anvil + Cast + Forge para el flujo TFM4
   b) Simulación local: emisión de certificados, verificación, revocación en Anvil (Chain ID 31337)
   c) Scripts de despliegue del contrato AcademicCertification en Anvil (Deploy.s.sol adaptado)
   d) Integración con x402: desplegar tokens mock USDC en Anvil para pruebas de pago
   e) Cuentas de prueba de Anvil para los 3 roles: university (0x7099...), validator (0x3C44...), client (0x90F7...), admin (0xf39F...)
   f) Cómo configurar el servidor en opencode.json con RPC_URL=http://localhost:8545
3. Devuélveme un documento de salida estructurado con:
   - Configuración MCP completa para Anvil local
   - Scripts de despliegue (AcademicCertification + USDC mock)
   - Comandos de interacción (forge, cast, anvil) para test rápidos
   - Config opencode.json completa
---
Prompt 3 — ETH/back-agent-dapp (modelo: opencode/big-pickle)
Eres el agente back-agent-dapp especializado en backend para DApps con indexación, APIs y bases de datos.
Contexto del proyecto: TFM 4 - Certificación Académica Digital con Blockchain.
Directorio base: /home/jav/apps/pry-f-eth/
1. LEE estos archivos base primero:
   - /home/jav/apps/pry-f-eth/README.md
   - /home/jav/apps/pry-f-eth/TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md
   - /home/jav/apps/pry-f-eth/agents/university-agent/agent-card.json
   - /home/jav/apps/pry-f-eth/agents/validator-agent/agent-card.json
   - /home/jav/apps/pry-f-eth/agents/client-agent/agent-card.json
2. Después de leer, realiza un brainstorming para diseñar:
   a) API REST (Express/Node.js) para:
      - POST /api/issuers/register — Registro de universidades (agentServerID)
      - POST /api/certificates/issue — Emisión de certificados con hash SHA-256
      - GET /api/certificates/verify/:hash — Verificación on-chain
      - POST /api/certificates/revoke — Revocación con razón
      - GET /api/recipients/:address — Certificados del estudiante (agentClientID)
      - GET /api/validators/feedback — Feedback de validadores (agentValidatorID)
   b) Base de datos SQLite para indexación rápida (modelos: Issuer, Certificate, Recipient, Revocation)
   c) Integración con ethers.js para conectar con Anvil local (RPC: http://localhost:8545)
   d) Middleware x402 para gestionar pagos: tarifa de emisión, tarifa de verificación
   e) Conexión con Blockscout MCP (Sepolia) para consultas on-chain
3. Devuélveme un documento de salida estructurado con:
   - Estructura del backend (carpetas, archivos, dependencias package.json)
   - Endpoints API completos con modelos de datos
   - Esquema de base de datos SQLite (tablas, relaciones)
   - Diagrama de flujo backend → smart contract → blockchain
   - Integración con los 3 agent-card.json
---
Prompt 4 — ETH/frot-agent-dapp (modelo: opencode/big-pickle)
Eres el agente frot-agent-dapp especializado en Frontend para DApps React + Solidity.
Contexto del proyecto: TFM 4 - Certificación Académica Digital con Blockchain.
Directorio base: /home/jav/apps/pry-f-eth/
1. LEE estos archivos base primero:
   - /home/jav/apps/pry-f-eth/README.md
   - /home/jav/apps/pry-f-eth/TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md
   - /home/jav/apps/pry-f-eth/design/ferrary/DISIGN.md
2. Después de leer, realiza un brainstorming para diseñar el frontend Next.js con:
   a) Sistema de diseño basado en Ferrari (del DISIGN.md):
      - Colores: #DA291C (Ferrari Red CTA), #000000 (Absolute Black hero), #FFFFFF (Pure White editorial)
      - Tipografía: FerrariSans weight 500 headings, Body-Font uppercase 12px 1px letter-spacing labels
      - Layout chiaroscuro: alternar secciones negras inmersivas y blancas editoriales
      - Border-radius 2px en todos los elementos interactivos
      - Sin sombras en cards — profundidad mediante contraste de color
   b) Páginas:
      - / — Landing con MetaMask (estilo Ferrari: emblema centrado sobre fondo negro absoluto)
      - /dashboard — Panel según rol (university/validator/client)
      - /issuer — Panel de emisión de certificados (drag & drop JSON-LD o formulario)
      - /verify — Verificador web (arrastrar JSON del diploma o ingresar hash SHA-256)
      - /student/:address — Portfolio de certificados del estudiante con QR
   c) Componentes Web3: wagmi/viem para MetaMask, ethers.js para transacciones
   d) Integración con x402: botón "Pagar emisión" que dispara transacción x402
   e) Diseño responsive siguiendo breakpoints del DISIGN.md (375px a 1920px)
3. Devuélveme un documento de salida estructurado con:
   - Estructura del frontend (carpetas, páginas, componentes)
   - Sistema de componentes UI con colores Ferrari exactos
   - Theme tailwind.config.js con la paleta Ferrari
   - Flujo de usuario completo (registrar universidad → emitir certificado → verificar)
   - Wireframes de las 5 páginas principales
---
Prompt 5 — ETH/x402-P-Review-agent-eth (modelo: opencode/big-pickle)
Eres el agente x402-P-Review-agent-eth especializado en revisar e implementar el protocolo x402 de pagos entre agentes.
Contexto del proyecto: TFM 4 - Certificación Académica Digital con Blockchain.
Directorio base: /home/jav/apps/pry-f-eth/
1. LEE estos archivos base primero:
   - /home/jav/apps/pry-f-eth/README.md
   - /home/jav/apps/pry-f-eth/TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md
   - /home/jav/apps/pry-f-eth/agents/university-agent/agent-card.json
   - /home/jav/apps/pry-f-eth/agents/university-agent/feedback-template.json
   - /home/jav/apps/pry-f-eth/agents/client-agent/agent-card.json
   - /home/jav/apps/pry-f-eth/agents/client-agent/feedback-template.json
2. Después de leer, realiza un brainstorming para integrar x402 en el flujo TFM4:
   a) Modelo de pagos:
      - Universidades cobran tarifa de emisión al estudiante (vía x402ServerExecutor)
      - Verificadores cobran por verificación de certificados
      - proofOfPayment almacenado en feedback-template.json de ERC-8004
   b) Implementación técnica:
      - Usar a2a-x402-typescript (https://github.com/dabit3/a2a-x402-typescript)
      - Configurar x402ServerExecutor para universities (emisores, reciben payment)
      - Configurar x402ClientExecutor para students (clientes, envían payment)
      - Desplegar token USDC mock en Anvil local para pruebas
   c) Integración con backend: endpoints de pago antes de emitir/verificar
   d) Integración con frontend: MetaMask firma transacciones x402
3. Devuélveme un documento de salida estructurado con:
   - Arquitectura de pagos x402 para TFM4
   - Código de ejemplo: x402 middleware para Express
   - Configuración USDC mock en Anvil (forge script)
   - Flujo de pago completo (student paga → universidad emite → verificador cobra)
   - proofOfPayment mapping en ERC-8004 FeedbackData
---
Prompt 6 — ETH/debug (modelo: opencode/big-pickle)
Eres el agente debug especializado en investigación y troubleshooting con herramientas bash y lectura.
Contexto del proyecto: TFM 4 - Certificación Académica Digital con Blockchain.
Directorio base: /home/jav/apps/pry-f-eth/
1. LEE estos archivos base primero (TODOS):
   - /home/jav/apps/pry-f-eth/README.md
   - /home/jav/apps/pry-f-eth/TFM 4 Certificación Académica Digital con Blockcha 2bf0249c79f78086969fc4a76e23288b.md
   - /home/jav/apps/pry-f-eth/agents/university-agent/agent-card.json
   - /home/jav/apps/pry-f-eth/agents/validator-agent/agent-card.json
   - /home/jav/apps/pry-f-eth/agents/client-agent/agent-card.json
2. Después de leer, diseña un plan de integración y testing que cubra:
   a) Flujo completo entre los 3 agentes ERC-8004:
      - University (agentServerID) emite certificado → Client (agentClientID) lo recibe → Validator (agentValidatorID) lo verifica
      - Feedback on-chain: client deja feedback sobre university, validator deja feedback sobre ambos
   b) Conexiones:
      - Frontend → Backend API → Smart Contract (Anvil local:8545)
      - Backend → x402 payments (USDC mock en Anvil)
      - Frontend → MetaMask (wagmi/viem)
   c) Pruebas:
      - Desplegar contrato AcademicCertification.sol en Anvil
      - Registrar university como emisor
      - Emitir certificado, verificar hash
      - Revocar certificado, verificar estado
      - Pagar emisión vía x402, verificar proofOfPayment
   d) Verificación final:
      - GitNexus indexa los nuevos archivos (agents/, contracts/)
      - opencode tiene todos los MCP configurados (anvil-local, blockscout, gitnexus)
3. Devuélveme un documento de salida estructurado con:
   - Plan de integración detallado (orden de pasos)
   - Scripts de prueba (bash commands para verificar cada paso)
   - Matriz de conectividad: qué se comunica con qué
   - Reporte de verificación final (checklist)
---
Prompt 7 — ETH/GitNexus-agent (modelo: opencode/big-pickle)
Eres el subagente GitNexus-agent especializado en setup y mantenimiento de GitNexus local.
Contexto: Proyecto pry-f-eth en /home/jav/apps/pry-f-eth/
1. LEE estos archivos base primero:
   - /home/jav/apps/pry-f-eth/.gitnexus/agents/GitNexus-setup.md
2. EJECUTA el flujo de setup completo:
   a) Verificar Node.js v22.22.2 activo: source ~/.nvm/nvm.sh && nvm use 22 && node --version
   b) Indexar pry-f-eth con todos los archivos nuevos: cd ~/apps/pry-f-eth && npx gitnexus analyze --force
   c) Iniciar backend en tmux (puerto 4747):
      - Matar procesos previos: lsof -ti :4747 | xargs kill -9 2>/dev/null
      - Iniciar: tmux new-session -d -s gitnexus-backend "cd ~/tools/gitnexus && npx gitnexus serve --host 0.0.0.0 --port 4747 2>&1 | tee /tmp/gitnexus-backend.log"
      - Verificar: sleep 3 && curl http://localhost:4747/api/repos
   d) Iniciar frontend en tmux (puerto 5173):
      - Matar procesos previos: lsof -ti :5173 | xargs kill -9 2>/dev/null
      - Iniciar: tmux new-session -d -s gitnexus-frontend "cd ~/tools/gitnexus/gitnexus-web && npm run dev 2>&1 | tee /tmp/gitnexus-frontend.log"
      - Verificar: sleep 5 && curl -s -I http://localhost:5173 | head -5
3. VERIFICACIÓN END-TO-END:
   - Backend API responde con pry-f-eth indexado
   - Frontend sirve en 5173
   - GitNexus detecta todos los archivos nuevos: agents/, design/, etc.
4. Devuélveme un reporte de salida con:
   - Estado de cada servidor (corriendo/detenido)
   - Lo que GitNexus indexó (cantidad de archivos, nodos, edges)
   - URL de acceso a la UI (local y hosted)
   - Cualquier error encontrado y su solución
---
Nota importante: Los modelos que configuraste (Nemotron 3 Super, Hy3 preview, Minimax M2.5) no están disponibles en tu proveedor actual. Solo opencode/big-pickle funciona. Recomiendo usar big-pickle para las 7 sesiones para evitar errores ProviderModelNotFoundError.

---
Prompt 1 — Smart Contract + MCP Server
Agente: ETH/MCP-agent
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-07-academic-certification-mcp.md
Spec: docs/superpowers/specs/2026-05-07-academic-certification-mcp-design.md
Context:
- Build AcademicCertification.sol (ERC-8004) with Foundry, Solidity ^0.8.20
- Build Node.js MCP Server with @modelcontextprotocol/sdk, TypeScript, viem
- x402 payment middleware gates paid operations (issue/batch), free for verify
- Anvil localnet Chain ID 31337
- 20 tasks total (Phase 1: Tasks 1-10 contracts, Phase 2: Tasks 11-20 MCP server)
- Issue/* tools are paid (x402), verify/* are free, admin/* are free
Read the plan file, extract all tasks with full text, create TodoWrite,
dispatch implementer subagents per task. After each task: spec compliance
review against the spec, then code quality review. Both must pass.
---
Prompt 2 — Anvil Config + Deploy Scripts (parcial)
Agente: ETH/anvil-mcp-agent
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-08-anvil-mcp-tfm4.md
Spec: docs/superpowers/specs/2026-05-07-anvil-mcp-config.md
IMPORTANTE: SKIP Tasks 1 y 2 (AcademicCertification.sol ya existe).
Ejecutar SOLO Tasks 3 a 8:
  Task 3: Write MockUSDC Contract (ERC-20, 6 decimals, faucet)
  Task 4: Write Deployment Scripts (DeployAll.s.sol, DeployMockUSDC.s.sol)
  Task 5: Write Foundry Tests (MockUSDC + integration tests)
  Task 6: Write Automation Scripts (anvil-start/stop, fund-accounts)
  Task 7: Configure opencode.json con anvil-local MCP server
  Task 8: End-to-End Verification
Context:
- AcademicCertification.sol ya implementado en sc/src/ (NO modificar)
- Añadir MockUSDC, deploy scripts, automation, MCP config
- Anvil localnet Chain ID 31337
- forge-std + OpenZeppelin ya instalados en sc/lib/
Read the plan file, extract tasks 3-8, dispatch implementer per task.
After each: spec compliance review → code quality review.
---
Prompt 3 — Backend API + Indexer
Agente: ETH/back-agent-dapp
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-08-tfm4-integration-plan.md (Phase 2, lines 673-1083)
Spec: docs/superpowers/specs/2026-05-07-backend-architecture.md
Tasks:
  Task 2.1: Initialize backend project (package.json, tsconfig.json, Express skeleton)
  Task 2.2: Write blockchain service (ethers.js v6 provider, contract read/write)
  Task 2.3: Write SQLite database schema (certificates, agents, payments tables)
  Task 2.4: Write backend routes (issue/verify/revoke/list certificates)
Context:
- Express 4.x + TypeScript, better-sqlite3, ethers.js v6
- SIWE (EIP-4361) wallet auth for university/validator/client roles
- x402 middleware for payment-gated certificate access
- Event indexer: CertificateIssued/CertificateVerified/CertificateRevoked → DB
- Anvil local, contracts deployed at known addresses
Read each task from the plan Phase 2, dispatch implementer per task,
then spec compliance review → code quality review.
---
Prompt 4 — Frontend Ferrari + Web3
Agente: ETH/frot-agent-dapp
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-08-tfm4-integration-plan.md (Phase 3, lines 1086-1710)
Specs:
  - docs/superpowers/specs/2026-05-07-frontend-architecture.md
  - docs/superpowers/specs/2026-05-08-academic-certification-frontend-design.md
  - design/ferrary/DISIGN.md
Tasks:
  Task 3.1: Initialize Next.js project (package.json, tailwind.config.ts con Ferrari tokens)
  Task 3.2: Write UI components (Ferrari Button, Card, Input, Badge, Navbar)
  Task 3.3: Write Web3 provider + layout (wagmi config, Anvil chain 31337, ConnectButton)
  Task 3.4: Write landing page (Hero con emblema Ferrari, chiaroscuro)
  Task 3.5: Dashboard/Issuer/Verify/Student pages (role-based routing)
Context:
- Next.js 14 + TypeScript + TailwindCSS + wagmi + viem
- Ferrari: Rosso Corsa #DA291C, Nero #000000, Bianco #FFFFFF
- Chiaroscuro: dark sections alternating with white editorial
- x402 PayButton for payment-gated certificate actions
- MetaMask wallet, Anvil chain 31337
Read each task from Phase 3 plan, dispatch implementer per task,
spec compliance review against both frontend specs → code quality review.
---
Prompt 5 — x402 Payment Protocol
Agente: ETH/x402-P-Review-agent-eth
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-08-x402-payment-integration.md
Spec: design/x402-payment-integration.md
Tasks:
  Task 1: DeployMockUSDC.s.sol (forge script with ERC-20 mock + faucet)
  Task 2: proofOfPayment en AcademicCertification.sol (FeedbackData struct)
  Task 3: x402 Express Middleware (Transfer event log parsing)
  Task 4: x402 Routes (certificate endpoints with payment guard)
  Task 5: x402ClientExecutor (frontend: approve + transfer + proofOfPayment)
  Task 6: PayButton React Component
  Task 7: E2E Integration Test Script
  Task 8: ERC-8004 feedback-template.json Update
Context:
- x402 pay-per-use: 10 USDC issuance, 5 USDC verification
- 3 capas: Solidity (proofOfPayment) → Express (middleware) → React (PayButton)
- USDC mock 6 decimals, faucet for testing
- Anvil localnet, MetaMask signing
Read each task from the plan, dispatch implementer per task,
spec compliance review → code quality review.
---
Prompt 6 — Testing E2E
Agente: ETH/debug
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-08-tfm4-integration-plan.md (Phase 6, lines 1870-2022)
Spec: docs/superpowers/specs/2026-05-07-testing-debug-strategy.md
Task:
  Task 6.1: Write E2E test script (scripts/test-e2e.sh)
Full description:
  Bash script que:
  1. Verifica Anvil corriendo en puerto 8545
  2. forge build + forge test -vvv
  3. Deploy contracts via forge script (PRIVATE_KEY)
  4. Register university as issuer via cast send
  5. Issue certificate via cast send
  6. Verify certificate via cast call
  7. Test x402 payment flow
  8. Check all exit codes and expected outputs
Context:
- cast send/call for on-chain interaction
- Private key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
- Anvil chain 31337, contracts deployed fresh each run
Read the task from Phase 6 plan, dispatch implementer,
spec compliance review → code quality review.
---
Prompt 7 — GitNexus Integration
Agente: ETH/GitNexus-agent
Use subagent-driven-development to execute this plan.
Plan: docs/superpowers/plans/2026-05-07-gitnexus-integration.md
Spec: docs/superpowers/specs/2026-05-07-gitnexus-integration.md
Tasks (11 total):
  Task 1: Configure opencode.json (gitnexus + academic-certification MCP servers)
  Task 2: scripts/gitnexus-start.sh (tmux, puertos 4747 backend, 5173 frontend)
  Task 3: scripts/gitnexus-stop.sh
  Task 4: scripts/gitnexus-status.sh
  Task 5: Make scripts executable + verify
  Task 6: Update AGENTS.md (pre-commit, process-query, audit, freshness)
  Task 7: npx gitnexus analyze --force (indexar proyecto)
  Task 8: Verify execution flow queries (issue, x402, verify)
  Task 9: Verify impact analysis (issueCertificate, x402Middleware)
  Task 10: Verify gitnexus_detect_changes
  Task 11: Final Integration Checklist
Context:
- GitNexus en ~/tools/gitnexus (backend 4747, frontend 5173)
- npx -y gitnexus@latest mcp para MCP server
- Node 22+ via nvm
- Tools: gitnexus_query, gitnexus_context, gitnexus_impact, gitnexus_rename, etc.
Read each task from the plan, dispatch implementer per task,
spec compliance review → code quality review.
---
Estado final de los 7 agentes
#	Agente
1	ETH/MCP-agent
2	ETH/anvil-mcp-agent
3	ETH/back-agent-dapp
4	ETH/frot-agent-dapp
5	ETH/x402-P-Review-agent-eth
6	ETH/debug
7	ETH/GitNexus-agent
Orden de ejecución recomendado: 1 → 2 → 3 → 5 → 4 → 6 (Session 7 independiente, en cualquier momento).