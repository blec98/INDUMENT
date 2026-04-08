const http = require("node:http");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const DATA_FILE = path.join(DATA_DIR, "solicitudes.json");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp"
};

function cleanRut(value = "") {
  return value.replace(/[.\-\s]/g, "").toUpperCase();
}

function formatRut(value = "") {
  const cleaned = cleanRut(value);

  if (cleaned.length < 2) {
    return cleaned;
  }

  const body = cleaned.slice(0, -1);
  const verifier = cleaned.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${formattedBody}-${verifier}`;
}

function validateRut(value = "") {
  const cleaned = cleanRut(value);

  if (!/^\d{7,8}[0-9K]$/.test(cleaned)) {
    return false;
  }

  const body = cleaned.slice(0, -1);
  const verifier = cleaned.slice(-1);
  let sum = 0;
  let multiplier = 2;

  for (let index = body.length - 1; index >= 0; index -= 1) {
    sum += Number(body[index]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const expectedVerifier =
    remainder === 11 ? "0" : remainder === 10 ? "K" : String(remainder);

  return verifier === expectedVerifier;
}

function cleanPhoneDigits(value = "") {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("569") && digits.length >= 11) {
    return digits.slice(3, 11);
  }

  if (digits.startsWith("9") && digits.length === 9) {
    return digits.slice(1);
  }

  return digits.slice(0, 8);
}

function formatPhone(value = "") {
  const digits = cleanPhoneDigits(value);

  if (!digits) {
    return "";
  }

  return `+56 9 ${digits.slice(0, 4)} ${digits.slice(4, 8)}`.trim();
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(payload));
}

function normalizeRequestPath(urlPath = "/") {
  const decodedPath = decodeURIComponent(urlPath.split("?")[0]);
  const requested = decodedPath === "/" ? "/index.html" : decodedPath;
  const normalized = path
    .normalize(path.join(ROOT_DIR, requested))
    .replace(/[\\/]+$/, "");

  if (!normalized.startsWith(ROOT_DIR)) {
    return null;
  }

  return normalized;
}

async function ensureDataFile() {
  await fsp.mkdir(DATA_DIR, { recursive: true });

  if (!fs.existsSync(DATA_FILE)) {
    await fsp.writeFile(DATA_FILE, "[]\n", "utf8");
  }
}

async function serveStaticFile(filePath, response) {
  try {
    const fileStats = await fsp.stat(filePath);

    if (fileStats.isDirectory()) {
      response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Acceso denegado.");
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[extension] || "application/octet-stream";
    const content = await fsp.readFile(filePath);

    response.writeHead(200, { "Content-Type": mimeType });
    response.end(content);
  } catch (error) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Recurso no encontrado.");
  }
}

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    request.on("data", (chunk) => {
      size += chunk.length;

      if (size > 1_000_000) {
        reject(new Error("La solicitud supera el tamaño permitido."));
        request.destroy();
        return;
      }

      chunks.push(chunk);
    });

    request.on("end", () => {
      try {
        const rawBody = Buffer.concat(chunks).toString("utf8");
        resolve(rawBody ? JSON.parse(rawBody) : {});
      } catch (error) {
        reject(new Error("No fue posible interpretar los datos enviados."));
      }
    });

    request.on("error", reject);
  });
}

function validatePayload(payload) {
  const errors = {};
  const phoneDigits = cleanPhoneDigits(payload.telefono || "");

  if (!validateRut(payload.rut)) {
    errors.rut = "Ingresa un RUT válido.";
  }

  if (!payload.nombreCompleto || payload.nombreCompleto.trim().length < 5) {
    errors.nombreCompleto = "Ingresa el nombre completo del cliente.";
  }

  if (!payload.correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.correo)) {
    errors.correo = "Ingresa un correo electrónico válido.";
  }

  if (payload.telefono && !/^\d{8}$/.test(phoneDigits)) {
    errors.telefono = "Ingresa 8 números después del prefijo +56 9.";
  }

  if (!["particular", "empresa"].includes(payload.tipoCliente)) {
    errors.tipoCliente = "Selecciona quien realiza la solicitud.";
  }

  if (payload.tipoCliente === "empresa") {
    if (!payload.nombreEmpresa || payload.nombreEmpresa.trim().length < 2) {
      errors.nombreEmpresa = "Ingresa el nombre de la empresa.";
    }
  }

  if (!["consulta", "cotizacion"].includes(payload.tipoSolicitud)) {
    errors.tipoSolicitud = "Selecciona si es una consulta o cotización.";
  }

  if (!payload.mensaje || payload.mensaje.trim().length < 15) {
    errors.mensaje = "Escribe un comentario de al menos 15 caracteres.";
  }

  return errors;
}

async function appendSubmission(payload) {
  await ensureDataFile();

  const currentEntries = JSON.parse(await fsp.readFile(DATA_FILE, "utf8"));
  currentEntries.push({
    ...payload,
    rut: formatRut(payload.rut),
    telefono: formatPhone(payload.telefono),
    fechaRegistro: new Date().toISOString()
  });

  await fsp.writeFile(DATA_FILE, `${JSON.stringify(currentEntries, null, 2)}\n`, "utf8");
}

async function handleContactRequest(request, response) {
  try {
    const payload = await readRequestBody(request);
    const errors = validatePayload(payload);

    if (Object.keys(errors).length > 0) {
      sendJson(response, 400, {
        ok: false,
        message: "Debes corregir los campos indicados.",
        errors
      });
      return;
    }

    await appendSubmission({
      rut: payload.rut,
      nombreCompleto: payload.nombreCompleto.trim(),
      correo: payload.correo.trim(),
      telefono: cleanPhoneDigits((payload.telefono || "").trim()),
      tipoCliente: payload.tipoCliente,
      nombreEmpresa: (payload.nombreEmpresa || "").trim(),
      tipoSolicitud: payload.tipoSolicitud,
      recibirNotificaciones: Boolean(payload.recibirNotificaciones),
      mensaje: payload.mensaje.trim()
    });

    sendJson(response, 200, {
      ok: true,
      message: "Solicitud enviada correctamente. INDUMENT responderá a la brevedad."
    });
  } catch (error) {
    sendJson(response, 500, {
      ok: false,
      message: error.message || "Ocurrió un error al procesar la solicitud."
    });
  }
}

const server = http.createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/api/health") {
    sendJson(response, 200, { ok: true, status: "ready" });
    return;
  }

  if (request.method === "POST" && request.url === "/api/contacto") {
    await handleContactRequest(request, response);
    return;
  }

  if (request.method !== "GET") {
    response.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Método no permitido.");
    return;
  }

  const requestedFile = normalizeRequestPath(request.url);

  if (!requestedFile) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Ruta inválida.");
    return;
  }

  await serveStaticFile(requestedFile, response);
});

ensureDataFile()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`INDUMENT disponible en http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("No fue posible iniciar el servidor:", error);
    process.exitCode = 1;
  });
