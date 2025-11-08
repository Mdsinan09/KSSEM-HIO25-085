export type ReportData = {
  type: 'video' | 'image' | string;
  timestamp: number;
  score?: any;
  feedback?: any;
  data?: any;
  thumbnail?: string;
};

function escapeCsv(value: any) {
  if (value === null || value === undefined) return '';
  const s = String(typeof value === 'object' ? JSON.stringify(value) : value);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateCSVReport(report: ReportData, meta: Record<string, any> = {}) {
  const rows: string[][] = [];

  rows.push(['Report Type', report.type]);
  rows.push(['Timestamp', new Date(report.timestamp).toISOString()]);

  if (report.score && typeof report.score === 'object') {
    rows.push(['Overall Score', report.score.overall ?? '']);
    if (report.score.breakdown && typeof report.score.breakdown === 'object') {
      rows.push([]);
      rows.push(['Score Breakdown']);
      Object.entries(report.score.breakdown).forEach(([k, v]) => {
        rows.push([k, String(v)]);
      });
    }
  }

  if (report.feedback && Array.isArray(report.feedback)) {
    rows.push([]);
    rows.push(['Feedback']);
    report.feedback.forEach((f: any, i: number) => {
      rows.push([`Feedback ${i + 1}`, typeof f === 'object' ? JSON.stringify(f) : String(f)]);
    });
  }

  if (Object.keys(meta).length > 0) {
    rows.push([]);
    rows.push(['Meta']);
    Object.entries(meta).forEach(([k, v]) => rows.push([k, String(v)]));
  }

  const csv = rows.map(r => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${report.type}-report-${Date.now()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function generatePDFReport(report: ReportData, meta: Record<string, any> = {}) {
  // Simple HTML -> print flow. User can choose "Save as PDF" in print dialog.
  const html = `
    <html>
      <head>
        <title>Report</title>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; color: #111; padding: 20px; background: #fff; }
          h1 { font-size: 20px; margin-bottom: 6px; }
          pre { white-space: pre-wrap; word-break: break-word; }
          .meta { margin-bottom: 10px; }
        </style>
      </head>
      <body>
        <h1>${report.type} Report</h1>
        <div class="meta"><strong>Timestamp:</strong> ${new Date(report.timestamp).toISOString()}</div>
        <div><strong>Score:</strong></div>
        <pre>${JSON.stringify(report.score ?? {}, null, 2)}</pre>
        <div><strong>Feedback:</strong></div>
        <pre>${JSON.stringify(report.feedback ?? [], null, 2)}</pre>
        <div><strong>Meta:</strong></div>
        <pre>${JSON.stringify(meta, null, 2)}</pre>
      </body>
    </html>
  `;

  const w = window.open('', '_blank');
  if (!w) {
    // fallback: download simple txt with .pdf extension
    const blob = new Blob([`Report\n\n${JSON.stringify({ report, meta }, null, 2)}`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.type}-report-${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }

  w.document.open();
  w.document.write(html);
  w.document.close();
  // give browser a moment to render then open print dialog
  setTimeout(() => {
    w.print();
    // optionally close after printing (may be blocked by browser)
    // w.close();
  }, 300);
}
