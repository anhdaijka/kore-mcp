export interface AnkiCsvRow {
  front: string;
  back: string;
  deck: string;
  tags: string[];
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportAnkiCsv(rows: AnkiCsvRow[]): string {
  const header = "front,back,deck,tags";
  const body = rows.map((row) =>
    [
      escapeCsvCell(row.front),
      escapeCsvCell(row.back),
      escapeCsvCell(row.deck),
      escapeCsvCell(row.tags.join(" ")),
    ].join(","),
  );
  return [header, ...body].join("\n");
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseAnkiCsv(csvText: string, defaultDeck = "Imported Deck"): AnkiCsvRow[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));

  if (lines.length === 0) return [];

  const firstCells = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells[0] === "front" && (firstCells[1] === "back" || firstCells.length >= 2);
  const startIdx = hasHeader ? 1 : 0;

  const parsed: AnkiCsvRow[] = [];
  for (let i = startIdx; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]);
    const front = cells[0]?.trim() ?? "";
    const back = cells[1]?.trim() ?? "";
    if (!front || !back) continue;
    const deck = cells[2]?.trim() || defaultDeck;
    const tags = (cells[3] ?? "")
      .split(/[\s;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    parsed.push({ front, back, deck, tags });
  }
  return parsed;
}
