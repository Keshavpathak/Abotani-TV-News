const {contextBridge,ipcRenderer}=require('electron');

/* Minimal bridge: allowlisted text fetch via the main process only.
   No Node, no filesystem, no arbitrary IPC exposed to the renderer. */
contextBridge.exposeInMainWorld('atv',{
  fetchText:url=>ipcRenderer.invoke('atv:fetch-text',url)
});
