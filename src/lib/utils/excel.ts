import type { Estimate, CompanySettings } from "@/types";
import { WORK_TYPE_LABELS } from "@/constants";

function fmtDate(d: Date) {
  return d.toLocaleDateString("ja-JP");
}

export async function downloadEstimateExcel(
  estimate: Estimate,
  company: CompanySettings
): Promise<void> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  // ── Sheet 1: 見積書 ────────────────────────────────────────────────────────
  const ITEM_START_ROW = 13; // 1-indexed
  const lastItemRow = ITEM_START_ROW + estimate.lineItems.length - 1;
  const subtotalRow = lastItemRow + 2;
  const taxRow      = subtotalRow + 1;
  const totalRow    = taxRow + 1;

  const ws1: unknown[][] = [
    // Row 1-3: company header
    [company.name || "ReformPro"],
    [company.address],
    [`TEL: ${company.phone}`, "", "", "", "", "見　積　書"],
    [],
    // Row 5-7: customer + doc info
    [`御見積先：${estimate.customerName} 様`, "", "", "", "見積番号：", estimate.estimateNumber],
    [`　住所：${estimate.customerAddress}`, "", "", "", "発行日：", fmtDate(estimate.issueDate)],
    ["", "", "", "", "有効期限：", fmtDate(estimate.expiryDate)],
    [],
    // Row 9: notice
    ["下記の通りお見積り申し上げます"],
    [],
    // Row 11: total box
    ["合計金額（税込）", "", "", "", "", { f: `F${totalRow}` }],
    [],
    // Row 13: table header
    ["工事内容", "種別", "単位", "数量", "単価（円）", "金額（円）"],
    // Row 14+: items
    ...estimate.lineItems.map((item, i) => {
      const r = ITEM_START_ROW + i;
      return [
        item.description,
        WORK_TYPE_LABELS[item.workType],
        item.unit,
        item.quantity,
        item.unitPrice,
        { f: `D${r}*E${r}` }, // formula: quantity × unit price
      ];
    }),
    // empty row
    [],
    // subtotal
    ["", "", "", "", "小計", { f: `SUM(F${ITEM_START_ROW}:F${lastItemRow})` }],
    // tax
    ["", "", "", "", "消費税（10%）", { f: `F${subtotalRow}*0.1` }],
    // total
    ["", "", "", "", "合計（税込）", { f: `F${subtotalRow}+F${taxRow}` }],
    [],
    // notes & terms
    ...(estimate.notes ? [["備考"], [estimate.notes], []] : []),
    ["取引条件"],
    ...estimate.terms.split("\n").map((line) => [line]),
  ];

  const ws1Sheet = XLSX.utils.aoa_to_sheet(ws1);

  // Column widths
  ws1Sheet["!cols"] = [
    { wch: 40 }, { wch: 16 }, { wch: 8 }, { wch: 8 }, { wch: 14 }, { wch: 14 },
  ];

  XLSX.utils.book_append_sheet(wb, ws1Sheet, "見積書");

  // ── Sheet 2: 集計表 ────────────────────────────────────────────────────────
  // Group by workType
  const byWork: Record<string, { qty: number; amount: number }> = {};
  for (const item of estimate.lineItems) {
    if (!byWork[item.workType]) byWork[item.workType] = { qty: 0, amount: 0 };
    byWork[item.workType].qty    += item.quantity;
    byWork[item.workType].amount += item.amount;
  }

  const ws2Data: unknown[][] = [
    ["工種別集計表"],
    [`見積番号：${estimate.estimateNumber}`, "", `${estimate.customerName} 様`],
    [`作成日：${fmtDate(new Date())}`],
    [],
    ["工種", "数量合計", "金額合計（円）"],
    ...Object.entries(byWork).map(([wt, data]) => [
      WORK_TYPE_LABELS[wt as keyof typeof WORK_TYPE_LABELS],
      Math.round(data.qty * 100) / 100,
      data.amount,
    ]),
    [],
    ["", "合計", estimate.subtotal],
    ["", "消費税", estimate.taxAmount],
    ["", "税込合計", estimate.total],
    [],
    // Part breakdown by description
    ["明細一覧"],
    ["工事内容", "種別", "単位", "数量", "単価", "金額"],
    ...estimate.lineItems.map((item) => [
      item.description,
      WORK_TYPE_LABELS[item.workType],
      item.unit,
      item.quantity,
      item.unitPrice,
      item.amount,
    ]),
  ];

  const ws2Sheet = XLSX.utils.aoa_to_sheet(ws2Data);
  ws2Sheet["!cols"] = [
    { wch: 40 }, { wch: 12 }, { wch: 14 }, { wch: 8 }, { wch: 12 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2Sheet, "集計表");

  XLSX.writeFile(wb, `${estimate.estimateNumber}.xlsx`);
}
