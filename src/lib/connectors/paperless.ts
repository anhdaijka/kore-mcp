import type { SatelliteAdapter } from "./types";

export interface PaperlessDocument {
  id: string;
  title: string;
  correspondent: string;
  docType: "Identity" | "Insurance" | "Tax" | "Warranty" | "Lease";
  tags: string[];
  ocrExcerpt: string;
  addedAt: string;
  expiresAt: string | null;
  pageCount: number;
}

export const PAPERLESS_REFERENCE_DATE = "2026-12-26";

export const MOCK_PAPERLESS_DOCUMENTS: PaperlessDocument[] = [
  {
    id: "doc-1",
    title: "Motorbike Comprehensive Insurance Policy #VN-88412",
    correspondent: "Bao Viet Insurance",
    docType: "Insurance",
    tags: ["renewal", "vehicle", "urgent"],
    ocrExcerpt:
      "Policy coverage period ends 2026-12-31 23:59 ICT. Annual renewal premium VND 1,450,000. Roadside assistance hotline included.",
    addedAt: "2026-01-03",
    expiresAt: "2026-12-31",
    pageCount: 4,
  },
  {
    id: "doc-2",
    title: "Apartment Lease Agreement — District 2 Riverview",
    correspondent: "Saigon Living Management",
    docType: "Lease",
    tags: ["housing", "shared", "contract"],
    ocrExcerpt:
      "Fixed 12-month residential lease expiring 2027-01-18. Written notice required 30 days prior to renewal or deposit refund inspection.",
    addedAt: "2026-01-19",
    expiresAt: "2027-01-18",
    pageCount: 9,
  },
  {
    id: "doc-3",
    title: "International Passport Renewal & Visa Endorsement",
    correspondent: "Immigration Department",
    docType: "Identity",
    tags: ["travel", "id", "official"],
    ocrExcerpt:
      "Multiple-entry business visa valid until 2027-03-10. Ensure 6-month passport validity buffer before Q2 international flights.",
    addedAt: "2025-03-12",
    expiresAt: "2027-03-10",
    pageCount: 2,
  },
  {
    id: "doc-4",
    title: "MacBook Pro M4 Max AppleCare+ Certificate",
    correspondent: "Apple Vietnam",
    docType: "Warranty",
    tags: ["hardware", "warranty", "deductible"],
    ocrExcerpt:
      "Agreement #AC-9921048 covers accidental damage and battery service through 2028-04-15. Serial C02KORE2026M4.",
    addedAt: "2025-04-16",
    expiresAt: "2028-04-15",
    pageCount: 3,
  },
  {
    id: "doc-5",
    title: "FY2025 Annual Personal Income Tax Finalization Receipt",
    correspondent: "General Department of Taxation",
    docType: "Tax",
    tags: ["tax", "archive", "verified"],
    ocrExcerpt:
      "Electronic filing confirmation #ETAX-2026-0419. Zero balance due; retain digital receipt for 5-year statutory archive.",
    addedAt: "2026-03-28",
    expiresAt: null,
    pageCount: 5,
  },
];

export function daysUntilExpiration(
  expiresAt: string | null,
  referenceDate: string = PAPERLESS_REFERENCE_DATE
): number | null {
  if (!expiresAt) return null;
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const expMs = Date.parse(`${expiresAt}T00:00:00Z`);
  if (Number.isNaN(refMs) || Number.isNaN(expMs)) return null;
  return Math.ceil((expMs - refMs) / (1000 * 60 * 60 * 24));
}

export const paperlessAdapter: SatelliteAdapter<PaperlessDocument[]> = {
  id: "paperless",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/documents/`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as PaperlessDocument[];
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_PAPERLESS_DOCUMENTS,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Paperless-ngx unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_PAPERLESS_DOCUMENTS,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
