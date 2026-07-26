import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('schoolApp', {
  backupDatabase: () => ipcRenderer.invoke('backup-database'),
});
