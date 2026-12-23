// Looks up the newest version, only when the user presses the button. It reads a small file on EmberTurtle's
// site (GitHub Pages). GitHub's API would refuse people who share an internet address with many others.
// It never downloads or starts anything.
const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");

const TIMEOUT = 15000;
const PAUSE = 5000;
const LATEST = "https://itzalexzprime.github.io/emberturtle/version.json";

async function newestVersion() {
  const response = await fetch(LATEST, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error" });
  if (!response.ok) {
    throw new Error(`the site answered ${response.status}`);
  }
  return (await response.json()).latest;
}

async function withTimeout(promise) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("no answer in time")), TIMEOUT);
  });
  try {
    return await Promise.race([promise, late]);
  } finally {
    clearTimeout(timer);
  }
}

let lastCheck = 0;

export const Updates = {
  async check(current) {
    if (Date.now() - lastCheck < PAUSE) {
      return { status: "wait" };
    }
    lastCheck = Date.now();
    try {
      const latest = /^v?(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(await withTimeout(newestVersion()))?.[1];
      if (!latest) {
        return { status: "failed" };
      }
      return { status: Services.vc.compare(latest, current) > 0 ? "newer" : "current", latest };
    } catch (error) {
      console.error("EmberTurtle: update check failed", error);
      return { status: "failed" };
    }
  },
};
