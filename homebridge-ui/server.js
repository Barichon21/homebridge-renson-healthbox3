"use strict";

const { HomebridgePluginUiServer } = require("@homebridge/plugin-ui-utils");

class HealthboxUiServer extends HomebridgePluginUiServer {
  constructor() {
    super();
    this.onRequest("/discover-rooms", this.discoverRooms.bind(this));
    this.ready();
  }

  async discoverRooms(payload) {
    const { host, healthBoxUri } = payload || {};

    // Build base URL from either field
    let baseUrl = "";
    if (host) {
      const trimmed = host.trim();
      baseUrl = trimmed.startsWith("http") ? trimmed.replace(/\/$/, "") : `http://${trimmed}`;
    } else if (healthBoxUri) {
      baseUrl = healthBoxUri.trim().replace(/\/$/, "");
    }

    if (!baseUrl) {
      throw new Error("Aucune adresse Healthbox fournie (host ou healthBoxUri requis).");
    }

    const url = `${baseUrl}/v2/api/data/current`;

    // Node's built-in fetch (Node ≥18) is available in the Homebridge environment
    let response;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      response = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error(`Timeout : impossible de joindre ${baseUrl} en 8 secondes.`);
      }
      throw new Error(`Erreur réseau : ${err.message}`);
    }

    if (!response.ok) {
      throw new Error(`L'API Healthbox a répondu ${response.status} ${response.statusText}`);
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("La réponse de la Healthbox n'est pas du JSON valide.");
    }

    // Strip emoji from names (same logic as the main plugin)
    const sanitize = (str) =>
      String(str || "")
        .replace(/\p{Extended_Pictographic}/gu, "")
        .replace(/[‍︎️⃣\u{E0000}-\u{E007F}]/gu, "")
        .replace(/\s{2,}/g, " ")
        .trim();

    // The Healthbox returns `room` as an object keyed by room id:
    //   { "room": { "1": { "name": "Salon", "type": "...", ... }, "2": { ... } } }
    // Read it exactly like the plugin does (index.js: Object.entries(baseData.room)),
    // so the ids offered here are the ones the plugin matches roomBoostOverrides
    // against and uses for /v2/api/boost/{id}.
    const roomMap =
      data && typeof data.room === "object" && data.room !== null ? data.room : {};

    const rooms = Object.entries(roomMap).map(([id, r]) => ({
      id,
      name: sanitize(r && r.name) || `Room ${id}`,
      type: r && typeof r.type === "string" ? r.type.trim() : "",
    }));

    if (!rooms.length) {
      throw new Error("Aucune pièce trouvée dans la réponse de la Healthbox.");
    }

    return { rooms };
  }
}

(() => new HealthboxUiServer())();
