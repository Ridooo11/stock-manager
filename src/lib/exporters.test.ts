import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockDocInstance = {
  setFontSize:  vi.fn(),
  setFont:      vi.fn(),
  setTextColor: vi.fn(),
  text:         vi.fn(),
  save:         vi.fn(),
}

vi.mock('xlsx', () => ({
  default: {},
  utils: {
    book_new:          vi.fn(() => ({})),
    aoa_to_sheet:      vi.fn(() => ({})),
    book_append_sheet: vi.fn(),
  },
  writeFile: vi.fn(),
}))

vi.mock('jspdf', () => {
  const MockjsPDF = function () { return mockDocInstance }
  return { jsPDF: MockjsPDF }
})

vi.mock('jspdf-autotable', () => ({ default: vi.fn() }))

import * as XLSX from 'xlsx'
import autoTable from 'jspdf-autotable'
import { exportToExcel, exportToPDF } from './exporters'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('exportToExcel', () => {
  it('crea un workbook con el sheet especificado y llama writeFile', async () => {
    await exportToExcel('test-reporte', [{
      name: 'Ventas',
      headers: ['Fecha', 'Total'],
      rows: [['01/05/2026', 1000], ['02/05/2026', 2000]],
    }])

    expect(XLSX.utils.book_new).toHaveBeenCalled()
    expect(XLSX.utils.aoa_to_sheet).toHaveBeenCalledWith([
      ['Fecha', 'Total'],
      ['01/05/2026', 1000],
      ['02/05/2026', 2000],
    ])
    expect(XLSX.writeFile).toHaveBeenCalledWith(expect.anything(), 'test-reporte.xlsx')
  })

  it('soporta múltiples sheets', async () => {
    await exportToExcel('multi', [
      { name: 'Hoja1', headers: ['A'], rows: [['a']] },
      { name: 'Hoja2', headers: ['B'], rows: [['b']] },
    ])

    expect(XLSX.utils.book_append_sheet).toHaveBeenCalledTimes(2)
  })
})

describe('exportToPDF', () => {
  it('escribe título, llama autoTable y save', async () => {
    await exportToPDF({
      filename: 'stock-critico',
      title: 'Stock crítico',
      headers: ['SKU', 'Nombre', 'Stock'],
      rows: [['EL-001', 'Auricular', 2]],
    })

    expect(mockDocInstance.text).toHaveBeenCalledWith('Stock crítico', expect.any(Number), expect.any(Number))
    expect(autoTable).toHaveBeenCalledWith(mockDocInstance, expect.objectContaining({
      head: [['SKU', 'Nombre', 'Stock']],
    }))
    expect(mockDocInstance.save).toHaveBeenCalledWith('stock-critico.pdf')
  })

  it('incluye subtitle cuando se provee', async () => {
    await exportToPDF({
      filename: 'ventas',
      title: 'Ventas',
      subtitle: 'Del 01/05 al 31/05',
      headers: ['Total'],
      rows: [[99000]],
    })

    expect(mockDocInstance.text).toHaveBeenCalledWith('Del 01/05 al 31/05', expect.any(Number), expect.any(Number))
  })
})
