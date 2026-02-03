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
  subscription_tier: string;
  subscription_status: string;
  tier_valid_until: string | null;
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

// ---------- FormData API client (file uploads) ----------

export async function apiFormData<T>(
  endpoint: string,
  formData: FormData
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers: Record<string, string> = {};
  // Do NOT set Content-Type — let the browser set multipart boundary automatically

  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail ?? `${response.status} ${response.statusText}`;
    throw new Error(detail);
  }

  return response.json();
}

// ---------- AI Interfaces ----------

export interface BulletSuggestion {
  text: string;
  rationale: string;
}

export interface ImproveBulletResponse {
  suggestions: BulletSuggestion[];
}

export interface KeywordMatch {
  keyword: string;
  found_in: string[];
}

export interface KeywordSuggestion {
  keyword: string;
  importance: string;
  suggestion: string;
}

export interface AnalyzeJDResponse {
  matched_keywords: KeywordMatch[];
  missing_keywords: KeywordSuggestion[];
  overall_match_score: number;
  summary: string;
}

export interface GapFramingSuggestion {
  framing_type: string;
  title: string;
  description: string;
  rationale: string;
}

export interface SuggestGapFramingResponse {
  suggestions: GapFramingSuggestion[];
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

export async function analyzeJobDescription(
  jobDescription: string,
  cvContent: Record<string, unknown>,
  targetRole?: string | null
): Promise<AnalyzeJDResponse> {
  return apiClient<AnalyzeJDResponse>("/ai/analyze-jd", {
    method: "POST",
    body: JSON.stringify({
      job_description: jobDescription,
      cv_content: cvContent,
      target_role: targetRole ?? null,
    }),
  });
}

export async function suggestGapFraming(
  gapStart: string,
  gapEnd: string,
  gapMonths: number,
  roleBefore?: string | null,
  roleAfter?: string | null,
  cvContext?: Record<string, unknown>
): Promise<SuggestGapFramingResponse> {
  return apiClient<SuggestGapFramingResponse>("/ai/suggest-gap-framing", {
    method: "POST",
    body: JSON.stringify({
      gap_start: gapStart,
      gap_end: gapEnd,
      gap_months: gapMonths,
      role_before: roleBefore ?? null,
      role_after: roleAfter ?? null,
      cv_context: cvContext ?? {},
    }),
  });
}

// ---------- CV Import ----------

export interface ParseCVResponse {
  parsed_content: Record<string, unknown>;
}

export async function parseCVFromText(
  text: string
): Promise<ParseCVResponse> {
  return apiClient<ParseCVResponse>("/ai/parse-cv/text", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export async function parseCVFromFile(
  file: File
): Promise<ParseCVResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFormData<ParseCVResponse>("/ai/parse-cv/file", formData);
}

// ---------- Stripe Interfaces ----------

export interface CheckoutRequest {
  price_type: "monthly" | "yearly";
  success_url: string;
  cancel_url: string;
}

export interface CheckoutResponse {
  checkout_url: string;
  session_id: string;
}

export interface PortalResponse {
  portal_url: string;
}

// ---------- Stripe API functions ----------

export async function createCheckoutSession(
  priceType: "monthly" | "yearly",
  successUrl: string,
  cancelUrl: string
): Promise<CheckoutResponse> {
  return apiClient<CheckoutResponse>("/stripe/checkout", {
    method: "POST",
    body: JSON.stringify({
      price_type: priceType,
      success_url: successUrl,
      cancel_url: cancelUrl,
    }),
  });
}

export async function createPortalSession(
  returnUrl: string
): Promise<PortalResponse> {
  return apiClient<PortalResponse>("/stripe/portal", {
    method: "POST",
    body: JSON.stringify({ return_url: returnUrl }),
  });
}
