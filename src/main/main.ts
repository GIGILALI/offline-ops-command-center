import { app, BrowserWindow, clipboard, ipcMain } from "electron";
import fs from "node:fs";
import path from "node:path";
import { emptyKnowledgeBase, normalizeKnowledgeBase, validateKnowledgeBase } from "../shared/knowledge";
import { DataError, KnowledgeBase, LoadResult } from "../shared/types";

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL) || !app.isPackaged;

function getDataPath() {
  const portablePath = path.join(process.cwd(), "data");
  if (fs.existsSync(portablePath)) return portablePath;
  if (app.isPackaged) {
    const resourcePath = path.join(process.resourcesPath, "data");
    if (fs.existsSync(resourcePath)) return resourcePath;
  }
  return path.join(app.getAppPath(), "data");
}

function readJsonFile<T>(dataPath: string, fileName: string, fallback: T): { value: T; error?: DataError } {
  const filePath = path.join(dataPath, fileName);
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return { value: JSON.parse(raw) as T };
  } catch (error) {
    return {
      value: fallback,
      error: {
        file: fileName,
        message: error instanceof Error ? error.message : "未知读取错误"
      }
    };
  }
}

function loadKnowledgeBase(): LoadResult {
  const dataPath = getDataPath();
  const errors: DataError[] = [];
  const raw: Partial<KnowledgeBase> = emptyKnowledgeBase();

  const commands = readJsonFile(dataPath, "commands.json", []);
  const scenarios = readJsonFile(dataPath, "scenarios.json", []);
  const vendorMaps = readJsonFile(dataPath, "vendor-map.json", []);
  const templates = readJsonFile(dataPath, "templates.json", []);
  const recommendationRules = readJsonFile(dataPath, "recommendation-rules.json", []);

  raw.commands = commands.value;
  raw.scenarios = scenarios.value;
  raw.vendorMaps = vendorMaps.value;
  raw.templates = templates.value;
  raw.recommendationRules = recommendationRules.value;

  [commands, scenarios, vendorMaps, templates, recommendationRules].forEach((result) => {
    if (result.error) errors.push(result.error);
  });

  const data = normalizeKnowledgeBase(raw);
  errors.push(...validateKnowledgeBase(data));
  return { data, errors, dataPath };
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    title: "离线运维指令库",
    backgroundColor: "#f6f8fb",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    win.loadURL("http://127.0.0.1:5173");
  } else {
    win.loadFile(path.join(__dirname, "../../dist/index.html"));
  }
}

app.whenReady().then(() => {
  ipcMain.handle("knowledge:load", () => loadKnowledgeBase());
  ipcMain.handle("clipboard:write", (_event, text: string) => {
    clipboard.writeText(text);
    return true;
  });
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
