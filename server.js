const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname);
const port = Number(process.env.PORT) || 3000;
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(payload));
}

function normalizePlate(value) {
  const compact = String(value || "").toUpperCase().replace(/[\s.-]/g, "");
  const currentFormat = compact.match(/^([A-Z]{2})(\d{3})([A-Z]{2})$/);
  if (currentFormat) return `${currentFormat[1]}-${currentFormat[2]}-${currentFormat[3]}`;
  const oldFormat = compact.match(/^(\d{1,4})([A-Z]{1,3})(\d{2}|2A|2B|97[1-6])$/);
  if (oldFormat) return `${oldFormat[1]} ${oldFormat[2]} ${oldFormat[3]}`;
  return "";
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 2048) {
      const error = new Error("La requête est trop volumineuse.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Requête JSON invalide.");
    error.statusCode = 400;
    throw error;
  }
}

async function handleVehicleLookup(request, response) {
  if (request.method === "GET" && request.url === "/api/vehicle-lookup/status") {
    sendJson(response, 200, { configured: Boolean(process.env.APIPLAQUE_TOKEN) });
    return;
  }

  if (request.method !== "POST" || request.url !== "/api/vehicle-lookup") {
    sendJson(response, 405, { error: "Méthode non autorisée." });
    return;
  }

  let plate;
  try {
    const body = await readJsonBody(request);
    plate = normalizePlate(body.plate);
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }

  if (!plate) {
    sendJson(response, 400, { error: "Format d’immatriculation française invalide." });
    return;
  }
  if (!process.env.APIPLAQUE_TOKEN) {
    sendJson(response, 503, { error: "API non configurée. Saisissez les informations depuis la carte grise ou configurez APIPLAQUE_TOKEN." });
    return;
  }

  const apiUrl = new URL("https://api.apiplaqueimmatriculation.com/plaque");
  apiUrl.searchParams.set("immatriculation", plate);
  apiUrl.searchParams.set("pays", "FR");
  apiUrl.searchParams.set("token", process.env.APIPLAQUE_TOKEN);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
    if (!upstream.ok) {
      const status = upstream.status === 429 || upstream.status === 402 ? 402 : 502;
      const message = status === 402
        ? "Le quota gratuit de l’API est peut-être épuisé. Aucun abonnement payant n’est activé par l’application."
        : "Le fournisseur de données véhicule a refusé la recherche. Vérifiez la clé API et réessayez.";
      sendJson(response, status, { error: message });
      return;
    }

    const payload = await upstream.json();
    const data = payload?.data;
    if (!data || data.erreur || !data.marque) {
      sendJson(response, 404, { error: "Aucune fiche véhicule trouvée pour cette immatriculation." });
      return;
    }

    const firstRegistration = String(data.date1erCir_fr || "");
    const year = Number(String(data.date1erCir_us || "").match(/^(\d{4})/)?.[1]
      || firstRegistration.match(/(\d{4})$/)?.[1]) || null;
    sendJson(response, 200, {
      vehicle: {
        make: String(data.marque || ""),
        model: String(data.modele || ""),
        version: String(data.version || ""),
        year,
        firstRegistration,
        fuel: String(data.energieNGC || ""),
        fiscalPower: String(data.puisFisc || ""),
        bodyType: String(data.carrosserieCG || "")
      }
    });
  } catch (error) {
    const timedOut = error.name === "AbortError";
    console.error("La recherche du véhicule auprès du fournisseur a échoué.", error.name);
    sendJson(response, timedOut ? 504 : 502, {
      error: timedOut ? "Le fournisseur met trop de temps à répondre. Réessayez." : "Impossible de joindre le fournisseur de données véhicule."
    });
  } finally {
    clearTimeout(timeout);
  }
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) {
    handleVehicleLookup(request, response);
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Méthode non autorisée");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (error) {
    response.writeHead(400);
    response.end("URL invalide");
    return;
  }

  const requestedFile = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
  const relativeFile = path.relative(root, requestedFile);
  if (relativeFile.startsWith("..") || path.isAbsolute(relativeFile)) {
    response.writeHead(403);
    response.end("Accès interdit");
    return;
  }

  fs.stat(requestedFile, (statError, stats) => {
    if (statError || !stats.isFile()) {
      if (statError && statError.code !== "ENOENT" && statError.code !== "ENOTDIR") {
        console.error("Erreur lors de la lecture d’un fichier statique :", statError);
        response.writeHead(500);
        response.end("Erreur serveur");
        return;
      }
      response.writeHead(404);
      response.end("Fichier introuvable");
      return;
    }

    fs.readFile(requestedFile, (readError, contents) => {
      if (readError) {
        console.error("Erreur lors de la lecture d’un fichier statique :", readError);
        response.writeHead(500);
        response.end("Erreur serveur");
        return;
      }
      response.writeHead(200, {
        "Content-Type": contentTypes[path.extname(requestedFile).toLowerCase()] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff"
      });
      response.end(request.method === "HEAD" ? undefined : contents);
    });
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`ZR auto export est disponible sur http://localhost:${port}`);
});
