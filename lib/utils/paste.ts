import {clipboard as electronClipboard} from 'electron';

import plist from 'plist';

// TODO: Electron's typings now declare an async, web-style clipboard API. The darwin/win32
// branches below still use the legacy synchronous format API, which this shim only types.
// Linux never reaches them. Not verified on macOS/Windows.
const clipboard = electronClipboard as unknown as {
  has(format: string): boolean;
  read(format: string): string;
};

const getPath = (platform: string) => {
  switch (platform) {
    case 'darwin': {
      if (clipboard.has('NSFilenamesPboardType')) {
        // Parse plist file containing the path list of copied files
        const list = plist.parse(clipboard.read('NSFilenamesPboardType')) as plist.PlistArray;
        return "'" + list.join("' '") + "'";
      } else {
        return null;
      }
    }
    case 'win32': {
      const filepath = clipboard.read('FileNameW');
      return filepath.replace(new RegExp(String.fromCharCode(0), 'g'), '');
    }
    // Linux already pastes full path
    default:
      return null;
  }
};

export default function processClipboard() {
  return getPath(process.platform);
}
