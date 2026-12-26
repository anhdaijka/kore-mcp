import type { SatelliteAdapter } from "./types";

export interface MonicaInteraction {
  id: string;
  date: string;
  channel: "Coffee" | "Call" | "Message" | "Dinner";
  summary: string;
}

export interface MonicaContact {
  id: string;
  fullName: string;
  initials: string;
  accentColor: string;
  relationshipTag: "Close Friend" | "Family" | "Mentor" | "Colleague" | "Community";
  roleOrContext: string;
  lastContactedAt: string;
  daysSinceContact: number;
  staleThresholdDays: number;
  birthday: string;
  daysUntilBirthday: number;
  giftIdeas: string[];
  lentItems: string[];
  notesPreview: string;
  interactions: MonicaInteraction[];
}

export const MOCK_MONICA_CONTACTS: MonicaContact[] = [
  {
    id: "mon-1",
    fullName: "Minh Tran",
    initials: "MT",
    accentColor: "#F97316",
    relationshipTag: "Close Friend",
    roleOrContext: "Staff Infra Engineer · Ho Chi Minh City",
    lastContactedAt: "2026-11-12",
    daysSinceContact: 44,
    staleThresholdDays: 30,
    birthday: "2027-01-08",
    daysUntilBirthday: 13,
    giftIdeas: ["Single-origin Da Lat pour-over beans", "Keychron low-profile wrist rest"],
    lentItems: ["Designing Data-Intensive Applications (Hardcover)"],
    notesPreview: "Planning a Japan ski trip in February; switched to Rust for side projects.",
    interactions: [
      {
        id: "int-1",
        date: "2026-11-12",
        channel: "Coffee",
        summary: "Reviewed self-hosted Kubernetes vs Docker Compose trade-offs.",
      },
      {
        id: "int-2",
        date: "2026-10-03",
        channel: "Dinner",
        summary: "Celebrated product launch at District 1 ramen bar.",
      },
    ],
  },
  {
    id: "mon-2",
    fullName: "Linh Nguyen",
    initials: "LN",
    accentColor: "#EC4899",
    relationshipTag: "Family",
    roleOrContext: "Sister · Product Designer",
    lastContactedAt: "2026-12-22",
    daysSinceContact: 4,
    staleThresholdDays: 14,
    birthday: "2027-01-19",
    daysUntilBirthday: 24,
    giftIdeas: ["Muji ceramic matcha whisk set", "iPad Pro matte paper screen film"],
    lentItems: [],
    notesPreview: "Coordinating Tet family dinner menu and shared grocery shopping list.",
    interactions: [
      {
        id: "int-3",
        date: "2026-12-22",
        channel: "Call",
        summary: "Confirmed family holiday flight times and shared budget split.",
      },
    ],
  },
  {
    id: "mon-3",
    fullName: "David Chen",
    initials: "DC",
    accentColor: "#0A84FF",
    relationshipTag: "Mentor",
    roleOrContext: "VP Engineering Advisor · Singapore",
    lastContactedAt: "2026-10-18",
    daysSinceContact: 69,
    staleThresholdDays: 45,
    birthday: "2027-03-14",
    daysUntilBirthday: 78,
    giftIdeas: ["Signed architecture monograph", "Oolong tea sampler"],
    lentItems: [],
    notesPreview: "Asked to share Q4 architecture brag doc before annual career review.",
    interactions: [
      {
        id: "int-4",
        date: "2026-10-18",
        channel: "Call",
        summary: "Discussed staff-level scope, writing RFCs, and mentoring metrics.",
      },
    ],
  },
  {
    id: "mon-4",
    fullName: "Hana Sato",
    initials: "HS",
    accentColor: "#5E5CE6",
    relationshipTag: "Colleague",
    roleOrContext: "Design Systems Lead · Tokyo (Remote)",
    lastContactedAt: "2026-12-19",
    daysSinceContact: 7,
    staleThresholdDays: 30,
    birthday: "2027-02-02",
    daysUntilBirthday: 38,
    giftIdeas: ["Japanese fountain pen ink (Iroshizuku Tsuki-yo)"],
    lentItems: ["Sony WH-1000XM5 flight adapter"],
    notesPreview: "Collaborating on Apple HIG dark-mode contrast tokens and motion curves.",
    interactions: [
      {
        id: "int-5",
        date: "2026-12-19",
        channel: "Message",
        summary: "Shared Figma spacing audit and keyboard navigation checklist.",
      },
    ],
  },
];

export const monicaAdapter: SatelliteAdapter<MonicaContact[]> = {
  id: "monica",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/contacts`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as MonicaContact[];
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_MONICA_CONTACTS,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Monica unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_MONICA_CONTACTS,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
