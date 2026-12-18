import { app, BrowserWindow, session } from 'electron'
import { join } from 'path'
import { initializeDatabase } from './database'
import { registerAllIpcHandlers } from './ipc/register'

// Referencia global para evitar que a janela seja coletada pelo garbage collector
let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 600,
    title: 'Sistema Academia',
    show: false,
    webPreferences: {
      // Seguranca: preload e a unica ponte entre frontend e backend
      preload: join(__dirname, '../preload/index.js'),

      // Seguranca: isolamento total do renderer
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,

      // Seguranca: desabilitar funcionalidades desnecessarias
      devTools: !app.isPackaged,
      spellcheck: false
    }
  })

  // Mostrar janela quando estiver pronta para evitar flash branco
  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Seguranca: Content Security Policy restritivo
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'"
        ]
      }
    })
  })

  // Seguranca: bloquear navegacao para URLs externas
  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault()
  })

  // Seguranca: bloquear abertura de novas janelas
  mainWindow.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' }
  })

  // Carregar a interface do renderer
  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Inicializar o aplicativo
app.whenReady().then(async () => {
  // Inicializar banco de dados antes de tudo
  await initializeDatabase()

  // Registrar todos os handlers IPC (canais de comunicacao seguros)
  registerAllIpcHandlers()

  // Criar janela principal
  createWindow()

  // macOS: recriar janela quando clicar no icone do dock
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Fechar aplicativo quando todas as janelas forem fechadas (exceto macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
