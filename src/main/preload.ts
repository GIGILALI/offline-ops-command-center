import { contextBridge, ipcRenderer } from "electron";
import { LoadResult } from "../shared/types";

contextBridge.exposeInMainWorld("opsApi", {
  loadKnowledgeBase: (): Promise<LoadResult> => ipcRenderer.invoke("knowledge:load"),
  copyText: (text: string): Promise<boolean> => ipcRenderer.invoke("clipboard:write", text)
});
