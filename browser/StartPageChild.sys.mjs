// Runs next to the start page and carries its requests to the browser. It makes no decisions:
// StartPageParent checks where every message comes from and what it asks for.
export class EmberTurtleStartChild extends JSWindowActorChild {
  async handleEvent(event) {
    let request;
    try {
      request = JSON.parse(event.detail);
    } catch {
      return;
    }
    const clicked = this.document.hasValidTransientUserGestureActivation;
    let result = null;
    try {
      result = await this.sendQuery("request", { type: request?.type, value: request?.value, clicked });
    } catch (error) {
      if (!this.contentWindow) {
        return; // the page was closed while the browser was answering
      }
      console.error("EmberTurtle start page request failed", error);
    }
    this.#toPage("EmberTurtle:Reply", { id: request?.id, result });
  }

  receiveMessage({ name, data }) {
    if (name === "changed") {
      this.#toPage("EmberTurtle:Changed", data);
    }
  }

  #toPage(name, detail) {
    const win = this.contentWindow;
    win?.dispatchEvent(new win.CustomEvent(name, { detail: JSON.stringify(detail) }));
  }
}
