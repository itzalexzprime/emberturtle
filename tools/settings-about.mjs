/* EmberTurtle's "About" page in Settings. rebrand.ps1 adds it to the browser as
   chrome://browser/content/preferences/config/emberturtle.mjs, in place of Firefox's update page. */
import { Preferences } from "chrome://global/content/preferences/Preferences.mjs";
import { SettingGroupManager } from "chrome://browser/content/preferences/config/SettingGroupManager.mjs";

const { Updates } = ChromeUtils.importESModule("resource://emberturtle/Updates.sys.mjs");

const GITHUB = "https://github.com/itzalexzprime/emberturtle";
const HELP = "https://itzalexzprime.github.io/emberturtle/help.html";
const VERSION = Services.prefs.getStringPref("emberturtle.version", "");
const LATEST = `${GITHUB}/releases/latest`;

let answer = "Asks our site for the newest version, only when you press this";
let newer = false;

function describe({ status, latest }) {
  switch (status) {
    case "newer":
      return `EmberTurtle ${latest} is out. Press again to open the download page`;
    case "current":
      return "You have the newest version";
    case "wait":
      return "Just checked. Try again in a few seconds";
    default:
      return "Our site could not be reached. Check your connection and try again";
  }
}

["emberturtleInfo", "emberturtleVersion", "emberturtleNews", "emberturtleLinks", "emberturtleQuestions",
  "emberturtleReport", "emberturtlePrivacy"].forEach(id => Preferences.addSetting({ id }));

Preferences.addSetting({
  id: "emberturtleUpdate",
  setup(emitChange) {
    this.redraw = emitChange;
  },
  getControlConfig: config => ({
    ...config,
    controlAttrs: { ...config.controlAttrs, label: "Check for updates", description: answer },
  }),
  async onUserClick() {
    if (newer) {
      window.browsingContext.topChromeWindow.openTrustedLinkIn(LATEST, "tab");
      return;
    }
    answer = "Checking";
    this.redraw?.();
    const result = await Updates.check(VERSION);
    newer = result.status === "newer";
    answer = describe(result);
    this.redraw?.();
  },
});

const link = (id, label, href) => ({ id, control: "moz-box-link", controlAttrs: { label, href } });

SettingGroupManager.registerGroups({
  emberturtleVersion: {
    items: [
      {
        id: "emberturtleInfo",
        control: "moz-box-group",
        items: [
          {
            id: "emberturtleVersion",
            control: "moz-box-item",
            controlAttrs: { label: `EmberTurtle ${VERSION}`, description: `Built on Firefox ${Services.appinfo.version}` },
          },
          { id: "emberturtleUpdate", control: "moz-box-button" },
          link("emberturtleNews", "What's new", `${GITHUB}/releases`),
        ],
      },
    ],
  },
  emberturtleHelp: {
    items: [
      {
        id: "emberturtleLinks",
        control: "moz-box-group",
        items: [
          link("emberturtleQuestions", "Questions and answers", HELP),
          link("emberturtleReport", "Report a problem or share an idea", `${GITHUB}/issues/new/choose`),
          link("emberturtlePrivacy", "What EmberTurtle connects to", `${GITHUB}/blob/main/docs/PRIVACY.md`),
        ],
      },
    ],
  },
});
