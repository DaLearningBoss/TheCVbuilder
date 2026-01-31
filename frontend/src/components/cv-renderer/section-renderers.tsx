import type { CSSProperties, ReactNode } from "react";
import type {
  PersonalDetails,
  SummaryContent,
  ExperienceEntry,
  EducationEntry,
  SkillsContent,
  CertificationEntry,
  ProjectEntry,
} from "@/lib/cv-types";
import type {
  TemplateConfig,
  TemplateCustomization,
  TemplateColors,
  TemplateTypography,
  TemplateSpacing,
  TemplateLayout,
} from "@/lib/templates";

// ---------- Customization Merge ----------

export interface MergedStyles {
  typography: TemplateTypography;
  spacing: TemplateSpacing;
  colors: TemplateColors;
  layout: TemplateLayout;
}

export function mergeCustomization(
  config: TemplateConfig,
  custom?: TemplateCustomization,
): MergedStyles {
  if (!custom) {
    return {
      typography: config.typography,
      spacing: config.spacing,
      colors: config.colors,
      layout: config.layout,
    };
  }

  return {
    typography: {
      ...config.typography,
      ...(custom.fontFamily && { fontFamily: custom.fontFamily }),
      ...(custom.headingFontFamily && {
        headingFontFamily: custom.headingFontFamily,
      }),
      ...(custom.baseFontSize && {
        baseFontSize: custom.baseFontSize,
        bodySize: custom.baseFontSize,
      }),
    },
    spacing: {
      ...config.spacing,
      ...(custom.marginTop && { marginTop: custom.marginTop }),
      ...(custom.marginBottom && { marginBottom: custom.marginBottom }),
      ...(custom.marginLeft && { marginLeft: custom.marginLeft }),
      ...(custom.marginRight && { marginRight: custom.marginRight }),
      ...(custom.sectionGap && { sectionGap: custom.sectionGap }),
    },
    colors: {
      ...config.colors,
      ...(custom.accentColor && {
        primary: custom.accentColor,
        divider: custom.accentColor,
      }),
    },
    layout: config.layout,
  };
}

// ---------- Helpers ----------

function getBulletChar(style: TemplateLayout["bulletStyle"]): string {
  switch (style) {
    case "disc":
      return "\u2022"; // bullet
    case "dash":
      return "\u2013"; // en-dash
    case "square":
      return "\u25AA"; // small black square
    case "none":
      return "";
  }
}

// ---------- Section Divider ----------

export function renderSectionDivider(
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const { colors, layout } = mergeCustomization(config, custom);

  const baseStyle: CSSProperties = {
    width: "100%",
  };

  switch (layout.sectionDivider) {
    case "line":
      return (
        <hr
          style={{
            ...baseStyle,
            border: "none",
            borderTop: `1px solid ${colors.divider}`,
            margin: 0,
          }}
        />
      );
    case "thick-line":
      return (
        <hr
          style={{
            ...baseStyle,
            border: "none",
            borderTop: `2.5px solid ${colors.divider}`,
            margin: 0,
          }}
        />
      );
    case "double-line":
      return (
        <div style={baseStyle}>
          <hr
            style={{
              border: "none",
              borderTop: `1px solid ${colors.divider}`,
              margin: 0,
            }}
          />
          <hr
            style={{
              border: "none",
              borderTop: `1px solid ${colors.divider}`,
              marginTop: "2px",
              marginBottom: 0,
            }}
          />
        </div>
      );
    case "dots":
      return (
        <div
          style={{
            ...baseStyle,
            borderBottom: `2px dotted ${colors.divider}`,
          }}
        />
      );
    case "none":
      return null;
  }
}

// ---------- Section Heading ----------

function renderSectionHeading(
  label: string,
  styles: MergedStyles,
): ReactNode {
  return (
    <h2
      style={{
        fontFamily: styles.typography.headingFontFamily,
        fontSize: styles.typography.headingSize,
        lineHeight: styles.typography.lineHeight,
        color: styles.colors.primary,
        margin: 0,
        padding: 0,
        fontWeight: 700,
        textTransform: "uppercase" as const,
        letterSpacing: "0.5px",
      }}
    >
      {label}
    </h2>
  );
}

// ---------- Header ----------

export function renderHeader(
  personal: PersonalDetails,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  const contactParts: string[] = [];
  if (personal.email) contactParts.push(personal.email);
  if (personal.phone) contactParts.push(personal.phone);
  if (personal.location) contactParts.push(personal.location);
  if (personal.linkedin) contactParts.push(personal.linkedin);
  if (personal.website) contactParts.push(personal.website);

  const alignment = styles.layout.headerAlignment;

  return (
    <header
      style={{
        textAlign: alignment,
        marginBottom: styles.spacing.sectionGap,
      }}
    >
      {personal.full_name && (
        <h1
          style={{
            fontFamily: styles.typography.headingFontFamily,
            fontSize: styles.layout.nameSize,
            lineHeight: "1.2",
            color: styles.colors.text,
            margin: 0,
            padding: 0,
            fontWeight: 700,
          }}
        >
          {personal.full_name}
        </h1>
      )}
      {contactParts.length > 0 && (
        <p
          style={{
            fontFamily: styles.typography.fontFamily,
            fontSize: styles.typography.smallSize,
            lineHeight: styles.typography.lineHeight,
            color: styles.colors.secondary,
            margin: 0,
            marginTop: styles.spacing.lineGap,
            padding: 0,
          }}
        >
          {contactParts.join("  |  ")}
        </p>
      )}
    </header>
  );
}

// ---------- Summary ----------

export function renderSummary(
  summary: SummaryContent,
  label: string,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  if (!summary.text) return null;

  return (
    <section style={{ marginBottom: styles.spacing.sectionGap }}>
      {renderSectionDivider(config, custom)}
      <div style={{ marginTop: styles.spacing.lineGap }}>
        {renderSectionHeading(label, styles)}
      </div>
      <p
        style={{
          fontFamily: styles.typography.fontFamily,
          fontSize: styles.typography.bodySize,
          lineHeight: styles.typography.lineHeight,
          color: styles.colors.text,
          margin: 0,
          marginTop: styles.spacing.lineGap,
          padding: 0,
        }}
      >
        {summary.text}
      </p>
    </section>
  );
}

// ---------- Experience ----------

export function renderExperience(
  entries: ExperienceEntry[],
  label: string,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  if (entries.length === 0) return null;

  const bulletChar = getBulletChar(styles.layout.bulletStyle);

  return (
    <section style={{ marginBottom: styles.spacing.sectionGap }}>
      {renderSectionDivider(config, custom)}
      <div style={{ marginTop: styles.spacing.lineGap }}>
        {renderSectionHeading(label, styles)}
      </div>
      {entries.map((entry) => {
        const dateStr = entry.current
          ? `${entry.start_date ?? ""} - Present`
          : entry.start_date || entry.end_date
            ? `${entry.start_date ?? ""} - ${entry.end_date ?? ""}`
            : "";

        return (
          <div
            key={entry.id}
            style={{
              marginTop: styles.spacing.itemGap,
            }}
          >
            {/* Title line with dates */}
            <div
              style={{
                display:
                  styles.layout.datePosition === "right" ? "flex" : "block",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <div>
                {entry.title && (
                  <span
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.subheadingSize,
                      fontWeight: 700,
                      color: styles.colors.text,
                    }}
                  >
                    {entry.title}
                  </span>
                )}
                {entry.company && (
                  <span
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.subheadingSize,
                      color: styles.colors.text,
                    }}
                  >
                    {entry.title ? "  |  " : ""}
                    {entry.company}
                  </span>
                )}
                {entry.location && (
                  <span
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.smallSize,
                      color: styles.colors.secondary,
                      marginLeft: "8px",
                    }}
                  >
                    {entry.location}
                  </span>
                )}
              </div>
              {styles.layout.datePosition === "right" && dateStr && (
                <span
                  style={{
                    fontFamily: styles.typography.fontFamily,
                    fontSize: styles.typography.smallSize,
                    color: styles.colors.secondary,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    marginLeft: "12px",
                  }}
                >
                  {dateStr}
                </span>
              )}
            </div>
            {/* Date below title */}
            {styles.layout.datePosition === "below" && dateStr && (
              <div
                style={{
                  fontFamily: styles.typography.fontFamily,
                  fontSize: styles.typography.smallSize,
                  color: styles.colors.secondary,
                  marginTop: styles.spacing.lineGap,
                }}
              >
                {dateStr}
              </div>
            )}
            {/* Bullets */}
            {entry.bullets && entry.bullets.length > 0 && (
              <ul
                style={{
                  margin: 0,
                  marginTop: styles.spacing.lineGap,
                  padding: 0,
                  paddingLeft: bulletChar ? "20px" : "0",
                  listStyle: "none",
                }}
              >
                {entry.bullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.bodySize,
                      lineHeight: styles.typography.lineHeight,
                      color: styles.colors.text,
                      marginBottom: styles.spacing.lineGap,
                      textIndent: bulletChar ? "-16px" : "0",
                      paddingLeft: bulletChar ? "16px" : "0",
                    }}
                  >
                    {bulletChar && (
                      <span style={{ marginRight: "6px" }}>{bulletChar}</span>
                    )}
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}

// ---------- Education ----------

export function renderEducation(
  entries: EducationEntry[],
  label: string,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  if (entries.length === 0) return null;

  const bulletChar = getBulletChar(styles.layout.bulletStyle);

  return (
    <section style={{ marginBottom: styles.spacing.sectionGap }}>
      {renderSectionDivider(config, custom)}
      <div style={{ marginTop: styles.spacing.lineGap }}>
        {renderSectionHeading(label, styles)}
      </div>
      {entries.map((entry) => {
        const dateStr =
          entry.start_date || entry.end_date
            ? `${entry.start_date ?? ""} - ${entry.end_date ?? ""}`
            : "";

        const degreeLine = [entry.degree, entry.field]
          .filter(Boolean)
          .join(" in ");

        return (
          <div
            key={entry.id}
            style={{
              marginTop: styles.spacing.itemGap,
            }}
          >
            <div
              style={{
                display:
                  styles.layout.datePosition === "right" ? "flex" : "block",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <div>
                {entry.institution && (
                  <span
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.subheadingSize,
                      fontWeight: 700,
                      color: styles.colors.text,
                    }}
                  >
                    {entry.institution}
                  </span>
                )}
                {degreeLine && (
                  <span
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.bodySize,
                      color: styles.colors.text,
                      display: "block",
                      marginTop: styles.spacing.lineGap,
                    }}
                  >
                    {degreeLine}
                  </span>
                )}
              </div>
              {styles.layout.datePosition === "right" && dateStr && (
                <span
                  style={{
                    fontFamily: styles.typography.fontFamily,
                    fontSize: styles.typography.smallSize,
                    color: styles.colors.secondary,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    marginLeft: "12px",
                  }}
                >
                  {dateStr}
                </span>
              )}
            </div>
            {styles.layout.datePosition === "below" && dateStr && (
              <div
                style={{
                  fontFamily: styles.typography.fontFamily,
                  fontSize: styles.typography.smallSize,
                  color: styles.colors.secondary,
                  marginTop: styles.spacing.lineGap,
                }}
              >
                {dateStr}
              </div>
            )}
            {entry.bullets && entry.bullets.length > 0 && (
              <ul
                style={{
                  margin: 0,
                  marginTop: styles.spacing.lineGap,
                  padding: 0,
                  paddingLeft: bulletChar ? "20px" : "0",
                  listStyle: "none",
                }}
              >
                {entry.bullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    style={{
                      fontFamily: styles.typography.fontFamily,
                      fontSize: styles.typography.bodySize,
                      lineHeight: styles.typography.lineHeight,
                      color: styles.colors.text,
                      marginBottom: styles.spacing.lineGap,
                      textIndent: bulletChar ? "-16px" : "0",
                      paddingLeft: bulletChar ? "16px" : "0",
                    }}
                  >
                    {bulletChar && (
                      <span style={{ marginRight: "6px" }}>{bulletChar}</span>
                    )}
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}

// ---------- Skills ----------

export function renderSkills(
  skills: SkillsContent,
  label: string,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  if (!skills.items || skills.items.length === 0) return null;

  return (
    <section style={{ marginBottom: styles.spacing.sectionGap }}>
      {renderSectionDivider(config, custom)}
      <div style={{ marginTop: styles.spacing.lineGap }}>
        {renderSectionHeading(label, styles)}
      </div>
      <p
        style={{
          fontFamily: styles.typography.fontFamily,
          fontSize: styles.typography.bodySize,
          lineHeight: styles.typography.lineHeight,
          color: styles.colors.text,
          margin: 0,
          marginTop: styles.spacing.lineGap,
          padding: 0,
        }}
      >
        {skills.items.join(", ")}
      </p>
    </section>
  );
}

// ---------- Certifications ----------

export function renderCertifications(
  entries: CertificationEntry[],
  label: string,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  if (entries.length === 0) return null;

  return (
    <section style={{ marginBottom: styles.spacing.sectionGap }}>
      {renderSectionDivider(config, custom)}
      <div style={{ marginTop: styles.spacing.lineGap }}>
        {renderSectionHeading(label, styles)}
      </div>
      {entries.map((entry) => (
        <div
          key={entry.id}
          style={{
            marginTop: styles.spacing.itemGap,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <div>
              {entry.name && (
                <span
                  style={{
                    fontFamily: styles.typography.fontFamily,
                    fontSize: styles.typography.subheadingSize,
                    fontWeight: 700,
                    color: styles.colors.text,
                  }}
                >
                  {entry.name}
                </span>
              )}
              {entry.issuer && (
                <span
                  style={{
                    fontFamily: styles.typography.fontFamily,
                    fontSize: styles.typography.bodySize,
                    color: styles.colors.secondary,
                    marginLeft: "8px",
                  }}
                >
                  {entry.issuer}
                </span>
              )}
            </div>
            {entry.date && (
              <span
                style={{
                  fontFamily: styles.typography.fontFamily,
                  fontSize: styles.typography.smallSize,
                  color: styles.colors.secondary,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  marginLeft: "12px",
                }}
              >
                {entry.date}
              </span>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}

// ---------- Projects ----------

export function renderProjects(
  entries: ProjectEntry[],
  label: string,
  config: TemplateConfig,
  custom?: TemplateCustomization,
): ReactNode {
  const styles = mergeCustomization(config, custom);

  if (entries.length === 0) return null;

  const bulletChar = getBulletChar(styles.layout.bulletStyle);

  return (
    <section style={{ marginBottom: styles.spacing.sectionGap }}>
      {renderSectionDivider(config, custom)}
      <div style={{ marginTop: styles.spacing.lineGap }}>
        {renderSectionHeading(label, styles)}
      </div>
      {entries.map((entry) => (
        <div
          key={entry.id}
          style={{
            marginTop: styles.spacing.itemGap,
          }}
        >
          <div>
            {entry.name && (
              <span
                style={{
                  fontFamily: styles.typography.fontFamily,
                  fontSize: styles.typography.subheadingSize,
                  fontWeight: 700,
                  color: styles.colors.text,
                }}
              >
                {entry.name}
              </span>
            )}
            {entry.url && (
              <span
                style={{
                  fontFamily: styles.typography.fontFamily,
                  fontSize: styles.typography.smallSize,
                  color: styles.colors.secondary,
                  marginLeft: "8px",
                }}
              >
                {entry.url}
              </span>
            )}
          </div>
          {entry.description && (
            <p
              style={{
                fontFamily: styles.typography.fontFamily,
                fontSize: styles.typography.bodySize,
                lineHeight: styles.typography.lineHeight,
                color: styles.colors.text,
                margin: 0,
                marginTop: styles.spacing.lineGap,
                padding: 0,
              }}
            >
              {entry.description}
            </p>
          )}
          {entry.bullets && entry.bullets.length > 0 && (
            <ul
              style={{
                margin: 0,
                marginTop: styles.spacing.lineGap,
                padding: 0,
                paddingLeft: bulletChar ? "20px" : "0",
                listStyle: "none",
              }}
            >
              {entry.bullets.map((bullet, idx) => (
                <li
                  key={idx}
                  style={{
                    fontFamily: styles.typography.fontFamily,
                    fontSize: styles.typography.bodySize,
                    lineHeight: styles.typography.lineHeight,
                    color: styles.colors.text,
                    marginBottom: styles.spacing.lineGap,
                    textIndent: bulletChar ? "-16px" : "0",
                    paddingLeft: bulletChar ? "16px" : "0",
                  }}
                >
                  {bulletChar && (
                    <span style={{ marginRight: "6px" }}>{bulletChar}</span>
                  )}
                  {bullet}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  );
}
