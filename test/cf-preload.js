const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('__cf', {
  search: (q) => ipcRenderer.invoke('cf-search', q),
  ready: () => ipcRenderer.send('ready'),
});
