// 데스크톱(exe) 실행기: 게임 폴더를 app:// 주소로 열어 브라우저와 똑같이 돌린다.
const { app, BrowserWindow, protocol, net, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function createWindow() {
  const win = new BrowserWindow({ width: 1600, height: 900, minWidth: 1024, minHeight: 700, backgroundColor: '#0c0a10', title: '황금 곳간', autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true } });
  win.loadURL('app://game/index.html' + (process.env.DG_QUERY || ''));
  // 점검용: DG_SHOT=경로 를 주면 몇 초 뒤 화면을 찍어 저장하고 끝낸다
  if (process.env.DG_SHOT) setTimeout(async () => { const img = await win.webContents.capturePage(); require('node:fs').writeFileSync(process.env.DG_SHOT, img.toPNG()); app.quit(); }, 6000);
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => {
    const u = new URL(req.url); const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
