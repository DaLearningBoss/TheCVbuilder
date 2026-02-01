const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

// ---------- Auth token helpers ----------

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

// ---------- Generic API client ----------

export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };

  const token = getAuthToken();
  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail ?? `${response.status} ${response.statusText}`;
    throw new Error(detail);
  }

  // Handle 204 No Content
  if (response.status === 204) return undefined as T;

  return response.json();
}

// ---------- Interfaces ----------

export interface HealthResponse {
  status: string;
  service: string;
  database: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

// ---------- Health ----------

export async function getHealth(): Promise<HealthResponse> {
  return apiClient<HealthResponse>("/health");
}

// ---------- Auth API functions ----------

export async function registerUser(
  email: string,
  password: string,
  full_name?: string
): Promise<TokenResponse> {
  return apiClient<TokenResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, full_name }),
  });
}

export async function loginUser(
  email: string,
  password: string
): Promise<TokenResponse> {
  return apiClient<TokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutUser(): Promise<void> {
  return apiClient<void>("/auth/logout", {
    method: "POST",
  });
}

export async function getMe(): Promise<UserResponse> {
  return apiClient<UserResponse>("/auth/me");
}

// ---------- CV Interfaces ----------

export interface CVResponse {
  id: string;
  user_id: string;
  title: string;
  target_role: string | null;
  template_id: string;
  template_customization: Record<string, unknown>;
  content: Record<string, unknown>;
  section_order: string[];
  section_meta: Record<string, { hidden?: boolean; customLabel?: string }>;
  is_draft: boolean;
  created_at: string;
  updated_at: string;
}

export interface CVUpdatePayload {
  title?: string;
  content?: Record<string, unknown>;
  section_order?: string[];
  section_meta?: Record<string, { hidden?: boolean; customLabel?: string }>;
  target_role?: string;
  template_id?: string;
  template_customization?: Record<string, unknown>;
}

// ---------- CV API functions ----------

export async function createCV(title?: string): Promise<CVResponse> {
  return apiClient<CVResponse>("/cvs", {
    method: "POST",
    body: JSON.stringify({ title: title ?? "Untitled CV" }),
  });
}

export async function getCV(cvId: string): Promise<CVResponse> {
  return apiClient<CVResponse>(`/cvs/${cvId}`);
}

export async function updateCV(
  cvId: string,
  data: CVUpdatePayload
): Promise<CVResponse> {
  return apiClient<CVResponse>(`/cvs/${cvId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function listCVs(): Promise<CVResponse[]> {
  return apiClient<CVResponse[]>("/cvs");
}

export async function deleteCV(cvId: string): Promise<void> {
  return apiClient<void>(`/cvs/${cvId}`, {
    method: "DELETE",
  });
}

export async function duplicateCV(cvId: string): Promise<CVResponse> {
  return apiClient<CVResponse>(`/cvs/${cvId}/duplicate`, {
    method: "POST",
  });
}

// ---------- AI Interfaces ----------

export interface BulletSuggestion {
  text: string;
  rationale: string;
}

export interface ImproveBulletResponse {
  suggestions: BulletSuggestion[];
}

// ---------- AI API functions ----------

export async function improveBullet(
  bullet: string,
  context: Record<string, string>,
  tone: string
): Promise<ImproveBulletResponse> {
  return apiClient<ImproveBulletResponse>("/ai/improve-bullet", {
    method: "POST",
    body: JSON.stringify({ bullet, context, tone }),
  });
}
