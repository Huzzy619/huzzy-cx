"use client";

import { formatDateTime } from "@/lib/format";
import { AlertCircle, BookOpen, CheckCircle2, Loader2, Plug } from "lucide-react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { ActionDialog } from "@/components/action-dialog";
import { ListShell, StatusBadge } from "@/components/console/list-shell";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, tenantApi, tenantPage } from "@/lib/api";
import {
  previewOpenApiSpec,
  type OpenApiOperation,
} from "@/lib/openapi-preview";

type IntegrationsTab = "sources" | "connect" | "knowledge";

const DOCUMENT_POLL_MS = 4000;

const TAB_VALUES: IntegrationsTab[] = ["sources", "connect", "knowledge"];

function parseTab(value: string | null): IntegrationsTab {
  return TAB_VALUES.includes(value as IntegrationsTab)
    ? (value as IntegrationsTab)
    : "sources";
}

type IntegrationSource = {
  id: string;
  name: string;
  source_type: string;
  status: string;
  auth_type: string;
  base_url: string;
  mcp_server_url: string;
  last_error_class: string;
};

type IntegrationTool = {
  id: string;
  name: string;
  description: string;
  action_tier: string;
  hra_code?: string;
  status: string;
  requires_idv: boolean;
  speech_hint: string;
  proposed_by: string;
  http_method: string;
  http_path: string;
  mcp_tool_name: string;
};

type KnowledgeStatus = {
  configured: boolean;
  collection: string;
  message: string;
};

type KnowledgeSource = {
  id: string;
  name: string;
  description: string;
  status: string;
  last_error_class: string;
  document_count: number;
  indexed_count: number;
};

type KnowledgeDocument = {
  id: string;
  source_id: string;
  title: string;
  status: string;
  chunk_count: number;
  last_error_class: string;
  content_hash: string;
  original_filename?: string;
  content_type?: string;
  size_bytes?: number;
  source_url?: string;
  created_at: string;
};

type KnowledgeFormat = {
  key: string;
  label: string;
  extensions: string[];
  mime_types: string[];
  notes: string;
  image: boolean;
};

type AuthType = "none" | "api_key" | "bearer" | "oauth2_client_credentials";

const AUTH_TYPES: { value: AuthType; label: string }[] = [
  { value: "none", label: "None" },
  { value: "api_key", label: "API key" },
  { value: "bearer", label: "Bearer token" },
  { value: "oauth2_client_credentials", label: "OAuth2 client credentials" },
];

function secretPayload(authType: AuthType, fields: Record<string, string>) {
  if (authType === "none") return null;
  if (authType === "api_key") {
    return { header: fields.apiHeader || "X-Api-Key", value: fields.apiValue };
  }
  if (authType === "bearer") return { token: fields.bearerToken };
  return {
    token_url: fields.tokenUrl,
    client_id: fields.clientId,
    client_secret: fields.clientSecret,
  };
}

function authValid(authType: AuthType, fields: Record<string, string>) {
  if (authType === "none") return true;
  if (authType === "api_key") return Boolean(fields.apiValue.trim());
  if (authType === "bearer") return Boolean(fields.bearerToken.trim());
  return Boolean(
    fields.tokenUrl.trim() && fields.clientId.trim() && fields.clientSecret.trim(),
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense>
      <IntegrationsPageInner />
    </Suspense>
  );
}

function IntegrationsPageInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));

  const [sources, setSources] = useState<IntegrationSource[]>([]);
  const [tools, setTools] = useState<IntegrationTool[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState("");
  const [knowledgeStatus, setKnowledgeStatus] = useState<KnowledgeStatus | null>(null);
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [selectedKnowledgeId, setSelectedKnowledgeId] = useState("");
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [knowledgeFormats, setKnowledgeFormats] = useState<KnowledgeFormat[]>([]);
  const [knowledgeAccept, setKnowledgeAccept] = useState(
    ".pdf,.docx,.pptx,.xlsx,.html,.md,.txt,.csv,.epub,.eml,.png,.jpg",
  );
  const [loading, setLoading] = useState(true);
  const [toolsLoading, setToolsLoading] = useState(false);
  const [docsLoading, setDocsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [oaSpecStatus, setOaSpecStatus] = useState<"idle" | "validating" | "valid" | "invalid">(
    "idle",
  );
  const [oaSpecError, setOaSpecError] = useState("");
  const [oaOperations, setOaOperations] = useState<OpenApiOperation[]>([]);
  const [oaParsedSpec, setOaParsedSpec] = useState<Record<string, unknown> | null>(null);
  const [oaSpecMeta, setOaSpecMeta] = useState<{ title: string; version: string } | null>(null);
  const [oaSpecExpanded, setOaSpecExpanded] = useState(true);

  function fail(message: string) {
    toast.error(message);
  }

  function succeed(message: string) {
    toast.success(message);
  }

  function resetOpenApiPreview() {
    setOaSpecStatus("idle");
    setOaSpecError("");
    setOaOperations([]);
    setOaParsedSpec(null);
    setOaSpecMeta(null);
    setOaSpecExpanded(true);
  }

  function setTab(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    const value = parseTab(next);
    if (value === "sources") params.delete("tab");
    else params.set("tab", value);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const [oaName, setOaName] = useState("Core banking");
  const [oaBaseUrl, setOaBaseUrl] = useState("");
  const [oaSpecUrl, setOaSpecUrl] = useState("");
  const [oaSpecJson, setOaSpecJson] = useState("");
  const [oaAuth, setOaAuth] = useState<AuthType>("none");
  const [oaSecret, setOaSecret] = useState<Record<string, string>>({});

  const [mcpName, setMcpName] = useState("MCP tools");
  const [mcpUrl, setMcpUrl] = useState("");
  const [mcpAuth, setMcpAuth] = useState<AuthType>("none");
  const [mcpSecret, setMcpSecret] = useState<Record<string, string>>({});

  const [kbName, setKbName] = useState("");
  const [kbDescription, setKbDescription] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");
  const [docUrl, setDocUrl] = useState("");

  const [confirm, setConfirm] = useState<{
    title: string;
    description: string;
    consequence: string;
    confirmLabel: string;
    destructive?: boolean;
    requiresHra?: boolean;
    hraCode?: string;
    tool?: IntegrationTool;
    onConfirm: () => void;
  } | null>(null);

  const selectedSource = useMemo(
    () => sources.find((row) => row.id === selectedSourceId) || null,
    [sources, selectedSourceId],
  );
  const selectedKnowledge = useMemo(
    () => knowledgeSources.find((row) => row.id === selectedKnowledgeId) || null,
    [knowledgeSources, selectedKnowledgeId],
  );

  const loadSources = useCallback(async () => {
    const rows = await tenantPage<IntegrationSource>("/integrations/sources");
    setSources(rows);
    setSelectedSourceId((current) =>
      current && rows.some((row) => row.id === current) ? current : rows[0]?.id || "",
    );
  }, []);

  const loadKnowledge = useCallback(async () => {
    const [status, rows, formatCatalog] = await Promise.all([
      tenantApi<KnowledgeStatus>("/integrations/knowledge/status"),
      tenantPage<KnowledgeSource>("/integrations/knowledge/sources"),
      tenantApi<{ formats: KnowledgeFormat[]; accept: string }>(
        "/integrations/knowledge/formats",
      ).catch(() => ({ formats: [] as KnowledgeFormat[], accept: "" })),
    ]);
    setKnowledgeStatus(status);
    setKnowledgeSources(rows);
    setKnowledgeFormats(formatCatalog.formats);
    if (formatCatalog.accept) setKnowledgeAccept(formatCatalog.accept);
    setSelectedKnowledgeId((current) =>
      current && rows.some((row) => row.id === current) ? current : rows[0]?.id || "",
    );
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadSources(), loadKnowledge()]);
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not load integrations.");
    } finally {
      setLoading(false);
    }
  }, [loadKnowledge, loadSources]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedSourceId) {
      setTools([]);
      return;
    }
    setToolsLoading(true);
    tenantPage<IntegrationTool>(`/integrations/sources/${selectedSourceId}/tools`)
      .then(setTools)
      .catch(() => setTools([]))
      .finally(() => setToolsLoading(false));
  }, [selectedSourceId]);

  useEffect(() => {
    if (!selectedKnowledgeId) {
      setDocuments([]);
      return;
    }
    setDocsLoading(true);
    tenantPage<KnowledgeDocument>(
      `/integrations/knowledge/sources/${selectedKnowledgeId}/documents`,
    )
      .then(setDocuments)
      .catch(() => setDocuments([]))
      .finally(() => setDocsLoading(false));
  }, [selectedKnowledgeId]);

  // Uploads and URL imports convert in the background: refresh until none is
  // pending.
  const hasPendingDocument = documents.some((row) => row.status === "pending");
  useEffect(() => {
    if (!selectedKnowledgeId || !hasPendingDocument) return;
    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const rows = await tenantPage<KnowledgeDocument>(
          `/integrations/knowledge/sources/${selectedKnowledgeId}/documents`,
        );
        // The selected source may have changed while this request was out.
        if (cancelled) return;
        setDocuments(rows);
        if (!rows.some((row) => row.status === "pending")) await loadKnowledge();
      } catch {
        // Keep the last list; the next tick tries again.
      }
    }, DOCUMENT_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [selectedKnowledgeId, hasPendingDocument, loadKnowledge]);

  async function validateOpenApi() {
    const raw = oaSpecJson.trim() || oaSpecUrl.trim();
    if (!raw) {
      fail("Paste an OpenAPI document or enter a Spec URL first.");
      return;
    }
    setOaSpecStatus("validating");
    setOaSpecError("");
    const result = await previewOpenApiSpec(raw);
    if (!result.ok) {
      setOaSpecStatus("invalid");
      setOaSpecError(result.error);
      setOaOperations([]);
      setOaParsedSpec(null);
      setOaSpecMeta(null);
      setOaSpecExpanded(true);
      fail(result.error);
      return;
    }
    setOaSpecStatus("valid");
    setOaOperations(result.operations);
    setOaParsedSpec(result.document);
    setOaSpecMeta({ title: result.title, version: result.version });
    setOaSpecExpanded(false);
    if (!oaName.trim() || oaName === "Core banking") {
      setOaName(result.title.slice(0, 120));
    }
    succeed(
      `Validated ${result.operations.length} endpoint${result.operations.length === 1 ? "" : "s"} — review them, then connect.`,
    );
  }

  async function connectOpenApi() {
    if (!oaName.trim() || !oaBaseUrl.trim()) {
      fail("Name and base URL are required.");
      return;
    }
    if (!authValid(oaAuth, oaSecret)) {
      fail("Fill in the auth fields for the selected auth type.");
      return;
    }

    let spec: Record<string, unknown> | null = oaParsedSpec;
    const rawPaste = oaSpecJson.trim();
    const usingPaste = Boolean(rawPaste);

    if (usingPaste && oaSpecStatus !== "valid") {
      setBusy(true);
      const result = await previewOpenApiSpec(rawPaste);
      if (!result.ok) {
        setOaSpecStatus("invalid");
        setOaSpecError(result.error);
        setBusy(false);
        fail(result.error);
        return;
      }
      spec = result.document;
      setOaParsedSpec(result.document);
      setOaOperations(result.operations);
      setOaSpecMeta({ title: result.title, version: result.version });
      setOaSpecStatus("valid");
      setOaSpecExpanded(false);
      setBusy(false);
    }

    if (!usingPaste && !oaSpecUrl.trim()) {
      fail("Paste an OpenAPI document or provide a Spec URL.");
      return;
    }

    setBusy(true);
    try {
      const source = await tenantApi<IntegrationSource>("/integrations/sources/openapi", {
        method: "POST",
        body: JSON.stringify({
          name: oaName.trim(),
          base_url: oaBaseUrl.trim(),
          spec_url: usingPaste ? "" : oaSpecUrl.trim(),
          spec,
          auth_type: oaAuth,
          secret: secretPayload(oaAuth, oaSecret),
        }),
      });
      setOaSecret({});
      setOaSpecJson("");
      setOaSpecUrl("");
      resetOpenApiPreview();
      succeed("OpenAPI source connected as draft. Test the connection next.");
      await loadSources();
      setSelectedSourceId(source.id);
      setTab("sources");
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not connect OpenAPI source.");
    } finally {
      setBusy(false);
    }
  }

  async function connectMcp() {
    setBusy(true);
    try {
      const source = await tenantApi<IntegrationSource>("/integrations/sources/mcp", {
        method: "POST",
        body: JSON.stringify({
          name: mcpName.trim(),
          mcp_server_url: mcpUrl.trim(),
          auth_type: mcpAuth,
          secret: secretPayload(mcpAuth, mcpSecret),
        }),
      });
      setMcpSecret({});
      succeed("MCP source connected as draft. Test the connection next.");
      await loadSources();
      setSelectedSourceId(source.id);
      setTab("sources");
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not connect MCP source.");
    } finally {
      setBusy(false);
    }
  }

  async function runSourceAction(
    sourceId: string,
    action: "test" | "propose" | "rediscover",
  ) {
    setBusy(true);
    try {
      if (action === "test") {
        const source = await tenantApi<IntegrationSource>(
          `/integrations/sources/${sourceId}/test`,
          { method: "POST" },
        );
        if (source.status === "connected") succeed("Connection succeeded.");
        else fail(`Connection failed (${source.last_error_class || "error"}).`);
        await loadSources();
      } else {
        const rows = await tenantApi<IntegrationTool[]>(
          `/integrations/sources/${sourceId}/${action}`,
          { method: "POST" },
        );
        setTools(rows);
        succeed(action === "propose" ? "Tools proposed." : "Catalog rediscovered.");
        await loadSources();
      }
      setSelectedSourceId(sourceId);
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Source action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function linkHraCode(tool: IntegrationTool, code: string) {
    if (!selectedSourceId) return;
    return tenantApi<IntegrationTool>(
      `/integrations/sources/${selectedSourceId}/tools/${tool.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ hra_code: code.trim() }),
      },
    );
  }

  async function acceptTool(tool: IntegrationTool, hraCode?: string) {
    if (!selectedSourceId) return;
    setBusy(true);
    try {
      if (tool.action_tier === "high_risk") {
        const code = (hraCode ?? tool.hra_code ?? "").trim();
        if (!code) {
          fail("Link a high-risk action code (e.g. refund) before enabling.");
          return;
        }
        await linkHraCode(tool, code);
      }
      await tenantApi(
        `/integrations/sources/${selectedSourceId}/tools/${tool.id}/accept`,
        { method: "POST" },
      );
      succeed(`Enabled ${tool.name}.`);
      setTools(await tenantPage(`/integrations/sources/${selectedSourceId}/tools`));
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not accept tool.");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  async function disableTool(tool: IntegrationTool) {
    if (!selectedSourceId) return;
    setBusy(true);
    try {
      await tenantApi(
        `/integrations/sources/${selectedSourceId}/tools/${tool.id}/disable`,
        { method: "POST" },
      );
      succeed(`Disabled ${tool.name}.`);
      setTools(await tenantPage(`/integrations/sources/${selectedSourceId}/tools`));
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not disable tool.");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  async function deleteSource(source: IntegrationSource, force: boolean) {
    setBusy(true);
    try {
      await tenantApi(
        `/integrations/sources/${source.id}${force ? "?force=true" : ""}`,
        { method: "DELETE" },
      );
      succeed(`Removed ${source.name}.`);
      await loadSources();
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not delete source.");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  async function createKnowledgeSource() {
    setBusy(true);
    try {
      const source = await tenantApi<KnowledgeSource>("/integrations/knowledge/sources", {
        method: "POST",
        body: JSON.stringify({
          name: kbName.trim(),
          description: kbDescription.trim(),
        }),
      });
      setKbName("");
      setKbDescription("");
      succeed("Knowledge source created.");
      await loadKnowledge();
      setSelectedKnowledgeId(source.id);
      setTab("knowledge");
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not create knowledge source.");
    } finally {
      setBusy(false);
    }
  }

  async function refreshDocuments(sourceId: string) {
    setDocuments(await tenantPage(`/integrations/knowledge/sources/${sourceId}/documents`));
    await loadKnowledge();
  }

  function documentSavedMessage(doc: KnowledgeDocument) {
    if (doc.status === "pending") return "Converting… the status updates automatically.";
    return doc.status === "indexed"
      ? "Document indexed."
      : `Document saved (${doc.last_error_class || doc.status}).`;
  }

  async function addDocument() {
    if (!selectedKnowledgeId) return;
    setBusy(true);
    try {
      const doc = await tenantApi<KnowledgeDocument>(
        `/integrations/knowledge/sources/${selectedKnowledgeId}/documents`,
        {
          method: "POST",
          body: JSON.stringify({ title: docTitle.trim(), content: docContent.trim() }),
        },
      );
      setDocTitle("");
      setDocContent("");
      succeed(documentSavedMessage(doc));
      await refreshDocuments(selectedKnowledgeId);
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not add document.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadDocuments(fileList: FileList | File[] | null) {
    if (!selectedKnowledgeId || !fileList?.length) return;
    setBusy(true);
    try {
      const files = Array.from(fileList);
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        if (docTitle.trim() && files.length === 1) {
          form.append("title", docTitle.trim());
        }
        const doc = await tenantApi<KnowledgeDocument>(
          `/integrations/knowledge/sources/${selectedKnowledgeId}/documents/upload`,
          { method: "POST", body: form },
        );
        succeed(`${file.name}: ${documentSavedMessage(doc)}`);
      }
      setDocTitle("");
      await refreshDocuments(selectedKnowledgeId);
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not upload document.");
    } finally {
      setBusy(false);
    }
  }

  async function addDocumentFromUrl() {
    if (!selectedKnowledgeId || !docUrl.trim()) return;
    setBusy(true);
    try {
      const doc = await tenantApi<KnowledgeDocument>(
        `/integrations/knowledge/sources/${selectedKnowledgeId}/documents/from-url`,
        {
          method: "POST",
          body: JSON.stringify({
            url: docUrl.trim(),
            title: docTitle.trim() || undefined,
          }),
        },
      );
      setDocUrl("");
      setDocTitle("");
      succeed(documentSavedMessage(doc));
      await refreshDocuments(selectedKnowledgeId);
    } catch (caught: unknown) {
      fail(caught instanceof ApiError ? caught.message : "Could not ingest URL.");
    } finally {
      setBusy(false);
    }
  }

  const openApiReady =
    Boolean(oaName.trim() && oaBaseUrl.trim()) &&
    Boolean(oaSpecUrl.trim() || oaSpecJson.trim() || oaParsedSpec) &&
    authValid(oaAuth, oaSecret) &&
    (Boolean(oaSpecUrl.trim()) || oaSpecStatus === "valid");
  const mcpReady =
    Boolean(mcpName.trim() && mcpUrl.trim()) && authValid(mcpAuth, mcpSecret);

  return (
    <main className="space-y-6">
      <PageHeader
        title="Integrations"
        eyebrow="Settings"
        description="Connect OpenAPI or MCP tools, and manage approved knowledge agents may search."
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList variant="line">
          <TabsTrigger value="sources">
            <Plug size={14} />
            Sources & tools
          </TabsTrigger>
          <TabsTrigger value="connect">Connect</TabsTrigger>
          <TabsTrigger value="knowledge">
            <BookOpen size={14} />
            Knowledge
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sources" className="space-y-6 pt-4">
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">API & MCP sources</h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  Test, propose, and manage connected tool sources.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setTab("connect")}>
                Connect source
              </Button>
            </div>
            <ListShell
              rows={sources}
              loading={loading}
              searchPlaceholder="Search sources…"
              emptyTitle="No integration sources yet"
              emptyDescription="Connect an OpenAPI API or MCP server to get started."
              emptyAction={
                <Button size="sm" variant="brand" onClick={() => setTab("connect")}>
                  Connect source
                </Button>
              }
              columns={[
                {
                  key: "name",
                  header: "Name",
                  sticky: true,
                  searchValue: (row) => row.name,
                  cell: (row) => (
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 font-medium hover:underline"
                      onClick={() => setSelectedSourceId(row.id)}
                    >
                      <Plug size={14} className="text-muted-foreground" />
                      {row.name}
                    </button>
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  searchValue: (row) => row.source_type,
                  cell: (row) => <StatusBadge status={row.source_type} />,
                },
                {
                  key: "status",
                  header: "Status",
                  searchValue: (row) => `${row.status} ${row.last_error_class}`,
                  cell: (row) => (
                    <span className="inline-flex flex-col gap-0.5">
                      <StatusBadge status={row.status} />
                      {row.last_error_class ? (
                        <span className="text-muted-foreground text-xs">{row.last_error_class}</span>
                      ) : null}
                    </span>
                  ),
                },
                {
                  key: "endpoint",
                  header: "Endpoint",
                  searchValue: (row) => row.base_url || row.mcp_server_url,
                  cell: (row) => (
                    <code className="block max-w-[240px] truncate text-xs">
                      {row.base_url || row.mcp_server_url || "—"}
                    </code>
                  ),
                },
                {
                  key: "actions",
                  header: "",
                  cell: (row) => (
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void runSourceAction(row.id, "test")}
                      >
                        Test
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || row.status !== "connected"}
                        onClick={() => void runSourceAction(row.id, "propose")}
                      >
                        Propose
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || row.status !== "connected"}
                        onClick={() => void runSourceAction(row.id, "rediscover")}
                      >
                        Rediscover
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          setConfirm({
                            title: `Delete ${row.name}?`,
                            description: "This removes the source and its tools from the allowlist.",
                            consequence: "Enabled tools will stop working for voice agents.",
                            confirmLabel: "Delete source",
                            destructive: true,
                            onConfirm: () => void deleteSource(row, true),
                          })
                        }
                      >
                        Delete
                      </Button>
                    </div>
                  ),
                },
              ]}
            />
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold">
                Tools{selectedSource ? ` · ${selectedSource.name}` : ""}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Accept read and write tools for agents to call. High-risk tools need an action code
                (e.g. refund) and go through supervisor approval — they never call the ledger
                directly.
              </p>
            </div>
            <ListShell
              rows={tools}
              loading={toolsLoading}
              searchPlaceholder="Search tools…"
              emptyTitle={selectedSource ? "No tools yet" : "Select a source"}
              emptyDescription={
                selectedSource
                  ? "Test the connection, then Propose tools from the catalog."
                  : "Choose a source above to review proposed and enabled tools."
              }
              columns={[
                {
                  key: "name",
                  header: "Tool",
                  sticky: true,
                  searchValue: (row) => `${row.name} ${row.description}`,
                  cell: (row) => (
                    <div>
                      <p className="font-medium">{row.name}</p>
                      <p className="text-muted-foreground line-clamp-1 text-xs">
                        {row.description}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "tier",
                  header: "Tier",
                  searchValue: (row) => row.action_tier,
                  cell: (row) => <StatusBadge status={row.action_tier} />,
                },
                {
                  key: "status",
                  header: "Status",
                  searchValue: (row) => row.status,
                  cell: (row) => <StatusBadge status={row.status} />,
                },
                {
                  key: "hra",
                  header: "Action code",
                  searchValue: (row) => row.hra_code || "",
                  cell: (row) =>
                    row.action_tier === "high_risk" ? (
                      <code className="text-xs">{row.hra_code || "—"}</code>
                    ) : (
                      "—"
                    ),
                },
                {
                  key: "idv",
                  header: "ID&V",
                  searchValue: (row) => (row.requires_idv ? "required" : "optional"),
                  cell: (row) => (row.requires_idv ? "Required" : "—"),
                },
                {
                  key: "transport",
                  header: "Transport",
                  searchValue: (row) =>
                    `${row.http_method} ${row.http_path} ${row.mcp_tool_name}`,
                  cell: (row) => (
                    <code className="text-xs">
                      {row.mcp_tool_name ||
                        [row.http_method, row.http_path].filter(Boolean).join(" ") ||
                        "—"}
                    </code>
                  ),
                },
                {
                  key: "actions",
                  header: "",
                  cell: (row) => (
                    <div className="flex justify-end gap-1">
                      {row.status === "proposed" && row.action_tier === "read" ? (
                        <Button
                          size="sm"
                          variant="brand"
                          disabled={busy}
                          onClick={() =>
                            setConfirm({
                              title: `Enable ${row.name}?`,
                              description: "Voice agents will be able to call this read tool.",
                              consequence: "Only accept tools you trust for this workspace.",
                              confirmLabel: "Accept tool",
                              onConfirm: () => void acceptTool(row),
                            })
                          }
                        >
                          Accept
                        </Button>
                      ) : null}
                      {row.status === "proposed" && row.action_tier === "write" ? (
                        <Button
                          size="sm"
                          variant="brand"
                          disabled={busy}
                          onClick={() =>
                            setConfirm({
                              title: `Enable write tool ${row.name}?`,
                              description:
                                "Agents will be able to call this mutating tool after identity checks when required.",
                              consequence:
                                "Writes hit your connected system immediately. There is no four-eyes approval on write-tier tools.",
                              confirmLabel: "Accept write tool",
                              onConfirm: () => void acceptTool(row),
                            })
                          }
                        >
                          Accept write
                        </Button>
                      ) : null}
                      {row.status === "proposed" && row.action_tier === "high_risk" ? (
                        <Button
                          size="sm"
                          variant="brand"
                          disabled={busy}
                          onClick={() =>
                            setConfirm({
                              title: `Enable high-risk tool ${row.name}?`,
                              description:
                                "Link an action code that matches an active high-risk definition (e.g. refund). Calls submit an approval request instead of executing.",
                              consequence:
                                "The ledger only runs after supervisor/finance quorum. The voice call will not wait for approval.",
                              confirmLabel: "Accept high-risk tool",
                              requiresHra: true,
                              hraCode: row.hra_code || "refund",
                              tool: row,
                              onConfirm: () => undefined,
                            })
                          }
                        >
                          Accept high-risk
                        </Button>
                      ) : null}
                      {row.status === "enabled" || row.status === "proposed" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            setConfirm({
                              title: `Disable ${row.name}?`,
                              description: "Agents will no longer be able to call this tool.",
                              consequence: "You can propose or rediscover later to bring it back.",
                              confirmLabel: "Disable",
                              destructive: true,
                              onConfirm: () => void disableTool(row),
                            })
                          }
                        >
                          Disable
                        </Button>
                      ) : null}
                    </div>
                  ),
                },
              ]}
            />
          </section>
        </TabsContent>

        <TabsContent value="connect" className="space-y-6 pt-4">
          <Card className="rounded-xl shadow-sm">
            <CardHeader>
              <CardTitle>Connect OpenAPI</CardTitle>
              <CardDescription>
                Validate the OpenAPI 3 document first to preview endpoints, then connect the
                source.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="oa-name">Name</Label>
                  <Input id="oa-name" value={oaName} onChange={(e) => setOaName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="oa-base">Base URL</Label>
                  <Input
                    id="oa-base"
                    value={oaBaseUrl}
                    onChange={(e) => setOaBaseUrl(e.target.value)}
                    placeholder="https://api.example.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="oa-spec-url">Spec URL</Label>
                  <Input
                    id="oa-spec-url"
                    value={oaSpecUrl}
                    onChange={(e) => {
                      setOaSpecUrl(e.target.value);
                      if (oaSpecStatus !== "idle") resetOpenApiPreview();
                    }}
                    placeholder="https://api.example.com/openapi.json"
                  />
                </div>
                <AuthFields
                  auth={oaAuth}
                  setAuth={setOaAuth}
                  secret={oaSecret}
                  setSecret={setOaSecret}
                />
              </div>

              <div className="space-y-2 rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="oa-spec">OpenAPI document</Label>
                  {oaSpecStatus === "valid" && oaSpecMeta ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setOaSpecExpanded((open) => !open)}
                    >
                      {oaSpecExpanded ? "Hide paste" : "Show paste"}
                    </Button>
                  ) : null}
                </div>
                {oaSpecStatus === "valid" && oaSpecMeta && !oaSpecExpanded ? (
                  <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-verified" />
                      <span className="font-medium">{oaSpecMeta.title}</span>
                      <span className="text-muted-foreground">
                        · v{oaSpecMeta.version} · {oaOperations.length} endpoints
                      </span>
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setOaSpecJson("");
                        resetOpenApiPreview();
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                ) : (
                  <Textarea
                    id="oa-spec"
                    rows={6}
                    value={oaSpecJson}
                    onChange={(e) => {
                      setOaSpecJson(e.target.value);
                      if (oaSpecStatus !== "idle") resetOpenApiPreview();
                    }}
                    placeholder={
                      'Paste OpenAPI 3 JSON/YAML, or a URL to the spec\n\nhttps://api.example.com/openapi.json'
                    }
                    className="max-h-40 min-h-[7.5rem] overflow-y-auto font-mono text-xs"
                  />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={
                      busy ||
                      oaSpecStatus === "validating" ||
                      (!oaSpecJson.trim() && !oaSpecUrl.trim())
                    }
                    onClick={() => void validateOpenApi()}
                  >
                    {oaSpecStatus === "validating" ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Validating…
                      </>
                    ) : (
                      "Validate & preview"
                    )}
                  </Button>
                  {oaSpecStatus === "valid" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-verified">
                      <CheckCircle2 size={14} /> Valid OpenAPI 3 document
                    </span>
                  ) : null}
                  {oaSpecStatus === "invalid" && oaSpecError ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-critical">
                      <AlertCircle size={14} /> {oaSpecError}
                    </span>
                  ) : null}
                </div>
                <p className="text-muted-foreground text-xs">
                  Optional if Spec URL is set. After validation, the paste collapses so Connect stays
                  on screen.
                </p>
              </div>

              {oaOperations.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold">
                      Endpoints ({oaOperations.length})
                    </h3>
                    <p className="text-muted-foreground text-xs">
                      These become proposed tools after you connect and run Propose.
                    </p>
                  </div>
                  <div className="max-h-56 overflow-y-auto rounded-xl border">
                    <ul className="divide-y text-sm">
                      {oaOperations.map((operation) => (
                        <li
                          key={operation.id}
                          className="flex flex-wrap items-start gap-2 px-3 py-2"
                        >
                          <Badge variant="outline" className="font-mono text-2xs">
                            {operation.method}
                          </Badge>
                          <div className="min-w-0 flex-1">
                            <p className="font-mono text-xs">{operation.path}</p>
                            <p className="text-muted-foreground truncate text-xs">
                              {operation.name}
                              {operation.description && operation.description !== operation.name
                                ? ` — ${operation.description}`
                                : ""}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}

              <div className="bg-background sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t pt-3">
                <Button
                  variant="brand"
                  disabled={busy || !openApiReady}
                  onClick={() => void connectOpenApi()}
                >
                  Connect OpenAPI
                </Button>
                {oaSpecJson.trim() && oaSpecStatus !== "valid" ? (
                  <span className="text-muted-foreground text-xs">
                    Validate the pasted document before connecting.
                  </span>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl shadow-sm">
            <CardHeader>
              <CardTitle>Connect MCP</CardTitle>
              <CardDescription>
                Register a remote MCP server. Tools are proposed after a successful connection
                test.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mcp-name">Name</Label>
                <Input
                  id="mcp-name"
                  value={mcpName}
                  onChange={(e) => setMcpName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mcp-url">MCP server URL</Label>
                <Input
                  id="mcp-url"
                  value={mcpUrl}
                  onChange={(e) => setMcpUrl(e.target.value)}
                  placeholder="https://mcp.example.com/sse"
                />
              </div>
              <AuthFields
                auth={mcpAuth}
                setAuth={setMcpAuth}
                secret={mcpSecret}
                setSecret={setMcpSecret}
              />
              <div className="sm:col-span-2">
                <Button
                  variant="brand"
                  disabled={busy || !mcpReady}
                  onClick={() => void connectMcp()}
                >
                  Connect MCP
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="knowledge" className="space-y-6 pt-4">
          <Card className="rounded-xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen size={16} />
                Approved knowledge
              </CardTitle>
              <CardDescription>
                {knowledgeStatus?.message ||
                  "Documents agents may cite via search_approved_knowledge."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={knowledgeStatus?.configured ? "secondary" : "outline"}>
                  {knowledgeStatus?.configured ? "Search configured" : "Search not configured"}
                </Badge>
                {knowledgeStatus?.collection ? (
                  <span className="text-muted-foreground text-xs">
                    Collection · {knowledgeStatus.collection}
                  </span>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="kb-name">Source name</Label>
                  <Input
                    id="kb-name"
                    value={kbName}
                    onChange={(e) => setKbName(e.target.value)}
                    placeholder="Policies"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kb-desc">Description</Label>
                  <Input
                    id="kb-desc"
                    value={kbDescription}
                    onChange={(e) => setKbDescription(e.target.value)}
                    placeholder="Refund and KYC FAQs"
                  />
                </div>
              </div>
              <Button
                variant="brand"
                disabled={busy || !kbName.trim()}
                onClick={() => void createKnowledgeSource()}
              >
                Create knowledge source
              </Button>
            </CardContent>
          </Card>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Knowledge sources</h2>
            <ListShell
              rows={knowledgeSources}
              loading={loading}
              searchPlaceholder="Search knowledge…"
              emptyTitle="No knowledge sources yet"
              emptyDescription="Create a source above, then upload documents or paste markdown."
              columns={[
                {
                  key: "name",
                  header: "Name",
                  sticky: true,
                  searchValue: (row) => `${row.name} ${row.description}`,
                  cell: (row) => (
                    <button
                      type="button"
                      className="text-left font-medium hover:underline"
                      onClick={() => setSelectedKnowledgeId(row.id)}
                    >
                      {row.name}
                    </button>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  searchValue: (row) => row.status,
                  cell: (row) => <StatusBadge status={row.status} />,
                },
                {
                  key: "docs",
                  header: "Documents",
                  searchValue: (row) => String(row.document_count),
                  cell: (row) => `${row.indexed_count}/${row.document_count} indexed`,
                },
                {
                  key: "actions",
                  header: "",
                  cell: (row) => (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        setConfirm({
                          title: `Delete ${row.name}?`,
                          description: "All documents in this source will be removed.",
                          consequence: "Agents scoped to this source will stop retrieving it.",
                          confirmLabel: "Delete source",
                          destructive: true,
                          onConfirm: () => {
                            void (async () => {
                              setBusy(true);
                              try {
                                await tenantApi(`/integrations/knowledge/sources/${row.id}`, {
                                  method: "DELETE",
                                });
                                succeed(`Removed ${row.name}.`);
                                await loadKnowledge();
                              } catch (caught: unknown) {
                                fail(
                                  caught instanceof ApiError
                                    ? caught.message
                                    : "Could not delete knowledge source.",
                                );
                              } finally {
                                setBusy(false);
                                setConfirm(null);
                              }
                            })();
                          },
                        })
                      }
                    >
                      Delete
                    </Button>
                  ),
                },
              ]}
            />
          </section>

          {selectedKnowledge ? (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Add document · {selectedKnowledge.name}</CardTitle>
                <CardDescription>
                  Upload allowlisted formats, add from a URL, or paste markdown notes.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                {knowledgeFormats.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {knowledgeFormats.map((fmt) => (
                      <Badge key={fmt.key} variant="outline" title={fmt.notes || undefined}>
                        {fmt.label}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                <div className="space-y-1.5">
                  <Label htmlFor="doc-title">Title (optional for uploads / URL)</Label>
                  <Input
                    id="doc-title"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Refund policy"
                  />
                </div>
                <div
                  className="border-border/80 bg-muted/20 hover:bg-muted/35 rounded-xl border border-dashed px-4 py-6 text-center transition-colors"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    void uploadDocuments(event.dataTransfer.files);
                  }}
                >
                  <Label htmlFor="doc-upload" className="cursor-pointer space-y-1">
                    <div className="text-sm font-medium">Drop files here or browse</div>
                    <div className="text-muted-foreground text-xs">
                      PDF, Office, HTML, Markdown, EPUB, email, images, and more · 10 MB max
                    </div>
                  </Label>
                  <Input
                    id="doc-upload"
                    type="file"
                    className="mt-3"
                    accept={knowledgeAccept}
                    multiple
                    disabled={busy}
                    onChange={(event) => {
                      void uploadDocuments(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div className="space-y-1.5">
                    <Label htmlFor="doc-url">Add from URL</Label>
                    <Input
                      id="doc-url"
                      value={docUrl}
                      onChange={(e) => setDocUrl(e.target.value)}
                      placeholder="https://help.example.com/policy.pdf"
                    />
                  </div>
                  <Button
                    variant="secondary"
                    disabled={busy || !docUrl.trim()}
                    onClick={() => void addDocumentFromUrl()}
                  >
                    Ingest URL
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-content">Or paste markdown / plain text</Label>
                  <Textarea
                    id="doc-content"
                    rows={5}
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                  />
                </div>
                <Button
                  variant="brand"
                  disabled={busy || !docTitle.trim() || !docContent.trim()}
                  onClick={() => void addDocument()}
                >
                  Add pasted document
                </Button>
              </CardContent>
            </Card>
          ) : null}

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              Documents{selectedKnowledge ? ` · ${selectedKnowledge.name}` : ""}
            </h2>
            <ListShell
              rows={documents}
              loading={docsLoading}
              searchPlaceholder="Search documents…"
              emptyTitle={selectedKnowledge ? "No documents yet" : "Select a knowledge source"}
              emptyDescription="Upload a file, ingest a URL, or paste markdown above."
              columns={[
                {
                  key: "title",
                  header: "Title",
                  sticky: true,
                  searchValue: (row) =>
                    `${row.title} ${row.original_filename || ""} ${row.source_url || ""}`,
                  cell: (row) => (
                    <span className="inline-flex flex-col gap-0.5">
                      <span className="font-medium">{row.title}</span>
                      {row.original_filename || row.source_url ? (
                        <span className="text-muted-foreground text-xs">
                          {row.original_filename || row.source_url}
                        </span>
                      ) : null}
                    </span>
                  ),
                },
                {
                  key: "type",
                  header: "Type",
                  searchValue: (row) => row.content_type || "",
                  cell: (row) => row.content_type || "—",
                },
                {
                  key: "status",
                  header: "Status",
                  searchValue: (row) => `${row.status} ${row.last_error_class}`,
                  cell: (row) => (
                    <span className="inline-flex flex-col gap-0.5">
                      <StatusBadge status={row.status} />
                      {row.last_error_class ? (
                        <span className="text-muted-foreground text-xs">{row.last_error_class}</span>
                      ) : null}
                    </span>
                  ),
                },
                {
                  key: "chunks",
                  header: "Chunks",
                  searchValue: (row) => String(row.chunk_count),
                  cell: (row) => row.chunk_count,
                },
                {
                  key: "when",
                  header: "Added",
                  searchValue: (row) => row.created_at,
                  cell: (row) => formatDateTime(row.created_at),
                },
                {
                  key: "actions",
                  header: "",
                  cell: (row) => (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy || !selectedKnowledgeId}
                      onClick={() =>
                        setConfirm({
                          title: `Delete ${row.title}?`,
                          description: "This removes the document from the knowledge source.",
                          consequence:
                            "Indexed vectors for this document are deleted when search is configured.",
                          confirmLabel: "Delete document",
                          destructive: true,
                          onConfirm: () => {
                            void (async () => {
                              setBusy(true);
                              try {
                                await tenantApi(
                                  `/integrations/knowledge/sources/${selectedKnowledgeId}/documents/${row.id}`,
                                  { method: "DELETE" },
                                );
                                succeed("Document deleted.");
                                await refreshDocuments(selectedKnowledgeId);
                              } catch (caught: unknown) {
                                fail(
                                  caught instanceof ApiError
                                    ? caught.message
                                    : "Could not delete document.",
                                );
                              } finally {
                                setBusy(false);
                                setConfirm(null);
                              }
                            })();
                          },
                        })
                      }
                    >
                      Delete
                    </Button>
                  ),
                },
              ]}
            />
          </section>
        </TabsContent>
      </Tabs>

      <ActionDialog
        open={Boolean(confirm)}
        title={confirm?.title || ""}
        description={confirm?.description || ""}
        consequence={confirm?.consequence || ""}
        confirmLabel={confirm?.confirmLabel || "Confirm"}
        destructive={confirm?.destructive}
        confirmDisabled={Boolean(confirm?.requiresHra && !(confirm.hraCode || "").trim())}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm?.requiresHra && confirm.tool) {
            void acceptTool(confirm.tool, (confirm.hraCode || "").trim());
            return;
          }
          confirm?.onConfirm();
        }}
      >
        {confirm?.requiresHra ? (
          <div className="space-y-1.5">
            <Label htmlFor="hra-code">Action code</Label>
            <Input
              id="hra-code"
              value={confirm.hraCode || ""}
              onChange={(event) =>
                setConfirm((current) =>
                  current ? { ...current, hraCode: event.target.value } : current,
                )
              }
              placeholder="refund"
              autoFocus
            />
            <p className="text-muted-foreground text-xs">
              Must match an active high-risk action definition in this organisation.
            </p>
          </div>
        ) : null}
      </ActionDialog>
    </main>
  );
}

function AuthFields({
  auth,
  setAuth,
  secret,
  setSecret,
}: {
  auth: AuthType;
  setAuth: (value: AuthType) => void;
  secret: Record<string, string>;
  setSecret: (value: Record<string, string>) => void;
}) {
  return (
    <>
      <div className="space-y-1.5">
        <Label>Auth type</Label>
        <Select value={auth} onValueChange={(value) => setAuth(value as AuthType)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AUTH_TYPES.map((row) => (
              <SelectItem key={row.value} value={row.value}>
                {row.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {auth === "api_key" ? (
        <>
          <div className="space-y-1.5">
            <Label>API key header</Label>
            <Input
              value={secret.apiHeader || "X-Api-Key"}
              onChange={(e) => setSecret({ ...secret, apiHeader: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>API key</Label>
            <Input
              type="password"
              value={secret.apiValue || ""}
              onChange={(e) => setSecret({ ...secret, apiValue: e.target.value })}
            />
          </div>
        </>
      ) : null}
      {auth === "bearer" ? (
        <div className="space-y-1.5">
          <Label>Bearer token</Label>
          <Input
            type="password"
            value={secret.bearerToken || ""}
            onChange={(e) => setSecret({ ...secret, bearerToken: e.target.value })}
          />
        </div>
      ) : null}
      {auth === "oauth2_client_credentials" ? (
        <>
          <div className="space-y-1.5">
            <Label>Token URL</Label>
            <Input
              value={secret.tokenUrl || ""}
              onChange={(e) => setSecret({ ...secret, tokenUrl: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Client ID</Label>
            <Input
              value={secret.clientId || ""}
              onChange={(e) => setSecret({ ...secret, clientId: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Client secret</Label>
            <Input
              type="password"
              value={secret.clientSecret || ""}
              onChange={(e) => setSecret({ ...secret, clientSecret: e.target.value })}
            />
          </div>
        </>
      ) : null}
    </>
  );
}
