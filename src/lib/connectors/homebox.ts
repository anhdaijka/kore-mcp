import type { SatelliteAdapter } from "./types";

export interface HomeboxAsset {
  id: string;
  name: string;
  location: "Desk Studio" | "Living Room" | "Kitchen" | "Travel Pack";
  category: "Computing" | "Audio/Photo" | "Appliance" | "Accessories";
  serialNumber: string;
  purchaseValueUsd: string;
  warrantyUntil: string | null;
  maintenanceDue: string | null;
  lentTo: string | null;
  lentAt: string | null;
}

export const MOCK_HOMEBOX_ASSETS: HomeboxAsset[] = [
  {
    id: "hb-1",
    name: "MacBook Pro 16\" M4 Max",
    location: "Desk Studio",
    category: "Computing",
    serialNumber: "C02KORE2026M4",
    purchaseValueUsd: "3499.00",
    warrantyUntil: "2028-04-15",
    maintenanceDue: null,
    lentTo: null,
    lentAt: null,
  },
  {
    id: "hb-2",
    name: "Fujifilm X100VI Digital Camera",
    location: "Travel Pack",
    category: "Audio/Photo",
    serialNumber: "FJX6-441092",
    purchaseValueUsd: "1599.00",
    warrantyUntil: "2027-06-10",
    maintenanceDue: "2027-01-15 (Sensor dust check)",
    lentTo: "Minh Tran",
    lentAt: "2026-12-18",
  },
  {
    id: "hb-3",
    name: "Breville Barista Express Espresso Machine",
    location: "Kitchen",
    category: "Appliance",
    serialNumber: "BRV-870XL-928",
    purchaseValueUsd: "699.00",
    warrantyUntil: "2027-02-28",
    maintenanceDue: "2027-01-05 (Descale & replace water filter)",
    lentTo: null,
    lentAt: null,
  },
  {
    id: "hb-4",
    name: "Sony WH-1000XM5 Headphones",
    location: "Travel Pack",
    category: "Audio/Photo",
    serialNumber: "SNY-XM5-7721",
    purchaseValueUsd: "348.00",
    warrantyUntil: "2027-01-20",
    maintenanceDue: null,
    lentTo: "Hana Sato",
    lentAt: "2026-12-14",
  },
  {
    id: "hb-5",
    name: "LG DualUp Ergo Monitor 28\"",
    location: "Desk Studio",
    category: "Computing",
    serialNumber: "LG-28MQ-5519",
    purchaseValueUsd: "599.00",
    warrantyUntil: "2027-09-01",
    maintenanceDue: null,
    lentTo: null,
    lentAt: null,
  },
  {
    id: "hb-6",
    name: "Philips XXL Air Fryer",
    location: "Kitchen",
    category: "Appliance",
    serialNumber: "PHL-HD9650-112",
    purchaseValueUsd: "229.00",
    warrantyUntil: "2027-05-01",
    maintenanceDue: "2027-02-01 (Deep degrease heating coil)",
    lentTo: null,
    lentAt: null,
  },
];

export const homeboxAdapter: SatelliteAdapter<HomeboxAsset[]> = {
  id: "homebox",
  fetch: async (mode, endpointUrl) => {
    if (mode === "live" && endpointUrl) {
      try {
        const res = await fetch(`${endpointUrl.replace(/\/$/, "")}/api/v1/items`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as HomeboxAsset[];
        return { data, source: "live", status: "live", asOf: new Date().toISOString() };
      } catch (err) {
        return {
          data: MOCK_HOMEBOX_ASSETS,
          source: "mock",
          status: "offline",
          asOf: new Date().toISOString(),
          warning: `Homebox unreachable (${err instanceof Error ? err.message : "error"}); showing mock data.`,
        };
      }
    }
    return {
      data: MOCK_HOMEBOX_ASSETS,
      source: "mock",
      status: "mock",
      asOf: "2026-12-26T15:00:00Z",
    };
  },
};
