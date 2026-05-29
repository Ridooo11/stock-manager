import { formatDate } from './formatters'

export function filenameDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export type ExcelSheet = {
  name: string
  headers: string[]
  rows: (string | number)[][]
}

export async function exportToExcel(filename: string, sheets: ExcelSheet[]): Promise<void> {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet([sheet.headers, ...sheet.rows])
    XLSX.utils.book_append_sheet(wb, ws, sheet.name)
  }
  XLSX.writeFile(wb, `${filename}.xlsx`)
}

export async function exportToPDF(options: {
  filename: string
  title: string
  subtitle?: string
  headers: string[]
  rows: (string | number)[][]
}): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF({ orientation: 'landscape' })

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(options.title, 14, 16)

  let y = 22
  if (options.subtitle) {
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(options.subtitle, 14, y)
    y += 7
  }

  doc.setFontSize(9)
  doc.setTextColor(130, 130, 130)
  doc.text(`Generado: ${formatDate(new Date().toISOString())}`, 14, y)
  doc.setTextColor(0, 0, 0)

  autoTable(doc, {
    head: [options.headers],
    body: options.rows.map((r) => r.map(String)),
    startY: y + 5,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [28, 25, 23], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 248, 248] },
  })

  doc.save(`${options.filename}.pdf`)
}
