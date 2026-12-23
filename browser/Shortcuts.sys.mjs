// Finds the shortcuts that EmberTurtle's installer (or the user, by pinning) made for this very install,
// so that a chosen browser icon also shows on the desktop, in the Start menu and on the taskbar.
const NAME = "EmberTurtle.lnk";

function candidates() {
  const roaming = Services.dirsvc.get("AppData", Ci.nsIFile).path;
  return [
    PathUtils.join(Services.dirsvc.get("Desk", Ci.nsIFile).path, NAME),
    PathUtils.join(Services.dirsvc.get("Progs", Ci.nsIFile).path, NAME),
    PathUtils.join(roaming, "Microsoft", "Internet Explorer", "Quick Launch", "User Pinned", "TaskBar", NAME),
  ];
}

// A shortcut file stores its working folder as a length followed by UTF-16 text. The installer sets it to
// the install folder. Comparing the length too keeps ...\EmberTurtle and ...\EmberTurtle2 apart.
// Windows ignores upper and lower case in folder names, so this does too.
export function mentionsFolder(bytes, folder) {
  const wanted = folder.toLowerCase();
  const text = new TextDecoder("utf-16le");
  const size = folder.length * 2;
  for (let start = 0; start + 2 + size <= bytes.length; start++) {
    const length = bytes[start] + bytes[start + 1] * 256;
    if (length === folder.length && text.decode(bytes.subarray(start + 2, start + 2 + size)).toLowerCase() === wanted) {
      return true;
    }
  }
  return false;
}

export const Shortcuts = {
  async own(paths = candidates()) {
    const folder = Services.dirsvc.get("GreD", Ci.nsIFile).parent.path;
    const checked = await Promise.all(paths.map(async path => {
      try {
        return (await IOUtils.exists(path)) && mentionsFolder(await IOUtils.read(path), folder);
      } catch (error) {
        console.error("EmberTurtle: shortcut is not readable", path, error);
        return false;
      }
    }));
    return paths.filter((_, i) => checked[i]);
  },
};
