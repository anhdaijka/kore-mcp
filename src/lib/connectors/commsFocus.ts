import type { SatelliteAdapter } from "./types";

export interface CalendarEventItem {
  id: string;
  start: string;
  end: string;
  title: string;
  kind: "Deep Work" | "Meeting" | "Personal";
  locationOrLink: string;
  attendees: number;
}

export interface GmailDigestItem {
  id: string;
  from: string;
  subject: string;
  category: "priority" | "receipt";
  receivedAt: string;
  untrustedSnippet: string;
  extractedAmount?: string;
  currency?: string;
}

export interface SpotifyTrackItem {
  id: string;
  title: string;
  artist: string;
  playlist: string;
  bpmLabel: string;
  durationLabel: string;
}

export interface CommsFocusSnapshot {
  agenda: CalendarEventItem[];
  emails: GmailDigestItem[];
  tracks: SpotifyTrackItem[];
}

export const MOCK_COMMS_FOCUS_SNAPSHOT: CommsFocusSnapshot = {
  agenda: [
    {
      id: "cal-1",
      start: "09:00",
      end: "11:00",
      title: "Deep Work — KoreMCP Satellite Connectors",
      kind: "Deep Work",
      locationOrLink: "Desk Studio · Do Not Disturb",
      attendees: 1,
    },
    {
      id: "cal-2",
      start: "11:30",
      end: "12:00",
      title: "Architecture Sync w/ Hana",
      kind: "Meeting",
      locationOrLink: "Google Meet",
      attendees: 3,
    },
    {
      id: "cal-3",
      start: "14:00",
      end: "15:30",
      title: "Deep Work — Q4 Financial Reconciliation",
      kind: "Deep Work",
      locationOrLink: "Focus Mode",
      attendees: 1,
    },
    {
      id: "cal-4",
      start: "17:30",
      end: "18:45",
      title: "Upper Power Gym Session",
      kind: "Personal",
      locationOrLink: "District 2 Athletic Club",
      attendees: 1,
    },
  ],
  emails: [
    {
      id: "gm-1",
      from: "billing@supabase.io",
      subject: "Invoice #SUP-2026-12 — Pro Plan Renewal",
      category: "receipt",
      receivedAt: "08:42",
      untrustedSnippet:
        "Thank you for using Supabase Pro. Your card ending in 4242 was charged $25.00 USD on Dec 26, 2026.",
      extractedAmount: "25.00",
      currency: "USD",
    },
    {
      id: "gm-2",
      from: "david.chen@advisor.dev",
      subject: "Re: Q4 Staff Promotion Brag Doc",
      category: "priority",
      receivedAt: "07:15",
      untrustedSnippet:
        "Strong metrics on edge latency reduction. Can we review the cross-team RFC section before Tuesday?",
    },
    {
      id: "gm-3",
      from: "receipts@grab.com",
      subject: "Your GrabMart Grocery Order Receipt",
      category: "receipt",
      receivedAt: "Yesterday",
      untrustedSnippet:
        "Total paid: $41.80 USD for organic chicken breast, jasmine rice, broccoli, and oat milk.",
      extractedAmount: "41.80",
      currency: "USD",
    },
    {
      id: "gm-4",
      from: "baoviet-support@baoviet.com.vn",
      subject: "Action Required: Policy #VN-88412 expires in 5 days",
      category: "priority",
      receivedAt: "Yesterday",
      untrustedSnippet:
        "Your comprehensive motorbike coverage expires Dec 31, 2026. Renew online to avoid coverage gap.",
    },
  ],
  tracks: [
    {
      id: "sp-1",
      title: "Xtal",
      artist: "Aphex Twin",
      playlist: "Deep Work Ambient",
      bpmLabel: "115 BPM · Instrumental",
      durationLabel: "4:54",
    },
    {
      id: "sp-2",
      title: "An Ending (Ascent)",
      artist: "Brian Eno",
      playlist: "Deep Work Ambient",
      bpmLabel: "72 BPM · Drone",
      durationLabel: "4:24",
    },
    {
      id: "sp-3",
      title: "Nuvole Bianche (Lo-Fi Focus Cut)",
      artist: "Ludovico Einaudi",
      playlist: "Late Night Architecture",
      bpmLabel: "84 BPM · Piano",
      durationLabel: "5:57",
    },
    {
      id: "sp-4",
      title: "Roygbiv",
      artist: "Boards of Canada",
      playlist: "Analog Coding",
      bpmLabel: "85 BPM · Synth",
      durationLabel: "2:31",
    },
  ],
};

export const commsFocusAdapter: SatelliteAdapter<CommsFocusSnapshot> = {
  id: "comms_focus",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/comms-digest`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as CommsFocusSnapshot;
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_COMMS_FOCUS_SNAPSHOT,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Comms Gateway unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_COMMS_FOCUS_SNAPSHOT,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
