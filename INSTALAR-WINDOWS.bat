@echo off
setlocal EnableExtensions
chcp 65001 >nul
title EDUCLY - Instalador Automatico da Extensao

set "REPO_DIR=%~dp0"
if "%REPO_DIR:~-1%"=="\" set "REPO_DIR=%REPO_DIR:~0,-1%"
set "DIST_DIR=%REPO_DIR%\dist"
set "INSTALL_DIR=%LOCALAPPDATA%\EduclyAtendimentoOficial"

set "REBUILD=0"
set "SILENT=0"
for %%A in (%*) do (
  if /I "%%~A"=="--rebuild" set "REBUILD=1"
  if /I "%%~A"=="--silent" set "SILENT=1"
)

echo.
echo ========================================================================
echo   EDUCLY - Atendimento Oficial 5.1.5  ^|  Instalador Automatico (Windows)
echo ========================================================================
echo.

rem 1) Se dist/manifest.json ja existe (vem pronto do GitHub), nao precisa de Node.js.
if "%REBUILD%"=="0" if exist "%DIST_DIR%\manifest.json" (
  echo [1/3] Extensao ja esta compilada e pronta ^(nao precisa instalar Node.js^).
  goto :INSTALL_FILES
)

echo [1/3] Preparando compilacao da extensao...
where node >nul 2>&1
if errorlevel 1 (
  echo       Node.js nao encontrado. Tentando instalar automaticamente via winget...
  where winget >nul 2>&1
  if errorlevel 1 (
    echo.
    echo [ERRO] Nao foi possivel instalar o Node.js automaticamente ^(winget indisponivel^).
    echo        Instale o Node.js LTS em https://nodejs.org e execute este arquivo novamente.
    goto :FAIL
  )
  winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
  where node >nul 2>&1
  if errorlevel 1 (
    echo.
    echo [ERRO] Node.js foi instalado, mas o Windows precisa abrir uma nova janela.
    echo        Feche esta janela e clique duas vezes em INSTALAR-WINDOWS.bat novamente.
    goto :FAIL
  )
)

pushd "%REPO_DIR%"
if not exist "%REPO_DIR%\node_modules" (
  echo       Instalando dependencias ^(npm install^)...
  call npm install
  if errorlevel 1 (
    popd
    echo [ERRO] Falha ao executar npm install.
    goto :FAIL
  )
)

echo       Gerando extensao ^(npm run build^)...
call npm run build
if errorlevel 1 (
  popd
  echo [ERRO] Falha ao executar npm run build.
  goto :FAIL
)
popd

:INSTALL_FILES
if not exist "%DIST_DIR%\manifest.json" (
  echo [ERRO] Arquivo dist\manifest.json nao encontrado.
  goto :FAIL
)

set "IS_UPDATE=0"
if exist "%INSTALL_DIR%\manifest.json" set "IS_UPDATE=1"

if "%IS_UPDATE%"=="1" (
  echo [2/3] Atualizando extensao na pasta permanente:
) else (
  echo [2/3] Instalando extensao em pasta permanente ^(segura mesmo se apagar Downloads^):
)
echo       %INSTALL_DIR%

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
robocopy "%DIST_DIR%" "%INSTALL_DIR%" /MIR /NFL /NDL /NJH /NJS /NC /NS /NP >nul
if errorlevel 8 (
  echo [ERRO] Nao foi possivel copiar os arquivos para %INSTALL_DIR%.
  goto :FAIL
)

if not exist "%INSTALL_DIR%\manifest.json" (
  echo [ERRO] Falha ao confirmar manifest.json em %INSTALL_DIR%.
  goto :FAIL
)

rem 3) Copiar caminho para a area de transferencia
powershell -NoProfile -Command "Set-Clipboard -Value $env:INSTALL_DIR" >nul 2>&1
if errorlevel 1 (
  <nul set /p="%INSTALL_DIR%" | clip >nul 2>&1
)

echo [3/3] Caminho da pasta copiado automaticamente para o Ctrl+V!

if "%SILENT%"=="1" (
  echo [OK] Instalacao silenciosa concluida em: %INSTALL_DIR%
  exit /b 0
)

rem Abrir Google Chrome direto em chrome://extensions (com fallback Edge/Brave)
set "BROWSER_EXE="
set "EXT_URL=chrome://extensions"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if not defined BROWSER_EXE (
  if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    set "BROWSER_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
    set "EXT_URL=edge://extensions"
  ) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    set "BROWSER_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
    set "EXT_URL=edge://extensions"
  ) else if exist "%LocalAppData%\BraveSoftware\Brave-Browser\Application\brave.exe" (
    set "BROWSER_EXE=%LocalAppData%\BraveSoftware\Brave-Browser\Application\brave.exe"
    set "EXT_URL=brave://extensions"
  )
)

if defined BROWSER_EXE (
  start "" "%BROWSER_EXE%" "%EXT_URL%"
) else (
  echo       Abra o Google Chrome manualmente e acesse: chrome://extensions
)

echo.
echo ========================================================================
echo   PRONTO! AGORA SO FALTAM 3 CLIQUES NO CHROME:
echo ========================================================================
echo.
if "%IS_UPDATE%"=="1" (
  echo   COMO VOCE JA TINHA A EXTENSAO INSTALADA:
  echo   1. Na aba chrome://extensions que abriu, ache "EDUCLY - Atendimento Oficial".
  echo   2. Clique no icone de atualizar ^(setinha circular^) no cartao dela.
  echo   Pronto! Suas chaves e configuracoes continuam salvas.
  echo.
  echo   ^(Se ela nao estiver la, siga os 3 passos abaixo para carregar de novo:^)
  echo.
)
echo   1. Ative o botao "Modo do desenvolvedor" ^(canto superior direito^).
echo   2. Clique em "Carregar sem compactacao" ^(canto superior esquerdo^).
echo   3. Na janela que abrir, clique na barra de endereco la em cima,
echo      aperte Ctrl + V, aperte Enter e clique em "Selecionar pasta".
echo.
echo   Pasta pronta ^(ja esta no seu Ctrl+V^):
echo   %INSTALL_DIR%
echo.
echo   DEPOIS DE CARREGAR:
echo   - A tela de Opcoes vai abrir sozinha!
echo   - Cole a chave da OpenRouter ^(sk-or-...^), clique em "Testar conexao" e "Salvar".
echo   - Abra o PVendas ^(sem traducao do Chrome^) e clique em "Ativar" no icone da extensao.
echo.
echo   Dica: Voce ja pode apagar o arquivo ZIP da pasta Downloads se quiser.
echo ========================================================================
echo.
pause
exit /b 0

:FAIL
echo.
if "%SILENT%"=="0" pause
exit /b 1
