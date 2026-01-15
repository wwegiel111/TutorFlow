import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generateStudentReport = (student) => {
    const doc = new jsPDF();

    // -- COLORS & FONTS --
    const primaryColor = [14, 165, 233]; // sky-500
    const textColor = [31, 41, 55];      // gray-800
    const lightText = [107, 114, 128];   // gray-500

    // -- HEADER --
    doc.setFontSize(22);
    doc.setTextColor(...primaryColor);
    doc.text("TutorFlow", 14, 20);

    doc.setFontSize(12);
    doc.setTextColor(...lightText);
    const dateStr = new Date().toLocaleDateString('pl-PL');
    doc.text(`Data raportu: ${dateStr}`, 14, 28);

    doc.setFontSize(16);
    doc.setTextColor(...textColor);
    doc.text(`Raport Ucznia: ${student.name}`, 14, 40);

    // -- SUMMARY DATA --
    let totalLessons = student.lessons.length;
    let totalPaid = 0;
    let totalUnpaid = 0;
    let totalHours = 0;

    student.lessons.forEach(l => {
        const price = l.price !== undefined ? l.price : 0;
        if (l.isPaid) {
            totalPaid += price;
        } else {
            totalUnpaid += price;
        }
        totalHours += (l.duration / 60);
    });

    const summaryY = 50;
    doc.setFontSize(10);
    doc.setTextColor(...textColor);

    doc.text(`Liczba lekcji: ${totalLessons}`, 14, summaryY);
    doc.text(`Suma godzin: ${totalHours.toFixed(1)}h`, 14, summaryY + 6);
    doc.text(`Zapłacono: ${totalPaid} PLN`, 14, summaryY + 12);

    // Highlight Unpaid if > 0
    if (totalUnpaid > 0) {
        doc.setTextColor(239, 68, 68); // Red
        doc.text(`Do zapłaty: ${totalUnpaid} PLN`, 14, summaryY + 18);
    } else {
        doc.setTextColor(34, 197, 94); // Green
        doc.text(`Wszystkie lekcje opłacone`, 14, summaryY + 18);
    }

    // -- TABLE --
    const tableColumn = ["Data", "Temat", "Czas", "Cena", "Status"];
    const tableRows = [];

    // Sort lessons by date descending
    const sortedLessons = [...student.lessons].sort((a, b) => new Date(b.date) - new Date(a.date));

    sortedLessons.forEach(lesson => {
        const lessonData = [
            new Date(lesson.date).toLocaleDateString('pl-PL'),
            lesson.topic || 'Bez tematu',
            `${lesson.duration} min`,
            `${lesson.price !== undefined ? lesson.price : '-'} PLN`,
            lesson.isPaid ? "Opłacona" : "Nieopłacona"
        ];
        tableRows.push(lessonData);
    });

    doc.autoTable({
        startY: summaryY + 25,
        head: [tableColumn],
        body: tableRows,
        theme: 'grid',
        headStyles: {
            fillColor: primaryColor,
            textColor: 255,
            fontSize: 10
        },
        styles: {
            fontSize: 9,
            cellPadding: 3
        },
        alternateRowStyles: {
            fillColor: [249, 250, 251] // gray-50
        }
    });

    // -- SAVE --
    doc.save(`Raport_${student.name.replace(/\s+/g, '_')}_${dateStr}.pdf`);
};
