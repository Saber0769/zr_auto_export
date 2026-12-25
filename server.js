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

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Méthode non autorisée");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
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
