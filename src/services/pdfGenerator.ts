import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PdfSize, SavedBill } from '../types/billing';
import {
  buildPdfFilename,
  formatCurrencyFromPaise,
  formatDisplayDate,
  formatIstDateTime,
} from '../utils/formatters';
import { validateWhatsAppPhone } from '../utils/phone';

const COLORS = {
  cherry: [92, 24, 39] as [number, number, number],
  maroon: [62, 19, 29] as [number, number, number],
  roseGold: [184, 139, 101] as [number, number, number],
  ivory: [250, 247, 244] as [number, number, number],
  ink: [34, 31, 32] as [number, number, number],
  muted: [117, 107, 105] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  border: [232, 223, 215] as [number, number, number],
};

interface LoadedFonts {
  hasRupeeFont: boolean;
  sansFamily: string;
  serifFamily: string;
  regularBase64?: string;
  boldBase64?: string;
  serifBoldBase64?: string;
}

interface LoadedLogo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  aspectRatio: number;
}

let cachedFontsPromise: Promise<LoadedFonts> | null = null;
const cachedLogos = new Map<string, LoadedLogo | null>();

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function fetchFontBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Font fetch failed: ${url}`);
  }
  const buf = await res.arrayBuffer();
  return arrayBufferToBase64(buf);
}

async function loadPdfFonts(): Promise<LoadedFonts> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return { hasRupeeFont: false, sansFamily: 'helvetica', serifFamily: 'times' };
  }

  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      try {
        const [regularBase64, boldBase64, serifBoldBase64] = await Promise.all([
          fetchFontBase64('/fonts/NotoSans-Regular.ttf'),
          fetchFontBase64('/fonts/NotoSans-Bold.ttf'),
          fetchFontBase64('/fonts/NotoSerif-Bold.ttf').catch(() => ''),
        ]);

        return {
          hasRupeeFont: true,
          sansFamily: 'NotoSans',
          serifFamily: serifBoldBase64 ? 'NotoSerif' : 'NotoSans',
          regularBase64,
          boldBase64,
          serifBoldBase64: serifBoldBase64 || undefined,
        };
      } catch {
        return {
          hasRupeeFont: false,
          sansFamily: 'helvetica',
          serifFamily: 'times',
        };
      }
    })();
  }

  return cachedFontsPromise;
}

function registerFontsOnDoc(doc: jsPDF, fonts: LoadedFonts): void {
  if (!fonts.hasRupeeFont || !fonts.regularBase64 || !fonts.boldBase64) return;

  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regularBase64);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');

  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.boldBase64);
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');

  if (fonts.serifBoldBase64) {
    doc.addFileToVFS('NotoSerif-Bold.ttf', fonts.serifBoldBase64);
    doc.addFont('NotoSerif-Bold.ttf', 'NotoSerif', 'bold');
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data URL'));
      }
    };
    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function measureImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 640,
        height: img.naturalHeight || 640,
      });
    };
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = dataUrl;
  });
}

async function loadBrandLogo(customLogoDataUrl?: string): Promise<LoadedLogo | null> {
  if (typeof window === 'undefined') return null;
  const source = customLogoDataUrl?.trim() || '/logo.png';
  if (cachedLogos.has(source)) {
    return cachedLogos.get(source) ?? null;
  }

  try {
    let dataUrl = source;
    if (!source.startsWith('data:')) {
      const res = await fetch(source);
      if (!res.ok) throw new Error('Logo fetch failed');
      const blob = await res.blob();
      dataUrl = await blobToDataUrl(blob);
    }

    const { width, height } = await measureImageDimensions(dataUrl);
    const isJpeg =
      dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg');
    const loaded: LoadedLogo = {
      dataUrl,
      format: isJpeg ? 'JPEG' : 'PNG',
      aspectRatio: width > 0 && height > 0 ? width / height : 1,
    };
    cachedLogos.set(source, loaded);
    return loaded;
  } catch {
    cachedLogos.set(source, null);
    return null;
  }
}

function pdfCurrency(paise: number, hasRupeeFont: boolean): string {
  const symbol = hasRupeeFont ? '₹' : 'INR ';
  return formatCurrencyFromPaise(paise, symbol);
}

function getPageConfig(size: PdfSize): {
  format: 'a5' | 'a4' | [number, number];
  margin: number;
  isThermal: boolean;
} {
  if (size === 'A4') {
    return { format: 'a4', margin: 14, isThermal: false };
  }
  if (size === '80mm') {
    return { format: [80, 240], margin: 4.5, isThermal: true };
  }
  return { format: 'a5', margin: 10, isThermal: false };
}

export interface GeneratedPdfResult {
  blob: Blob;
  file: File;
  filename: string;
}

/**
 * Preloads PDF fonts and logo into memory on app mount so PDF generation
 * runs instantaneously inside click handlers without expiring user gestures.
 */
export function preloadPdfAssets(customLogoDataUrl?: string): void {
  void loadPdfFonts();
  void loadBrandLogo(customLogoDataUrl);
}

export async function generateInvoicePdf(
  bill: SavedBill,
  pdfSize: PdfSize = 'A5',
  customLogoDataUrl?: string
): Promise<GeneratedPdfResult> {
  const [fonts, logo] = await Promise.all([
    loadPdfFonts(),
    loadBrandLogo(customLogoDataUrl),
  ]);

  const cfg = getPageConfig(pdfSize);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: cfg.format,
    compress: true,
  });

  registerFontsOnDoc(doc, fonts);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = cfg.margin;
  const contentWidth = pageWidth - margin * 2;
  const isA4 = pdfSize === 'A4';
  const isThermal = cfg.isThermal;

  const scale = isThermal ? 0.78 : isA4 ? 1.15 : 1;
  let y = isThermal ? 6 : margin;

  // Top rose-gold hairline
  doc.setDrawColor(...COLORS.roseGold);
  doc.setLineWidth(isThermal ? 0.35 : 0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += isThermal ? 3 : 4;

  // Uploaded Brand Logo (centered, exact original aspect ratio)
  if (logo) {
    const maxLogoHeight = isThermal ? 16 : isA4 ? 26 : 20;
    const maxLogoWidth = contentWidth * (isThermal ? 0.65 : 0.45);
    let drawW = maxLogoHeight * logo.aspectRatio;
    let drawH = maxLogoHeight;
    if (drawW > maxLogoWidth) {
      drawW = maxLogoWidth;
      drawH = drawW / logo.aspectRatio;
    }
    const logoX = (pageWidth - drawW) / 2;
    doc.addImage(logo.dataUrl, logo.format, logoX, y, drawW, drawH, undefined, 'FAST');
    y += drawH + (isThermal ? 2.5 : 3);
  } else {
    doc.setFont(fonts.serifFamily, 'bold');
    doc.setFontSize(isThermal ? 12 : isA4 ? 18 : 15);
    doc.setTextColor(...COLORS.maroon);
    doc.text(bill.shopSnapshot.brandName.toUpperCase(), pageWidth / 2, y + 4, {
      align: 'center',
    });
    y += 7;
  }

  // Brand name, address & business WhatsApp
  doc.setFont(fonts.serifFamily, 'bold');
  doc.setFontSize(isThermal ? 9.5 : isA4 ? 12.5 : 10.5);
  doc.setTextColor(...COLORS.maroon);
  doc.text(bill.shopSnapshot.brandName, pageWidth / 2, y + 2, { align: 'center' });
  y += isThermal ? 4.2 : 5;

  doc.setFont(fonts.sansFamily, 'normal');
  doc.setFontSize(isThermal ? 6.8 : isA4 ? 8.5 : 7.5);
  doc.setTextColor(...COLORS.muted);

  const addressLines = doc.splitTextToSize(
    bill.shopSnapshot.storeAddress,
    contentWidth * (isThermal ? 0.96 : 0.85)
  ) as string[];
  doc.text(addressLines, pageWidth / 2, y, { align: 'center' });
  y += addressLines.length * (isThermal ? 3.1 : 3.6);

  doc.text(
    `WhatsApp: ${bill.shopSnapshot.businessWhatsApp}`,
    pageWidth / 2,
    y + 0.5,
    { align: 'center' }
  );
  y += isThermal ? 3.4 : 4.2;

  if (bill.taxSnapshot.enabled && bill.taxSnapshot.gstin.trim()) {
    doc.setFont(fonts.sansFamily, 'bold');
    doc.setTextColor(...COLORS.ink);
    doc.text(`GSTIN: ${bill.taxSnapshot.gstin.trim().toUpperCase()}`, pageWidth / 2, y, {
      align: 'center',
    });
    y += isThermal ? 3.4 : 4;
  }

  // Divider + Heading
  y += 1;
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += isThermal ? 3.5 : 4.5;

  const headingLabel =
    bill.taxSnapshot.enabled && bill.taxSnapshot.gstin.trim()
      ? 'TAX INVOICE'
      : 'RETAIL BILL / RECEIPT';

  doc.setFont(fonts.sansFamily, 'bold');
  doc.setFontSize(isThermal ? 8.2 : isA4 ? 10.5 : 9);
  doc.setTextColor(...COLORS.maroon);
  doc.text(headingLabel, pageWidth / 2, y, { align: 'center' });
  y += isThermal ? 4 : 5;

  // Invoice & Customer Metadata
  const formattedPhone = bill.customerPhone.trim()
    ? validateWhatsAppPhone(bill.countryCode, bill.customerPhone).displayFormatted
    : '';
  const customerDisplayName = bill.customerName.trim() || 'Walk-in Customer';
  const istTime = formatIstDateTime(bill.createdAtIso);
  const displayDate = formatDisplayDate(bill.invoiceDate);

  doc.setFontSize(isThermal ? 7 : isA4 ? 9 : 8);

  if (isThermal) {
    doc.setFont(fonts.sansFamily, 'bold');
    doc.setTextColor(...COLORS.ink);
    doc.text(`Bill No: ${bill.invoiceNumber}`, margin, y);
    y += 3.4;

    doc.setFont(fonts.sansFamily, 'normal');
    doc.setTextColor(...COLORS.muted);
    doc.text(`Date: ${istTime || displayDate}`, margin, y);
    y += 3.6;

    doc.setTextColor(...COLORS.ink);
    doc.text(`Customer: ${customerDisplayName}`, margin, y);
    y += 3.4;

    if (formattedPhone) {
      doc.text(`Mobile: ${formattedPhone}`, margin, y);
      y += 3.4;
    }

    if (bill.customerNotes.trim()) {
      const noteLines = doc.splitTextToSize(
        `Note: ${bill.customerNotes.trim()}`,
        contentWidth
      ) as string[];
      doc.setTextColor(...COLORS.muted);
      doc.text(noteLines, margin, y);
      y += noteLines.length * 3.1;
    }
    y += 1.5;
  } else {
    const boxStartY = y;
    const leftX = margin + 3;
    const rightX = pageWidth - margin - 3;
    const halfWidth = contentWidth * 0.52;

    doc.setFillColor(...COLORS.ivory);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);

    const custLines = doc.splitTextToSize(customerDisplayName, halfWidth - 4) as string[];
    const noteLines = bill.customerNotes.trim()
      ? (doc.splitTextToSize(`Note: ${bill.customerNotes.trim()}`, contentWidth - 6) as string[])
      : [];

    const metaHeight =
      (isA4 ? 14 : 12.5) +
      Math.max(0, custLines.length - 1) * 4 +
      (formattedPhone ? 4 : 0) +
      (noteLines.length > 0 ? noteLines.length * 3.5 + 1.5 : 0);

    doc.roundedRect(margin, boxStartY, contentWidth, metaHeight, 1.5, 1.5, 'FD');

    let ly = boxStartY + 4.5;
    doc.setFont(fonts.sansFamily, 'bold');
    doc.setFontSize(7 * scale);
    doc.setTextColor(...COLORS.roseGold);
    doc.text('BILLED TO', leftX, ly);
    doc.text('BILL DETAILS', rightX, ly, { align: 'right' });

    ly += 4;
    doc.setFont(fonts.sansFamily, 'bold');
    doc.setFontSize(8.5 * scale);
    doc.setTextColor(...COLORS.ink);
    doc.text(custLines, leftX, ly);

    doc.setFont(fonts.sansFamily, 'bold');
    doc.setTextColor(...COLORS.maroon);
    doc.text(bill.invoiceNumber, rightX, ly, { align: 'right' });

    const rightTimeY = ly + 4;
    doc.setFont(fonts.sansFamily, 'normal');
    doc.setFontSize(7.5 * scale);
    doc.setTextColor(...COLORS.muted);
    doc.text(istTime || displayDate, rightX, rightTimeY, { align: 'right' });

    let leftCurY = ly + custLines.length * 3.8;
    if (formattedPhone) {
      doc.setFont(fonts.sansFamily, 'normal');
      doc.setFontSize(7.8 * scale);
      doc.setTextColor(...COLORS.ink);
      doc.text(`Mobile: ${formattedPhone}`, leftX, leftCurY);
      leftCurY += 3.8;
    }

    if (noteLines.length > 0) {
      const noteY = Math.max(leftCurY, rightTimeY + 3.8) + 0.5;
      doc.setFontSize(7.2 * scale);
      doc.setTextColor(...COLORS.muted);
      doc.text(noteLines, leftX, noteY);
    }

    y = boxStartY + metaHeight + 4;
  }

  // Product Table (Product Type/Name, Size, Qty, Cost, Total)
  if (isThermal) {
    const head = [['Item', 'Qty', 'Cost', 'Total']];
    const body = bill.summary.lineItems.map((line) => {
      const label = line.size ? `${line.name}\nSize: ${line.size}` : line.name;
      return [
        label,
        String(line.quantity),
        pdfCurrency(line.unitPricePaise, fonts.hasRupeeFont),
        pdfCurrency(line.netPaise, fonts.hasRupeeFont),
      ];
    });

    autoTable(doc, {
      startY: y,
      head,
      body,
      margin: { left: margin, right: margin, top: 8, bottom: 10 },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      theme: 'plain',
      styles: {
        font: fonts.sansFamily,
        fontSize: 6.8,
        cellPadding: { top: 1.8, bottom: 1.8, left: 1, right: 1 },
        textColor: COLORS.ink,
        lineColor: COLORS.border,
        lineWidth: { bottom: 0.15 },
        overflow: 'linebreak',
      },
      headStyles: {
        font: fonts.sansFamily,
        fontStyle: 'bold',
        fontSize: 6.8,
        fillColor: COLORS.ivory,
        textColor: COLORS.maroon,
        lineColor: COLORS.roseGold,
        lineWidth: { top: 0.3, bottom: 0.3 },
      },
      columnStyles: {
        0: { cellWidth: 32 },
        1: { cellWidth: 8, halign: 'center' },
        2: { cellWidth: 15, halign: 'right' },
        3: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
      },
    });
  } else {
    const head = [['#', 'Product & Size', 'Qty', 'Cost', 'Total']];
    const body = bill.summary.lineItems.map((line, index) => {
      const meta: string[] = [];
      if (line.size) meta.push(`Size: ${line.size}`);
      if (bill.taxSnapshot.enabled && bill.taxSnapshot.hsnCode.trim()) {
        meta.push(`HSN: ${bill.taxSnapshot.hsnCode.trim()}`);
      }
      const itemText = meta.length > 0 ? `${line.name}\n${meta.join('  |  ')}` : line.name;

      return [
        String(index + 1),
        itemText,
        String(line.quantity),
        pdfCurrency(line.unitPricePaise, fonts.hasRupeeFont),
        pdfCurrency(line.netPaise, fonts.hasRupeeFont),
      ];
    });

    const colWidths = isA4 ? [10, 92, 16, 30, 34] : [8, 60, 12, 23, 25];

    autoTable(doc, {
      startY: y,
      head,
      body,
      margin: { left: margin, right: margin, top: 12, bottom: 14 },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      theme: 'grid',
      styles: {
        font: fonts.sansFamily,
        fontSize: isA4 ? 9 : 7.8,
        cellPadding: isA4
          ? { top: 2.6, bottom: 2.6, left: 2.4, right: 2.4 }
          : { top: 2, bottom: 2, left: 1.8, right: 1.8 },
        textColor: COLORS.ink,
        lineColor: COLORS.border,
        lineWidth: 0.2,
        valign: 'middle',
        overflow: 'linebreak',
      },
      headStyles: {
        font: fonts.sansFamily,
        fontStyle: 'bold',
        fontSize: isA4 ? 8.8 : 7.6,
        fillColor: COLORS.ivory,
        textColor: COLORS.maroon,
        lineColor: COLORS.border,
      },
      alternateRowStyles: {
        fillColor: [253, 252, 250],
      },
      columnStyles: {
        0: { cellWidth: colWidths[0], halign: 'center' },
        1: { cellWidth: colWidths[1] },
        2: { cellWidth: colWidths[2], halign: 'center' },
        3: { cellWidth: colWidths[3], halign: 'right' },
        4: { cellWidth: colWidths[4], halign: 'right', fontStyle: 'bold' },
      },
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalTableY = (doc as any).lastAutoTable?.finalY ?? y + 10;
  y = finalTableY + (isThermal ? 4 : 6);

  const requiredSummaryHeight = isThermal ? 54 : isA4 ? 70 : 62;
  if (y + requiredSummaryHeight > pageHeight - margin) {
    doc.addPage();
    y = margin + 4;
  }

  const lineStep = isThermal ? 4 : isA4 ? 5.2 : 4.6;
  const summaryRows: Array<{ label: string; value: string; accent?: boolean }> = [
    {
      label: `Items (${bill.summary.totalItems}) Subtotal`,
      value: pdfCurrency(bill.summary.subtotalPaise, fonts.hasRupeeFont),
    },
  ];

  if (bill.summary.billDiscountPaise > 0) {
    const suffix =
      bill.billDiscountType === 'percent' ? ` (${bill.billDiscountValue}%)` : '';
    summaryRows.push({
      label: `Discount${suffix}`,
      value: `-${pdfCurrency(bill.summary.billDiscountPaise, fonts.hasRupeeFont)}`,
      accent: true,
    });
  }

  if (bill.taxSnapshot.enabled && bill.summary.taxAmountPaise > 0) {
    if (bill.taxSnapshot.taxMode === 'CGST_SGST') {
      const halfRate = bill.taxSnapshot.ratePercent / 2;
      summaryRows.push({
        label: `CGST (${halfRate}%)`,
        value: pdfCurrency(bill.summary.cgstPaise, fonts.hasRupeeFont),
      });
      summaryRows.push({
        label: `SGST (${halfRate}%)`,
        value: pdfCurrency(bill.summary.sgstPaise, fonts.hasRupeeFont),
      });
    } else {
      summaryRows.push({
        label: `IGST (${bill.taxSnapshot.ratePercent}%)`,
        value: pdfCurrency(bill.summary.igstPaise, fonts.hasRupeeFont),
      });
    }
  }

  const summaryBoxWidth = isThermal ? contentWidth : contentWidth * 0.56;
  const summaryX = isThermal ? margin : pageWidth - margin - summaryBoxWidth;

  doc.setFontSize(isThermal ? 7.2 : isA4 ? 9 : 8);
  for (const row of summaryRows) {
    doc.setFont(fonts.sansFamily, 'normal');
    doc.setTextColor(...(row.accent ? COLORS.cherry : COLORS.muted));
    doc.text(row.label, summaryX, y);
    doc.setFont(fonts.sansFamily, row.accent ? 'bold' : 'normal');
    doc.setTextColor(...(row.accent ? COLORS.cherry : COLORS.ink));
    doc.text(row.value, pageWidth - margin, y, { align: 'right' });
    y += lineStep;
  }

  // Grand Total strip
  y += 0.8;
  const totalBoxH = isThermal ? 7 : isA4 ? 9.5 : 8;
  doc.setFillColor(...COLORS.ivory);
  doc.setDrawColor(...COLORS.roseGold);
  doc.setLineWidth(0.35);
  doc.roundedRect(summaryX - 1.5, y - 4.5, summaryBoxWidth + 1.5, totalBoxH, 1.2, 1.2, 'FD');

  doc.setFont(fonts.sansFamily, 'bold');
  doc.setFontSize(isThermal ? 8.5 : isA4 ? 11 : 9.5);
  doc.setTextColor(...COLORS.maroon);
  doc.text('Grand Total', summaryX + 0.5, y + (isThermal ? 0.4 : 0.8));
  doc.text(
    pdfCurrency(bill.summary.grandTotalPaise, fonts.hasRupeeFont),
    pageWidth - margin - 1.2,
    y + (isThermal ? 0.4 : 0.8),
    { align: 'right' }
  );
  y += totalBoxH + 2;

  // Payment details block
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.25);
  doc.line(margin, y, pageWidth - margin, y);
  y += isThermal ? 3.8 : 4.5;

  const payRows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: 'Payment Method', value: bill.paymentMethod },
    { label: 'Payment Status', value: bill.summary.paymentStatus, highlight: true },
    {
      label: 'Amount Paid',
      value: pdfCurrency(bill.summary.amountReceivedPaise, fonts.hasRupeeFont),
    },
  ];

  if (bill.summary.balanceDuePaise > 0) {
    payRows.push({
      label: 'Balance Due',
      value: pdfCurrency(bill.summary.balanceDuePaise, fonts.hasRupeeFont),
      highlight: true,
    });
  } else if (bill.summary.changeToReturnPaise > 0) {
    payRows.push({
      label: 'Change to Return',
      value: pdfCurrency(bill.summary.changeToReturnPaise, fonts.hasRupeeFont),
    });
  }

  doc.setFontSize(isThermal ? 7 : isA4 ? 8.8 : 7.8);
  for (const row of payRows) {
    doc.setFont(fonts.sansFamily, 'normal');
    doc.setTextColor(...COLORS.muted);
    doc.text(row.label, margin, y);
    doc.setFont(fonts.sansFamily, row.highlight ? 'bold' : 'normal');
    doc.setTextColor(...(row.highlight ? COLORS.cherry : COLORS.ink));
    doc.text(row.value, pageWidth - margin, y, { align: 'right' });
    y += isThermal ? 3.6 : 4.2;
  }

  // Footer message
  y += isThermal ? 3 : 5;
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += isThermal ? 4.2 : 5.5;

  doc.setFont(fonts.sansFamily, 'bold');
  doc.setFontSize(isThermal ? 7.5 : isA4 ? 9.5 : 8.5);
  doc.setTextColor(...COLORS.maroon);
  doc.text(bill.shopSnapshot.footerLine1, pageWidth / 2, y, { align: 'center' });
  y += isThermal ? 3.8 : 4.5;

  doc.setFont(fonts.serifFamily, 'bold');
  doc.setFontSize(isThermal ? 7.8 : isA4 ? 10 : 8.8);
  doc.setTextColor(...COLORS.roseGold);
  doc.text(bill.shopSnapshot.footerLine2, pageWidth / 2, y, { align: 'center' });

  const totalPages = doc.getNumberOfPages();
  if (totalPages > 1) {
    for (let i = 1; i <= totalPages; i += 1) {
      doc.setPage(i);
      doc.setFont(fonts.sansFamily, 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...COLORS.muted);
      doc.text(
        `${bill.invoiceNumber}  •  Page ${i} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 4,
        { align: 'center' }
      );
    }
  }

  const blob = doc.output('blob');
  const filename = buildPdfFilename(bill.invoiceNumber, bill.customerName);
  const file = new File([blob], filename, { type: 'application/pdf' });

  return { blob, file, filename };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
