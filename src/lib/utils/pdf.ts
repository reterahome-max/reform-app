import type { Estimate, CompanySettings } from "@/types";
import { WORK_TYPE_LABELS } from "@/constants";
import { formatCurrency } from "@/lib/utils";

/** Renders the estimate print HTML to a new window and triggers print dialog */
export function printEstimate(estimate: Estimate, company: CompanySettings) {
  const lines = estimate.lineItems
    .map(
      (item, i) =>
        `<tr style="border-bottom:1px solid #eee">
          <td style="padding:6px 8px;font-size:12px">${item.description}</td>
          <td style="padding:6px 8px;font-size:11px;color:#666;text-align:center">${WORK_TYPE_LABELS[item.workType]}</td>
          <td style="padding:6px 8px;font-size:12px;text-align:center">${item.unit}</td>
          <td style="padding:6px 8px;font-size:12px;text-align:right">${item.quantity}</td>
          <td style="padding:6px 8px;font-size:12px;text-align:right">${formatCurrency(item.unitPrice)}</td>
          <td style="padding:6px 8px;font-size:12px;font-weight:600;text-align:right">${formatCurrency(item.amount)}</td>
        </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<title>見積書 ${estimate.estimateNumber}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Hiragino Kaku Gothic ProN","Meiryo",sans-serif; color: #1a1a1a; background: #fff; }
  .page { max-width: 800px; margin: 0 auto; padding: 32px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
  .company h1 { font-size: 22px; font-weight: 700; color: #2563eb; }
  .company p { font-size: 12px; color: #666; margin-top: 2px; }
  .doc-title { font-size: 28px; font-weight: 700; text-align: right; }
  .doc-meta { font-size: 12px; color: #555; text-align: right; margin-top: 6px; }
  .customer-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 24px; }
  .customer-box .label { font-size: 11px; color: #888; margin-bottom: 4px; }
  .customer-box .name { font-size: 20px; font-weight: 700; }
  .customer-box .addr { font-size: 13px; color: #444; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  thead tr { background: #1e40af; color: white; }
  thead th { padding: 8px 10px; font-size: 12px; font-weight: 600; text-align: left; }
  thead th:nth-child(3),
  thead th:nth-child(4),
  thead th:nth-child(5),
  thead th:nth-child(6) { text-align: right; }
  .totals { margin-left: auto; width: 260px; }
  .totals td { padding: 5px 8px; font-size: 13px; }
  .totals .grand { font-size: 16px; font-weight: 700; color: #2563eb; border-top: 2px solid #2563eb; padding-top: 8px; }
  .footer { margin-top: 24px; font-size: 11px; color: #888; line-height: 1.7; border-top: 1px solid #eee; padding-top: 16px; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="company">
      ${company.logoUrl ? `<img src="${company.logoUrl}" style="height:48px;margin-bottom:6px">` : ""}
      <h1>${company.name || "ReformPro"}</h1>
      <p>${company.address}</p>
      <p>TEL: ${company.phone}${company.email ? `　${company.email}` : ""}</p>
    </div>
    <div>
      <div class="doc-title">見　積　書</div>
      <div class="doc-meta">
        見積番号：${estimate.estimateNumber}<br>
        発行日：${estimate.issueDate.toLocaleDateString("ja-JP")}<br>
        有効期限：${estimate.expiryDate.toLocaleDateString("ja-JP")}
      </div>
    </div>
  </div>

  <div class="customer-box">
    <div class="label">御見積先</div>
    <div class="name">${estimate.customerName}　様</div>
    ${estimate.customerAddress ? `<div class="addr">${estimate.customerAddress}</div>` : ""}
  </div>

  <table>
    <thead>
      <tr>
        <th>工事内容</th><th>種別</th><th style="text-align:center">単位</th>
        <th style="text-align:right">数量</th>
        <th style="text-align:right">単価</th>
        <th style="text-align:right">金額</th>
      </tr>
    </thead>
    <tbody>${lines}</tbody>
  </table>

  <table class="totals">
    <tr><td>小計</td><td style="text-align:right">${formatCurrency(estimate.subtotal)}</td></tr>
    <tr><td>消費税（10%）</td><td style="text-align:right">${formatCurrency(estimate.taxAmount)}</td></tr>
    <tr class="grand"><td><strong>合計（税込）</strong></td><td style="text-align:right"><strong>${formatCurrency(estimate.total)}</strong></td></tr>
  </table>

  ${estimate.notes ? `<div style="margin-top:16px"><strong style="font-size:12px">備考</strong><p style="font-size:12px;margin-top:4px;color:#444">${estimate.notes}</p></div>` : ""}

  <div class="footer">
    ${estimate.terms.split("\n").join("<br>")}
  </div>
</div>
<script>window.onload=()=>{window.print();}</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=900,height=700");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

/** Download the estimate detail element as a PDF via html2canvas + jsPDF */
export async function downloadEstimatePDF(
  elementId: string,
  filename: string
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) return;

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
  });

  const pdf    = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pWidth = pdf.internal.pageSize.getWidth();
  const pHeight = pdf.internal.pageSize.getHeight();
  const imgW   = pWidth;
  const imgH   = (canvas.height * imgW) / canvas.width;
  const imgData = canvas.toDataURL("image/jpeg", 0.95);

  if (imgH <= pHeight) {
    pdf.addImage(imgData, "JPEG", 0, 0, imgW, imgH);
  } else {
    let y = 0;
    while (y < imgH) {
      pdf.addImage(imgData, "JPEG", 0, -y, imgW, imgH);
      y += pHeight;
      if (y < imgH) pdf.addPage();
    }
  }

  pdf.save(filename);
}
