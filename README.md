# Billing-System

Mobile-responsive retail billing studio for **VAIN and VAGUE Clothing** (Women's Western Wear).

## Features

- Fast, single-page boutique POS billing with live INR (`₹`) integer-paise calculations
- Automatic sequential bill numbering starting from `1` (`VV-0001`, `VV-0002`, ...)
- Product type, size, quantity, and cost entry with recent-item quick add
- Overall bill discount (flat `₹` or `%`) and payment method selection (`Cash`, `UPI`, `Card`, `Online Transfer`, `Split Payment`)
- Genuine selectable-text PDF receipt generation (`A5`, `A4`, and `80mm` thermal) via `jsPDF` + `jsPDF-AutoTable`
- WhatsApp PDF & itemized bill + thank-you message sharing (Web Share API on mobile + automatic PDF download and `wa.me` fallback on desktop)
- Local bill history with daily sales summary, search, date filters, JSON backup/restore, and offline PWA support

## Commands

```bash
npm install
npm run dev
npm run test
npm run build
```
