#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="$REPO_DIR/dist"

if [[ "$(uname -s)" == "Darwin" ]]; then
  INSTALL_DIR="$HOME/Applications/EduclyAtendimentoOficial"
else
  INSTALL_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/educly-atendimento-oficial"
fi

REBUILD=0
SILENT=0
for arg in "$@"; do
  case "$arg" in
    --rebuild) REBUILD=1 ;;
    --silent) SILENT=1 ;;
  esac
done

echo ""
echo "========================================================================"
echo "  EDUCLY - Atendimento Oficial 5.1.5 | Instalador Automatico (Mac/Linux)"
echo "========================================================================"
echo ""

if [[ "$REBUILD" -eq 0 && -f "$DIST_DIR/manifest.json" ]]; then
  echo "[1/3] Extensao ja esta compilada e pronta (nao precisa instalar Node.js)."
else
  echo "[1/3] Preparando compilacao da extensao..."
  if ! command -v node >/dev/null 2>&1; then
    if [[ "$(uname -s)" == "Darwin" ]] && command -v brew >/dev/null 2>&1; then
      echo "      Instalando Node.js automaticamente via Homebrew..."
      brew install node
    else
      echo "[ERRO] Node.js nao encontrado. Instale o Node.js LTS em https://nodejs.org e tente novamente."
      [[ "$SILENT" -eq 0 ]] && read -r -p "Pressione Enter para sair..."
      exit 1
    fi
  fi
  (
    cd "$REPO_DIR"
    if [[ ! -d "$REPO_DIR/node_modules" ]]; then
      echo "      Instalando dependencias (npm install)..."
      npm install
    fi
    echo "      Gerando extensao (npm run build)..."
    npm run build
  )
fi

if [[ ! -f "$DIST_DIR/manifest.json" ]]; then
  echo "[ERRO] Arquivo dist/manifest.json nao encontrado."
  [[ "$SILENT" -eq 0 ]] && read -r -p "Pressione Enter para sair..."
  exit 1
fi

IS_UPDATE=0
[[ -f "$INSTALL_DIR/manifest.json" ]] && IS_UPDATE=1

if [[ "$IS_UPDATE" -eq 1 ]]; then
  echo "[2/3] Atualizando extensao na pasta permanente:"
else
  echo "[2/3] Instalando extensao em pasta permanente:"
fi
echo "      $INSTALL_DIR"

mkdir -p "$INSTALL_DIR"
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete "$DIST_DIR/" "$INSTALL_DIR/"
else
  rm -rf "$INSTALL_DIR"
  mkdir -p "$INSTALL_DIR"
  cp -R "$DIST_DIR/." "$INSTALL_DIR/"
fi

# Copiar caminho para a area de transferencia
COPIED=0
if command -v pbcopy >/dev/null 2>&1; then
  printf "%s" "$INSTALL_DIR" | pbcopy && COPIED=1
elif command -v wl-copy >/dev/null 2>&1; then
  printf "%s" "$INSTALL_DIR" | wl-copy && COPIED=1
elif command -v xclip >/dev/null 2>&1; then
  printf "%s" "$INSTALL_DIR" | xclip -selection clipboard && COPIED=1
elif command -v xsel >/dev/null 2>&1; then
  printf "%s" "$INSTALL_DIR" | xsel --clipboard --input && COPIED=1
fi

if [[ "$COPIED" -eq 1 ]]; then
  echo "[3/3] Caminho da pasta copiado automaticamente para a area de transferencia!"
else
  echo "[3/3] Pasta pronta em: $INSTALL_DIR"
fi

if [[ "$SILENT" -eq 1 ]]; then
  echo "[OK] Instalacao silenciosa concluida em: $INSTALL_DIR"
  exit 0
fi

# Abrir Google Chrome em chrome://extensions
if [[ "$(uname -s)" == "Darwin" ]]; then
  if [[ -d "/Applications/Google Chrome.app" ]]; then
    open -a "Google Chrome" "chrome://extensions" || true
  fi
  open "$INSTALL_DIR" || true
else
  if command -v google-chrome >/dev/null 2>&1; then
    nohup google-chrome "chrome://extensions" >/dev/null 2>&1 &
  elif command -v chromium >/dev/null 2>&1; then
    nohup chromium "chrome://extensions" >/dev/null 2>&1 &
  elif command -v chromium-browser >/dev/null 2>&1; then
    nohup chromium-browser "chrome://extensions" >/dev/null 2>&1 &
  fi
fi

echo ""
echo "========================================================================"
echo "  PRONTO! AGORA SO FALTAM 3 CLIQUES NO CHROME:"
echo "========================================================================"
echo ""
if [[ "$IS_UPDATE" -eq 1 ]]; then
  echo "  COMO VOCE JA TINHA A EXTENSAO INSTALADA:"
  echo "  1. Em chrome://extensions, ache \"EDUCLY - Atendimento Oficial\"."
  echo "  2. Clique no icone de atualizar (setinha circular) no cartao dela."
  echo "  Pronto! Suas chaves e configuracoes continuam salvas."
  echo ""
fi
echo "  1. Abra chrome://extensions e ative \"Modo do desenvolvedor\" (canto superior direito)."
echo "  2. Clique em \"Carregar sem compactacao\" (canto superior esquerdo)."
echo "  3. Selecione a pasta abaixo (ja foi copiada; no Mac use Cmd+Shift+G e Cmd+V):"
echo "     $INSTALL_DIR"
echo ""
echo "  DEPOIS DE CARREGAR:"
echo "  - A tela de Opcoes vai abrir sozinha!"
echo "  - Cole a chave da OpenRouter (sk-or-...), clique em \"Testar conexao\" e \"Salvar\"."
echo "  - Abra o PVendas (sem traducao do Chrome) e clique em \"Ativar\" no icone da extensao."
echo "========================================================================"
echo ""
read -r -p "Pressione Enter para fechar..."
