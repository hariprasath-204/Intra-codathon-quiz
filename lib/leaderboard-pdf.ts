export interface LeaderboardPdfRow {
  teamId: string;
  roundScores: number[];
  finalScore10: string;
}

function escapePdfText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Generates a clean multi-page A4 PDF containing only Team ID, active round points,
 * and Final Score (/10), with zero external dependencies.
 */
export function buildLeaderboardPdfBlob(
  eventName: string,
  roundLabels: string[],
  rows: LeaderboardPdfRow[]
): Blob {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN_X = 40;
  const TABLE_W = PAGE_W - MARGIN_X * 2; // 515

  const pages: string[] = [];
  const ROWS_PER_FIRST_PAGE = 24;
  const ROWS_PER_NEXT_PAGE = 28;

  const chunks: LeaderboardPdfRow[][] = [];
  if (rows.length === 0) {
    chunks.push([]);
  } else {
    chunks.push(rows.slice(0, ROWS_PER_FIRST_PAGE));
    for (let i = ROWS_PER_FIRST_PAGE; i < rows.length; i += ROWS_PER_NEXT_PAGE) {
      chunks.push(rows.slice(i, i + ROWS_PER_NEXT_PAGE));
    }
  }

  const teamColW = 135;
  const finalColW = 115;
  const roundsAreaW = TABLE_W - teamColW - finalColW;
  const roundColW = roundLabels.length > 0 ? roundsAreaW / roundLabels.length : 0;

  const colStarts: number[] = [MARGIN_X];
  for (let i = 0; i < roundLabels.length; i++) {
    colStarts.push(MARGIN_X + teamColW + i * roundColW);
  }
  colStarts.push(MARGIN_X + teamColW + roundsAreaW);
  colStarts.push(MARGIN_X + TABLE_W);

  const rectCmd = (
    x: number,
    yTop: number,
    w: number,
    h: number,
    fill?: [number, number, number],
    stroke?: [number, number, number],
    lw = 0.6
  ) => {
    const py = PAGE_H - yTop - h;
    const parts = [`q ${lw} w`];
    if (fill) parts.push(`${fill[0].toFixed(3)} ${fill[1].toFixed(3)} ${fill[2].toFixed(3)} rg`);
    if (stroke) parts.push(`${stroke[0].toFixed(3)} ${stroke[1].toFixed(3)} ${stroke[2].toFixed(3)} RG`);
    const op = fill && stroke ? "B" : fill ? "f" : "S";
    parts.push(`${x.toFixed(2)} ${py.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${op} Q`);
    return parts.join(" ");
  };

  const textCmd = (
    x: number,
    yTop: number,
    txt: string,
    font: "F1" | "F2" | "F3",
    size: number,
    color: [number, number, number]
  ) => {
    const py = PAGE_H - yTop;
    return `q BT /${font} ${size} Tf ${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${py.toFixed(2)} Tm (${escapePdfText(txt)}) Tj ET Q`;
  };

  const textCenterCmd = (
    cx: number,
    yTop: number,
    txt: string,
    font: "F1" | "F2" | "F3",
    size: number,
    color: [number, number, number]
  ) => {
    const approxW = txt.length * size * (font === "F3" ? 0.6 : 0.5);
    return textCmd(cx - approxW / 2, yTop, txt, font, size, color);
  };

  const DARK: [number, number, number] = [0.043, 0.055, 0.09];
  const GOLD: [number, number, number] = [0.831, 0.686, 0.216];
  const BRIGHT_GOLD: [number, number, number] = [1.0, 0.843, 0.0];
  const BORDER: [number, number, number] = [0.796, 0.835, 0.882];
  const LIGHT_BG: [number, number, number] = [0.973, 0.98, 0.988];
  const GREEN_TXT: [number, number, number] = [0.016, 0.471, 0.341];
  const MUTED: [number, number, number] = [0.4, 0.45, 0.54];

  chunks.forEach((chunk, pageIdx) => {
    const ops: string[] = [];
    let tableTop = 44;

    if (pageIdx === 0) {
      ops.push(rectCmd(MARGIN_X, 32, TABLE_W, 56, DARK));
      ops.push(rectCmd(MARGIN_X, 85, TABLE_W, 3, GOLD));
      ops.push(textCmd(MARGIN_X + 14, 52, `${eventName}  |  OFFICIAL LEADERBOARD`, "F2", 9, BRIGHT_GOLD));
      ops.push(textCmd(MARGIN_X + 14, 72, "Team ID, Round Points & Final Score (/10)", "F2", 14, [1, 1, 1]));
      tableTop = 104;
    }

    // Table Header
    ops.push(rectCmd(MARGIN_X, tableTop, TABLE_W, 24, DARK));
    ops.push(textCmd(colStarts[0] + 10, tableTop + 16, "Team ID", "F2", 9, BRIGHT_GOLD));
    roundLabels.forEach((lbl, rIdx) => {
      const cx = (colStarts[rIdx + 1] + colStarts[rIdx + 2]) / 2;
      ops.push(textCenterCmd(cx, tableTop + 16, lbl, "F2", 9, BRIGHT_GOLD));
    });
    const finalCx = (colStarts[colStarts.length - 2] + colStarts[colStarts.length - 1]) / 2;
    ops.push(textCenterCmd(finalCx, tableTop + 16, "Final Score (/10)", "F2", 9, BRIGHT_GOLD));

    const rowH = 24;
    chunk.forEach((row, rIdx) => {
      const ry = tableTop + 24 + rIdx * rowH;
      const bg: [number, number, number] = rIdx % 2 === 1 ? LIGHT_BG : [1, 1, 1];
      ops.push(rectCmd(MARGIN_X, ry, TABLE_W, rowH, bg, BORDER, 0.5));
      ops.push(textCmd(colStarts[0] + 10, ry + 16, row.teamId, "F3", 9, DARK));

      row.roundScores.forEach((sc, cIdx) => {
        const cx = (colStarts[cIdx + 1] + colStarts[cIdx + 2]) / 2;
        ops.push(textCenterCmd(cx, ry + 16, String(sc), "F3", 9, DARK));
      });

      ops.push(textCenterCmd(finalCx, ry + 16, `${row.finalScore10} / 10`, "F2", 9, GREEN_TXT));
    });

    ops.push(
      textCenterCmd(
        PAGE_W / 2,
        PAGE_H - 26,
        `${eventName}  |  Page ${pageIdx + 1} of ${chunks.length}`,
        "F1",
        8,
        MUTED
      )
    );

    pages.push(ops.join("\n"));
  });

  // Assemble PDF 1.4 document
  const objects: string[] = ["", ""];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const f1 = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const f2 = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  const f3 = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");
  const fontRes = `<< /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >> >>`;

  const pageIds: number[] = [];
  for (const streamStr of pages) {
    const contentId = addObj(
      `<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`
    );
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources ${fontRes} /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return new Blob([pdf], { type: "application/pdf" });
}
