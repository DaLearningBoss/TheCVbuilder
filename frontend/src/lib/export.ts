/**
 * Export utility functions for downloading and previewing CVs.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

function parseFilename(
  contentDisposition: string | null,
  fallback: string,
): string {
  if (!contentDisposition) return fallback;
  const match = contentDisposition.match(/filename="?([^";\n]+)"?/);
  return match ? match[1] : fallback;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  // Cleanup
  setTimeout(() => {
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, 100);
}

async function exportRequest(
  endpoint: string,
  options: { pageSize?: string } = {},
): Promise<Response> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ page_size: options.pageSize ?? "letter" }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail ?? `${response.status} ${response.statusText}`;
    throw new Error(detail);
  }

  return response;
}

export interface ExportOptions {
  pageSize?: "letter" | "a4";
}

export async function downloadPDF(
  cvId: string,
  options: ExportOptions = {},
): Promise<void> {
  const response = await exportRequest(
    `/cvs/${cvId}/export/pdf?disposition=attachment`,
    { pageSize: options.pageSize },
  );

  const blob = await response.blob();
  const filename = parseFilename(
    response.headers.get("Content-Disposition"),
    "Resume.pdf",
  );
  triggerDownload(blob, filename);
}

export async function downloadDOCX(
  cvId: string,
  options: ExportOptions = {},
): Promise<void> {
  const response = await exportRequest(`/cvs/${cvId}/export/docx`, {
    pageSize: options.pageSize,
  });

  const blob = await response.blob();
  const filename = parseFilename(
    response.headers.get("Content-Disposition"),
    "Resume.docx",
  );
  triggerDownload(blob, filename);
}

export async function previewPDF(
  cvId: string,
  options: ExportOptions = {},
): Promise<void> {
  const response = await exportRequest(
    `/cvs/${cvId}/export/pdf?disposition=inline`,
    { pageSize: options.pageSize },
  );

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  // Revoke after a delay to allow the browser tab to load
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
