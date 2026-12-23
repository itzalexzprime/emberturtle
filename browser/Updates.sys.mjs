// Looks up the newest release on GitHub, only when the user presses the button.
// It never downloads or starts anything.
const { setTimeout, clearTimeout } = ChromeUtils.importESModule("resource://gre/modules/Timer.sys.mjs");

const TIMEOUT = 15000;
const PAUSE = 5000;
const LATEST = "https://api.github.com/repos/itzalexzprime/emberturtle/releases/latest";

async function newestTag() {
  const response = await fetch(LATEST, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error" });
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status}`);
  }
  return (await response.json()).tag_name;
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
      const latest = /^v?(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(await withTimeout(newestTag()))?.[1];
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
