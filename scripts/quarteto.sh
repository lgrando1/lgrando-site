#!/usr/bin/env bash
set -euo pipefail

# Garante execução a partir da raiz do repositório
if [[ ! -f "AGENTS.md" ]]; then
  echo "Erro: execute este script a partir da raiz do repositório (onde está o AGENTS.md)."
  exit 1
fi

FEATURE="${1:-traducao-posts}"
OBJETIVO="${2:-Traduzir para US English os posts em PT-BR com date >= 2026-12-24, adicionando suporte a hreflang, alternancia PT/EN com hx-boost e nota de transparencia.}"

# Confira o slug exato com `agy models` (ou deixe vazio "" para usar o padrão do `/model`)
AGY_MODEL="${AGY_MODEL:-gemini-helium}"
AGY_EFFORT="${AGY_EFFORT:-medium}"
AGY_MODE="${AGY_MODE:-accept-edits}"

# Comando base do agente (ex.: AGENT_CMD="ai-jail agy" ou adicione --sandbox)
AGENT_CMD="${AGENT_CMD:-agy --sandbox --dangerously-skip-permissions}"

PLANO="tmp/plano-${FEATURE}.md"
REVISAO="tmp/revisao-critico.md"
RELATORIO="tmp/relatorio-testes.md"

mkdir -p tmp

run_agent() {
  local role="$1"
  local prompt="$2"
  local -a args=(--mode "$AGY_MODE")

  [[ -n "$AGY_MODEL" ]] && args+=(--model "$AGY_MODEL")
  [[ -n "$AGY_EFFORT" ]] && args+=(--effort "$AGY_EFFORT")

  echo ""
  echo "============================================================"
  echo "▶ INICIANDO ETAPA: ${role} (${AGY_MODEL:-padrão} | effort=${AGY_EFFORT:-padrão})"
  echo "============================================================"
  $AGENT_CMD "${args[@]}" -p "$prompt"
}

# 1. IDEADOR (contexto limpo #1)
run_agent "1/4 IDEADOR" "Atue como IDEADOR seguindo AGENTS.md e MEMORY.md. NAO altere arquivos de producao.
Objetivo: ${OBJETIVO}
Inspecione o repositorio e salve o plano tecnico completo em ${PLANO} (rotas, frontmatter, SEO/hreflang, hx-boost, listagens, imagens e pontos para o Critico auditar)."

test -f "$PLANO" || { echo "Erro: ${PLANO} nao foi criado."; exit 1; }

# 2. CRÍTICO (contexto limpo #2)
run_agent "2/4 CRITICO" "Atue como CRITICO seguindo AGENTS.md e MEMORY.md. NAO escreva codigo de producao.
Leia ${PLANO} e audite o repositorio (hx-boost, SEO/hreflang, links internos, filtros de listagem, padrao editorial STE80 + SciWrite e nota de transparencia).
Salve a especificacao final aprovada e o checklist do Programador em ${REVISAO}."

test -f "$REVISAO" || { echo "Erro: ${REVISAO} nao foi criado."; exit 1; }

# PAUSA HUMANA ANTES DE TOCAR NO CÓDIGO
echo ""
echo "============================================================"
echo "⏸ PAUSA HUMANA — Revise ${REVISAO} antes de continuar."
echo "============================================================"
read -r -p "Aprovar especificacao e disparar Programador + Testador? [s/N] " RESP
[[ "${RESP,,}" == "s" ]] || { echo "Execucao interrompida pelo usuario."; exit 0; }

# 3. PROGRAMADOR (contexto limpo #3)
run_agent "3/4 PROGRAMADOR" "Atue como PROGRAMADOR seguindo AGENTS.md, MEMORY.md e ${REVISAO}.
Implemente exatamente o checklist aprovado em ${REVISAO}, aplicando SciWrite (Passes 3, 4 e 5) + STE80 (Modo Humanize) e a nota de transparencia em US English nos posts traduzidos.
NAO execute git commit, git push nem instale dependencias sem aprovacao."

# 4. TESTADOR (contexto limpo #4)
run_agent "4/4 TESTADOR" "Atue como TESTADOR seguindo AGENTS.md e MEMORY.md.
Rode ASTRO_TELEMETRY_DISABLED=1 npm run build, valide rotas PT/EN, hreflang, canonical, sitemap, rss, imagens, links internos, ausencia de marcas de IA e nota de transparencia.
Salve o resultado em ${RELATORIO} e mostre o git status --short. NAO execute git commit nem git push."

echo ""
echo "✅ Quarteto finalizado. Relatorio salvo em ${RELATORIO}."
