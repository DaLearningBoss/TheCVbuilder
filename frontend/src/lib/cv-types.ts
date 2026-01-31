// ---------- CV Content Types ----------

export interface PersonalDetails {
  full_name?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  website?: string;
}

export interface SummaryContent {
  text?: string;
}

export interface ExperienceEntry {
  id: string;
  company?: string;
  title?: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  bullets?: string[];
}

export interface EducationEntry {
  id: string;
  institution?: string;
  degree?: string;
  field?: string;
  start_date?: string;
  end_date?: string;
  bullets?: string[];
}

export interface SkillsContent {
  items?: string[];
}

export interface CertificationEntry {
  id: string;
  name?: string;
  issuer?: string;
  date?: string;
  url?: string;
}

export interface ProjectEntry {
  id: string;
  name?: string;
  url?: string;
  description?: string;
  bullets?: string[];
}

export interface CVContent {
  personal_details?: PersonalDetails;
  summary?: SummaryContent;
  experience?: ExperienceEntry[];
  education?: EducationEntry[];
  skills?: SkillsContent;
  certifications?: CertificationEntry[];
  projects?: ProjectEntry[];
}

// ---------- Section Keys ----------

export const CV_SECTIONS = [
  "personal_details",
  "summary",
  "experience",
  "education",
  "skills",
  "certifications",
  "projects",
] as const;

export type SectionKey = (typeof CV_SECTIONS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  personal_details: "Personal Details",
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  certifications: "Certifications",
  projects: "Projects",
};

// ---------- Section Metadata ----------

export interface SectionMeta {
  hidden?: boolean;
  customLabel?: string;
}

export type SectionMetaMap = Partial<Record<SectionKey, SectionMeta>>;

export const DEFAULT_SECTION_META: SectionMetaMap = {};

export function getSectionLabel(key: SectionKey, meta?: SectionMetaMap): string {
  return meta?.[key]?.customLabel || SECTION_LABELS[key];
}
