'use strict';
// The only things the game page may ask of the desktop app: how big the window is, change it, open or copy the
// Discord invite, and quit.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('farmApp', {
  screen: () => ipcRenderer.invoke('screen'),
  setScreen: mode => ipcRenderer.invoke('set-screen', mode),
  discord: copy => ipcRenderer.send('discord', copy === true),
  quit: () => ipcRenderer.send('quit')
});
