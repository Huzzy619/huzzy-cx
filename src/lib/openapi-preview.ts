/** Client-side OpenAPI 3 preview — validate paste and list HTTP operations. */

const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head"] as const;

export type OpenApiOperation = {
  id: string;
  method: string;
  path: string;
  name: string;
  description: string;
};

export type OpenApiPreview =
  | {
      ok: true;
      title: string;
      version: string;
      operations: OpenApiOperation[];
      document: Record<string, unknown>;
    }
  | { ok: false; error: string };

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function looksLikeYaml(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return false;
  return /^(openapi|swagger)\s*:/m.test(trimmed) || /^info\s*:/m.test(trimmed);
}

async function parseYaml(text: string): Promise<unknown> {
  const { parse } = await import("yaml");
  return parse(text);
}

async function loadDocument(raw: string): Promise<Record<string, unknown>> {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Paste an OpenAPI document or a URL first.");

  if (isHttpUrl(trimmed)) {
    let response: Response;
    try {
      response = await fetch(trimmed);
    } catch {
      throw new Error(
        `Could not fetch the spec from that URL. Check the URL and CORS, or paste the document instead.`,
      );
    }
    if (!response.ok) {
      throw new Error(`Failed to fetch OpenAPI spec (${response.status}).`);
    }
    const body = (await response.text()).trim();
    if (!body) throw new Error("Fetched OpenAPI document is empty.");
    if (body.startsWith("{")) {
      try {
        return JSON.parse(body) as Record<string, unknown>;
      } catch {
        throw new Error("Fetched OpenAPI JSON is malformed.");
      }
    }
    const loaded = await parseYaml(body);
    if (!loaded || typeof loaded !== "object" || Array.isArray(loaded)) {
      throw new Error("Fetched OpenAPI document is not an object.");
    }
    return loaded as Record<string, unknown>;
  }

  if (trimmed.startsWith("{")) {
    try {
      return JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      throw new Error("OpenAPI JSON is malformed.");
    }
  }

  if (looksLikeYaml(trimmed)) {
    const loaded = await parseYaml(trimmed);
    if (!loaded || typeof loaded !== "object" || Array.isArray(loaded)) {
      throw new Error("OpenAPI YAML must be a mapping/object.");
    }
    return loaded as Record<string, unknown>;
  }

  throw new Error("Paste OpenAPI 3 JSON/YAML, or a URL to the spec.");
}

function listOperations(document: Record<string, unknown>): OpenApiOperation[] {
  const paths = document.paths;
  if (!paths || typeof paths !== "object" || Array.isArray(paths)) return [];

  const operations: OpenApiOperation[] = [];
  for (const [path, pathItem] of Object.entries(paths as Record<string, unknown>)) {
    if (!pathItem || typeof pathItem !== "object" || Array.isArray(pathItem)) continue;
    for (const method of HTTP_METHODS) {
      const operation = (pathItem as Record<string, unknown>)[method];
      if (!operation || typeof operation !== "object" || Array.isArray(operation)) continue;
      const op = operation as Record<string, unknown>;
      const name = String(op.operationId || `${method}_${path}`).slice(0, 128);
      const description = String(op.summary || op.description || name);
      operations.push({
        id: `${method.toUpperCase()} ${path}`,
        method: method.toUpperCase(),
        path,
        name,
        description,
      });
    }
  }
  return operations;
}

export async function previewOpenApiSpec(raw: string): Promise<OpenApiPreview> {
  try {
    const document = await loadDocument(raw);
    const openapi = String(document.openapi || "");
    if (!openapi.startsWith("3.")) {
      return {
        ok: false,
        error: "Only OpenAPI 3.x documents are supported (openapi: 3.x).",
      };
    }
    const info =
      document.info && typeof document.info === "object" && !Array.isArray(document.info)
        ? (document.info as Record<string, unknown>)
        : {};
    const operations = listOperations(document);
    if (operations.length === 0) {
      return { ok: false, error: "OpenAPI document is valid but has no HTTP operations." };
    }
    return {
      ok: true,
      title: String(info.title || "OpenAPI"),
      version: String(info.version || openapi),
      operations,
      document,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid OpenAPI specification.",
    };
  }
}
