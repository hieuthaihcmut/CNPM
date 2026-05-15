import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import type { HistoryRecord, PaymentReportRow, RenewalReportRow } from '../types'

export function exportHistoryToExcel(records: HistoryRecord[], fileName: string = 'history-report.xlsx') {
    // Prepare data with headers
    const data = records.map((record) => ({
        'Thời gian': record.time,
        'Mã thẻ/UID': record.cardId,
        'Biển số': record.plate,
        'Loại xe': record.vehicleType,
        'Đối tượng': record.subject,
        'Cổng/Làn': record.gateLane,
        'Trạng thái': record.status,
    }))

    // Create a new workbook
    const ws = XLSX.utils.json_to_sheet(data)

    // Set column widths
    const colWidths = [
        { wch: 15 }, // Thời gian
        { wch: 15 }, // Mã thẻ/UID
        { wch: 15 }, // Biển số
        { wch: 12 }, // Loại xe
        { wch: 15 }, // Đối tượng
        { wch: 15 }, // Cổng/Làn
        { wch: 12 }, // Trạng thái
    ]
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Lịch sử')

    // Generate file
    XLSX.writeFile(wb, fileName)
}

export function exportHistoryToPDF(records: HistoryRecord[], fileName: string = 'history-report.pdf') {
    const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
    })

    // Add title
    pdf.setFontSize(16)
    pdf.text('Báo cáo Lịch sử Ra/Vào', pdf.internal.pageSize.getWidth() / 2, 15, { align: 'center' })

    // Add timestamp
    pdf.setFontSize(10)
    const timestamp = new Date().toLocaleString('vi-VN')
    pdf.text(`Ngày tạo: ${timestamp}`, 10, 25)

    // Add table
    const headers = ['Thời gian', 'Mã thẻ/UID', 'Biển số', 'Loại xe', 'Đối tượng', 'Cổng/Làn', 'Trạng thái']
    const rows = records.map((record) => [
        record.time,
        record.cardId,
        record.plate,
        record.vehicleType,
        record.subject,
        record.gateLane,
        record.status,
    ])

    // Calculate table dimensions
    const pageHeight = pdf.internal.pageSize.getHeight()
    const startY = 35
    const rowHeight = 7
    const colWidths = [20, 20, 18, 15, 20, 18, 15]

    // Draw table header
    pdf.setFillColor(66, 133, 244)
    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(9)

    let xOffset = 10
    for (let i = 0; i < headers.length; i++) {
        pdf.rect(xOffset, startY, colWidths[i], rowHeight, 'F')
        pdf.text(headers[i], xOffset + 1, startY + 5, { maxWidth: colWidths[i] - 2 })
        xOffset += colWidths[i]
    }

    // Draw table rows
    pdf.setTextColor(0, 0, 0)
    pdf.setFontSize(8)

    let currentY = startY + rowHeight
    for (const row of rows) {
        // Check if we need a new page
        if (currentY + rowHeight > pageHeight - 10) {
            pdf.addPage()
            currentY = 15

            // Redraw header on new page
            pdf.setFillColor(66, 133, 244)
            pdf.setTextColor(255, 255, 255)
            pdf.setFontSize(9)

            xOffset = 10
            for (let i = 0; i < headers.length; i++) {
                pdf.rect(xOffset, currentY, colWidths[i], rowHeight, 'F')
                pdf.text(headers[i], xOffset + 1, currentY + 5, { maxWidth: colWidths[i] - 2 })
                xOffset += colWidths[i]
            }

            pdf.setTextColor(0, 0, 0)
            pdf.setFontSize(8)
            currentY += rowHeight
        }

        // Draw row
        xOffset = 10
        for (let i = 0; i < row.length; i++) {
            pdf.rect(xOffset, currentY, colWidths[i], rowHeight)
            pdf.text(String(row[i]), xOffset + 1, currentY + 5, { maxWidth: colWidths[i] - 2 })
            xOffset += colWidths[i]
        }

        currentY += rowHeight
    }

    // Add footer with total count
    pdf.setFontSize(9)
    pdf.text(`Tổng cộng: ${records.length} lượt`, 10, pageHeight - 5)

    // Save file
    pdf.save(fileName)
}

export function exportPaymentReportToExcel(
    paymentRows: PaymentReportRow[],
    fileName: string = 'payment-report.xlsx'
) {
    // Prepare data with headers
    const data = paymentRows.map((row) => ({
        'Thời gian': row.time,
        'Mã thẻ tạm': row.tempCardId,
        'Biển số xe': row.plate,
        'Số tiền': row.amount,
        'Hình thức': row.method,
        'Nhân viên trực': row.operator,
    }))

    // Create a new workbook
    const ws = XLSX.utils.json_to_sheet(data)

    // Set column widths
    const colWidths = [
        { wch: 18 }, // Thời gian
        { wch: 15 }, // Mã thẻ tạm
        { wch: 15 }, // Biển số xe
        { wch: 15 }, // Số tiền
        { wch: 18 }, // Hình thức
        { wch: 18 }, // Nhân viên trực
    ]
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Thanh toán')

    // Generate file
    XLSX.writeFile(wb, fileName)
}

export function exportPaymentReportToPDF(
    paymentRows: PaymentReportRow[],
    fileName: string = 'payment-report.pdf'
) {
    const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
    })

    // Add title
    pdf.setFontSize(16)
    pdf.text('Báo cáo Thanh Toán Tại Trạm', pdf.internal.pageSize.getWidth() / 2, 15, { align: 'center' })

    // Add timestamp
    pdf.setFontSize(10)
    const timestamp = new Date().toLocaleString('vi-VN')
    pdf.text(`Ngày tạo: ${timestamp}`, 10, 25)

    // Add table
    const headers = ['Thời gian', 'Mã thẻ tạm', 'Biển số xe', 'Số tiền', 'Hình thức', 'Nhân viên trực']
    const rows = paymentRows.map((row) => [row.time, row.tempCardId, row.plate, row.amount, row.method, row.operator])

    // Calculate table dimensions
    const pageHeight = pdf.internal.pageSize.getHeight()
    const startY = 35
    const rowHeight = 7
    const colWidths = [22, 18, 18, 16, 22, 22]

    // Draw table header
    pdf.setFillColor(66, 133, 244)
    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(9)

    let xOffset = 10
    for (let i = 0; i < headers.length; i++) {
        pdf.rect(xOffset, startY, colWidths[i], rowHeight, 'F')
        pdf.text(headers[i], xOffset + 1, startY + 5, { maxWidth: colWidths[i] - 2 })
        xOffset += colWidths[i]
    }

    // Draw table rows
    pdf.setTextColor(0, 0, 0)
    pdf.setFontSize(8)

    let currentY = startY + rowHeight
    for (const row of rows) {
        // Check if we need a new page
        if (currentY + rowHeight > pageHeight - 10) {
            pdf.addPage()
            currentY = 15

            // Redraw header on new page
            pdf.setFillColor(66, 133, 244)
            pdf.setTextColor(255, 255, 255)
            pdf.setFontSize(9)

            xOffset = 10
            for (let i = 0; i < headers.length; i++) {
                pdf.rect(xOffset, currentY, colWidths[i], rowHeight, 'F')
                pdf.text(headers[i], xOffset + 1, currentY + 5, { maxWidth: colWidths[i] - 2 })
                xOffset += colWidths[i]
            }

            pdf.setTextColor(0, 0, 0)
            pdf.setFontSize(8)
            currentY += rowHeight
        }

        // Draw row
        xOffset = 10
        for (let i = 0; i < row.length; i++) {
            pdf.rect(xOffset, currentY, colWidths[i], rowHeight)
            pdf.text(String(row[i]), xOffset + 1, currentY + 5, { maxWidth: colWidths[i] - 2 })
            xOffset += colWidths[i]
        }

        currentY += rowHeight
    }

    // Add footer with total count
    pdf.setFontSize(9)
    pdf.text(`Tổng cộng: ${paymentRows.length} bản ghi`, 10, pageHeight - 5)

    // Save file
    pdf.save(fileName)
}

export function exportRenewalReportToExcel(
    renewalRows: RenewalReportRow[],
    fileName: string = 'renewal-report.xlsx'
) {
    // Prepare data with headers
    const data = renewalRows.map((row) => ({
        'Ngày thực hiện': row.date,
        'MSSV / MSNV': row.personId,
        'Họ và tên': row.name,
        'Hạn dùng mới': row.newExpiry,
        'Số tiền': row.amount,
        'Kênh xử lý': row.channel,
    }))

    // Create a new workbook
    const ws = XLSX.utils.json_to_sheet(data)

    // Set column widths
    const colWidths = [
        { wch: 18 }, // Ngày thực hiện
        { wch: 15 }, // MSSV / MSNV
        { wch: 18 }, // Họ và tên
        { wch: 15 }, // Hạn dùng mới
        { wch: 15 }, // Số tiền
        { wch: 15 }, // Kênh xử lý
    ]
    ws['!cols'] = colWidths

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Gia hạn')

    // Generate file
    XLSX.writeFile(wb, fileName)
}

export function exportRenewalReportToPDF(
    renewalRows: RenewalReportRow[],
    fileName: string = 'renewal-report.pdf'
) {
    const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
    })

    // Add title
    pdf.setFontSize(16)
    pdf.text('Báo cáo Gia Hạn Chu Kỳ', pdf.internal.pageSize.getWidth() / 2, 15, { align: 'center' })

    // Add timestamp
    pdf.setFontSize(10)
    const timestamp = new Date().toLocaleString('vi-VN')
    pdf.text(`Ngày tạo: ${timestamp}`, 10, 25)

    // Add table
    const headers = ['Ngày thực hiện', 'MSSV / MSNV', 'Họ và tên', 'Hạn dùng mới', 'Số tiền', 'Kênh xử lý']
    const rows = renewalRows.map((row) => [row.date, row.personId, row.name, row.newExpiry, row.amount, row.channel])

    // Calculate table dimensions
    const pageHeight = pdf.internal.pageSize.getHeight()
    const startY = 35
    const rowHeight = 7
    const colWidths = [22, 18, 22, 18, 16, 18]

    // Draw table header
    pdf.setFillColor(66, 133, 244)
    pdf.setTextColor(255, 255, 255)
    pdf.setFontSize(9)

    let xOffset = 10
    for (let i = 0; i < headers.length; i++) {
        pdf.rect(xOffset, startY, colWidths[i], rowHeight, 'F')
        pdf.text(headers[i], xOffset + 1, startY + 5, { maxWidth: colWidths[i] - 2 })
        xOffset += colWidths[i]
    }

    // Draw table rows
    pdf.setTextColor(0, 0, 0)
    pdf.setFontSize(8)

    let currentY = startY + rowHeight
    for (const row of rows) {
        // Check if we need a new page
        if (currentY + rowHeight > pageHeight - 10) {
            pdf.addPage()
            currentY = 15

            // Redraw header on new page
            pdf.setFillColor(66, 133, 244)
            pdf.setTextColor(255, 255, 255)
            pdf.setFontSize(9)

            xOffset = 10
            for (let i = 0; i < headers.length; i++) {
                pdf.rect(xOffset, currentY, colWidths[i], rowHeight, 'F')
                pdf.text(headers[i], xOffset + 1, currentY + 5, { maxWidth: colWidths[i] - 2 })
                xOffset += colWidths[i]
            }

            pdf.setTextColor(0, 0, 0)
            pdf.setFontSize(8)
            currentY += rowHeight
        }

        // Draw row
        xOffset = 10
        for (let i = 0; i < row.length; i++) {
            pdf.rect(xOffset, currentY, colWidths[i], rowHeight)
            pdf.text(String(row[i]), xOffset + 1, currentY + 5, { maxWidth: colWidths[i] - 2 })
            xOffset += colWidths[i]
        }

        currentY += rowHeight
    }

    // Add footer with total count
    pdf.setFontSize(9)
    pdf.text(`Tổng cộng: ${renewalRows.length} bản ghi`, 10, pageHeight - 5)

    // Save file
    pdf.save(fileName)
}
