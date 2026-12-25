const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('satoriBridge', {
  isElectron: true,
  getSystemInfo: () => ipcRenderer.invoke('satori:system-info'),
  scanMacFonts: () => ipcRenderer.invoke('satori:scan-mac-fonts'),
  toggleMacActivation: (payload) => ipcRenderer.invoke('satori:toggle-mac-activation', payload),
  pickFolder: () => ipcRenderer.invoke('satori:pick-folder'),
  pickFontFiles: () => ipcRenderer.invoke('satori:pick-font-files'),
  downloadFreeFamily: (payload) => ipcRenderer.invoke('satori:download-free-family', payload),
  getBridgeStatus: () => ipcRenderer.invoke('satori:bridge-status'),
  onCaptureReceived: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('satori:capture-received', handler);
    return () => ipcRenderer.removeListener('satori:capture-received', handler);
  },
});
