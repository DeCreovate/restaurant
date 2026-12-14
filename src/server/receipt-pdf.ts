import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatDateTime } from "@/lib/hours";
import { formatNaira } from "@/lib/money";
import { PAYMENT_METHOD_LABELS, type ReceiptData } from "@/server/receipt";

// DejaVu has the ₦ sign and the accented letters used in Nigerian names.
const fontFile = (name: string) => readFile(path.join(process.cwd(), "node_modules/dejavu-fonts-ttf/ttf", name));

const WIDTH = 595; // A4 in points
const HEIGHT = 842;
const MARGIN = 50;

/** Splits text so that no line is wider than the space available. */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (font.widthOfTextAtSize(line + character, size) > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  return line ? [...lines, line] : lines;
}

export async function buildReceiptPdf({ order, restaurant, reference }: ReceiptData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(await fontFile("DejaVuSans.ttf"), { subset: true });
  const bold = await pdf.embedFont(await fontFile("DejaVuSans-Bold.ttf"), { subset: true });
  pdf.setTitle(`${order.orderNumber} - ${restaurant.name}`);

  let page: PDFPage = pdf.addPage([WIDTH, HEIGHT]);
  let y = HEIGHT - MARGIN;

  /** Writes wrapped text on the left and an optional amount on the right. */
  function write(text: string, { font = regular, size = 10, right = "" } = {}) {
    const lines = wrap(text, font, size, WIDTH - MARGIN * 2 - (right ? 120 : 0));
    lines.forEach((line, index) => {
      if (y < MARGIN) {
        page = pdf.addPage([WIDTH, HEIGHT]);
        y = HEIGHT - MARGIN;
      }
      page.drawText(line, { x: MARGIN, y, size, font, color: rgb(0.09, 0.15, 0.12) });
      if (right && index === 0) {
        page.drawText(right, { x: WIDTH - MARGIN - font.widthOfTextAtSize(right, size), y, size, font });
      }
      y -= size * 1.5;
    });
  }
  const gap = () => {
    y -= 8;
  };
  const paid = order.paymentStatus === "PAID";

  write(restaurant.name, { font: bold, size: 18 });
  write(restaurant.address);
  write(`${restaurant.phone}  ${restaurant.email}`);
  gap();
  write(paid ? "Receipt" : "Order slip (not paid)", { font: bold, size: 13 });
  write(`Order number: ${order.orderNumber}`);
  write(`Date: ${formatDateTime(order.createdAt)}`);
  gap();
  write(order.customerName, { font: bold });
  write(`${order.customerPhone}  ${order.customerEmail}`);
  write(order.fulfilment === "DELIVERY" ? `Delivery to: ${order.deliveryAddress}` : "Pickup");
  if (order.notes) write(`Notes: ${order.notes}`);
  gap();
  for (const item of order.items) {
    write(item.name, { font: bold, right: formatNaira(item.lineTotalKobo) });
    if (item.options.length) write(item.options.join(", "));
    if (item.instructions) write(item.instructions);
    write(`${item.quantity} × ${formatNaira(item.unitPriceKobo)}`);
  }
  gap();
  write("Subtotal", { right: formatNaira(order.subtotalKobo) });
  write("Delivery fee", { right: formatNaira(order.deliveryFeeKobo) });
  write("Discount", { right: `${order.discountKobo ? "-" : ""}${formatNaira(order.discountKobo)}` });
  write("Total", { font: bold, size: 14, right: formatNaira(order.totalKobo) });
  gap();
  write(`Payment method: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`);
  write(`Payment status: ${paid ? "Paid" : "Not paid"}`, { font: bold });
  if (reference) write(`Reference: ${reference}`);
  gap();
  write("Thank you for your order.", { font: bold });

  return pdf.save();
}
