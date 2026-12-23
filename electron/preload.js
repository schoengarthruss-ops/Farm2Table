'use strict';
// The only things the game page may ask of the desktop app: how big the window is, change it, and quit.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('farmApp', {
  screen: () => ipcRenderer.invoke('screen'),
  setScreen: mode => ipcRenderer.invoke('set-screen', mode),
  quit: () => ipcRenderer.send('quit')
});
