import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";

export const newPdf = (title: string, studioName = "Studio OS") => {
  const doc = new jsPDF();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(251, 191, 36);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(studioName, 14, 14);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(title, 14, 22);
  doc.setTextColor(120, 120, 120);
  doc.setFontSize(8);
  doc.text(format(new Date(), "PPpp"), 196, 22, { align: "right" });
  doc.setTextColor(0, 0, 0);
  return doc;
};

export const pdfTable = (doc: jsPDF, head: string[][], body: any[][], startY = 36) => {
  autoTable(doc, {
    head, body, startY,
    theme: "striped",
    headStyles: { fillColor: [251, 191, 36], textColor: [15, 23, 42], fontStyle: "bold" },
    styles: { fontSize: 9, cellPadding: 3 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
};
