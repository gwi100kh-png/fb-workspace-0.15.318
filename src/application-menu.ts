import {app, dialog, Menu} from 'electron';
import {previousReleases} from './release-history';

type Release = {
  version: string;
  releaseDate: string;
  releaseNote: string;
};

type MenuActions = {
  showProfileProtection: boolean;
  changeProtection: () => void;
  newTab: () => void;
  restoreTab: () => void;
  closeTab: () => void;
  nextTab: () => void;
  switchProfile: (index: number) => void;
};

export function installApplicationMenu(release: Release, actions: MenuActions) {
  const {version, releaseDate, releaseNote} = release;
  const changelog = [
    `${version} · ${releaseDate} — ${releaseNote}`,
    ...previousReleases
  ].join('\n');

  app.setAboutPanelOptions({
    applicationName: 'FB Workspace',
    applicationVersion: version,
    version: releaseDate,
    copyright: changelog
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'FB Workspace',
      submenu: [
        {
          label: 'О программе FB Workspace',
          click: () => dialog.showMessageBox({
            type: 'info',
            title: 'О программе',
            message: 'FB Workspace ' + version,
            detail: 'Дата сборки: ' + releaseDate + '\n\n' + changelog
          })
        },
        {
          label: 'Защита данных профилей…',
          visible: actions.showProfileProtection,
          click: actions.changeProtection
        },
        {type: 'separator'},
        {role: 'hide'},
        {role: 'hideOthers'},
        {role: 'unhide'},
        {type: 'separator'},
        {role: 'quit'}
      ]
    },
    {role: 'editMenu'},
    {
      label: 'Вкладки',
      submenu: [
        {label: 'Новая вкладка', accelerator: 'CmdOrCtrl+T', click: actions.newTab},
        {label: 'Вернуть закрытую', accelerator: 'CmdOrCtrl+Shift+T', click: actions.restoreTab},
        {label: 'Закрыть вкладку', accelerator: 'CmdOrCtrl+W', click: actions.closeTab},
        {label: 'Следующая вкладка', accelerator: 'Ctrl+Tab', click: actions.nextTab}
      ]
    },
    {
      label: 'Профили',
      submenu: Array.from({length: 9}, (_, index) => ({
        label: `Профиль ${index + 1}`,
        accelerator: `CmdOrCtrl+${index + 1}`,
        click: () => actions.switchProfile(index)
      }))
    },
    {role: 'windowMenu'}
  ]));
}
