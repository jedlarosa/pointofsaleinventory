import {
  app,
  BrowserWindow,
  Menu,
  nativeTheme,
  protocol,
  shell,
} from "electron";
import fs from "node:fs/promises";
import path from "node:path";

const DEV_URL = process.env.ELECTRON_START_URL;
const OUT_DIR = path.resolve(import.meta.dirname, "..", "out");

// Next.js references assets from the site root (`/_next/...`), which does not
// work over `file://`. Serving `out/` through a custom standard scheme keeps
// those absolute paths and client-side routing intact.
const SCHEME = "app";
const BUNDLE_HOST = "bundle";
const APP_ORIGIN = DEV_URL
  ? new URL(DEV_URL).origin
  : `${SCHEME}://${BUNDLE_HOST}`;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".map": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
    },
  },
]);

function isSafeExternalUrl(rawUrl) {
  try {
    const { protocol: urlProtocol } = new URL(rawUrl);
    return (
      urlProtocol === "https:" ||
      urlProtocol === "http:" ||
      urlProtocol === "mailto:"
    );
  } catch {
    return false;
  }
}

async function resolveStaticFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const normalized = decoded.replace(/^\/+/, "");
  const target = path.resolve(OUT_DIR, normalized);

  // Never serve anything outside of the exported bundle.
  const rel = path.relative(OUT_DIR, target);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    return null;
  }

  const candidates = [target];
  if (!path.extname(target)) {
    candidates.push(path.join(target, "index.html"), `${target}.html`);
  }

  for (const candidate of candidates) {
    const stat = await fs.stat(candidate).catch(() => null);
    if (stat?.isFile()) {
      return candidate;
    }
  }

  return null;
}

async function readNotFoundPage() {
  for (const candidate of ["404.html", path.join("404", "index.html")]) {
    const html = await fs.readFile(path.join(OUT_DIR, candidate)).catch(() => null);
    if (html) {
      return html;
    }
  }
  return Buffer.from("Not found");
}

function registerBundleProtocol() {
  protocol.handle(SCHEME, async (request) => {
    const url = new URL(request.url);
    const filePath =
      url.host === BUNDLE_HOST ? await resolveStaticFile(url.pathname) : null;

    if (!filePath) {
      const notFound = await readNotFoundPage();
      return new Response(request.method === "HEAD" ? null : notFound, {
        status: 404,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "content-length": String(notFound.byteLength),
        },
      });
    }

    const body = await fs.readFile(filePath);
    const contentType =
      MIME_TYPES[path.extname(filePath).toLowerCase()] ??
      "application/octet-stream";

    return new Response(request.method === "HEAD" ? null : body, {
      headers: {
        "content-type": contentType,
        "content-length": String(body.byteLength),
      },
    });
  });
}

function configureApplicationMenu() {
  if (process.platform === "darwin") {
    // Keep standard App/Edit/Window roles on macOS so Cmd+C/V/X/A/Z/Q/W work.
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { role: "appMenu" },
        { role: "editMenu" },
        { role: "windowMenu" },
      ])
    );
  } else {
    // No File/Edit/View/Window menu bar on Windows/Linux app windows.
    Menu.setApplicationMenu(null);
  }
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 400,
    minHeight: 400,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0a0a0a" : "#ffffff",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => win.show());

  // Keep external links in the user's browser instead of spawning windows.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  // Prevent in-window navigation to external origins (e.g. links without target="_blank").
  win.webContents.on("will-navigate", (event, url) => {
    try {
      if (new URL(url).origin === APP_ORIGIN) {
        return;
      }
    } catch {
      // Invalid URL — block navigation below.
    }

    event.preventDefault();
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
  });

  if (DEV_URL) {
    await win.loadURL(DEV_URL);
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    await win.loadURL(`${SCHEME}://${BUNDLE_HOST}/`);
  }

  return win;
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [existingWindow] = BrowserWindow.getAllWindows();
    if (!existingWindow) {
      return;
    }
    if (existingWindow.isMinimized()) {
      existingWindow.restore();
    }
    existingWindow.focus();
  });

  app.whenReady().then(async () => {
    configureApplicationMenu();

    if (!DEV_URL) {
      registerBundleProtocol();
    }

    await createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        void createWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
