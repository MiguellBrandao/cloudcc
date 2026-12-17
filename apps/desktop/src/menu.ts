// The application menu (standard roles, labels in the app's language).
import { app, Menu, shell, type MenuItemConstructorOptions } from 'electron';
import { t } from './i18n';

export interface MenuActions {
  checkUpdates: () => void;
  /** Back to the start screen: this computer or another one. */
  switchConnection: () => void;
  /** The origin the window shows (the local engine or the remote CloudCC). */
  origin: () => string;
}

export function buildMenu(actions: MenuActions) {
  const mac = process.platform === 'darwin';
  const template: MenuItemConstructorOptions[] = [];
  if (mac) {
    template.push({
      label: app.name,
      submenu: [
        { role: 'about', label: t('menu.about') },
        { label: t('menu.checkUpdates'), click: actions.checkUpdates },
        { label: t('menu.switch'), click: actions.switchConnection },
        { type: 'separator' },
        { role: 'services', label: t('menu.services') },
        { type: 'separator' },
        { role: 'hide', label: t('menu.hide') },
        { role: 'hideOthers', label: t('menu.hideOthers') },
        { role: 'unhide', label: t('menu.showAll') },
        { type: 'separator' },
        { role: 'quit', label: t('menu.quit') },
      ],
    });
  }
  template.push(
    {
      label: t('menu.file'),
      submenu: [
        { label: t('menu.openBrowser'), accelerator: 'CmdOrCtrl+Shift+O', click: () => void shell.openExternal(actions.origin()) },
        ...(mac ? [] : ([{ label: t('menu.switch'), click: actions.switchConnection }] as MenuItemConstructorOptions[])),
        { type: 'separator' },
        { role: 'close', label: t('menu.closeWindow') },
        ...(mac ? [] : ([{ type: 'separator' }, { role: 'quit', label: t('menu.quit') }] as MenuItemConstructorOptions[])),
      ],
    },
    {
      label: t('menu.edit'),
      submenu: [
        { role: 'undo', label: t('menu.undo') },
        { role: 'redo', label: t('menu.redo') },
        { type: 'separator' },
        { role: 'cut', label: t('menu.cut') },
        { role: 'copy', label: t('menu.copy') },
        { role: 'paste', label: t('menu.paste') },
        { role: 'selectAll', label: t('menu.selectAll') },
      ],
    },
    {
      label: t('menu.view'),
      submenu: [
        { role: 'reload', label: t('menu.reload') },
        { role: 'forceReload', label: t('menu.forceReload') },
        { role: 'toggleDevTools', label: t('menu.devTools') },
        { type: 'separator' },
        { role: 'resetZoom', label: t('menu.actualSize') },
        { role: 'zoomIn', label: t('menu.zoomIn') },
        { role: 'zoomOut', label: t('menu.zoomOut') },
        { type: 'separator' },
        { role: 'togglefullscreen', label: t('menu.fullScreen') },
      ],
    },
    {
      label: t('menu.window'),
      role: 'window',
      submenu: [
        { role: 'minimize', label: t('menu.minimize') },
        { role: 'zoom', label: t('menu.zoom') },
        ...(mac ? ([{ type: 'separator' }, { role: 'front', label: t('menu.front') }] as MenuItemConstructorOptions[]) : []),
      ],
    },
    {
      label: t('menu.help'),
      role: 'help',
      submenu: [
        { label: t('menu.website'), click: () => void shell.openExternal('https://cloudcc.dev') },
        { label: t('menu.github'), click: () => void shell.openExternal('https://github.com/MiguellBrandao/cloudcc') },
        { label: t('menu.issue'), click: () => void shell.openExternal('https://github.com/MiguellBrandao/cloudcc/issues') },
        ...(mac ? [] : ([{ type: 'separator' }, { label: t('menu.checkUpdates'), click: actions.checkUpdates }, { role: 'about', label: t('menu.about') }] as MenuItemConstructorOptions[])),
      ],
    },
  );
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
