import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateStudentReport = async (student, filteredLessons = null, tutorName = '') => {
    try {
        const doc = new jsPDF();

        // Check if student has data
        if (!student) {
            alert("Błąd: Brak danych ucznia do raportu.");
            return;
        }

        const lessonsToReport = filteredLessons || student.lessons;

        if (lessonsToReport.length === 0) {
            alert("Błąd: Brak lekcji do wygenerowania raportu.");
            return;
        }

        // -- LOAD FONT FOR POLISH CHARACTERS --
        // We need to load the font file first
        const fontUrl = '/fonts/Amiri-Regular.ttf';
        const fontName = 'Amiri';

        try {
            const response = await fetch(fontUrl);
            if (!response.ok) throw new Error('Nie udało się pobrać czcionki');
            const fontBlob = await response.blob();
            const reader = new FileReader();

            await new Promise((resolve) => {
                reader.onloadend = () => {
                    // reader.result is base64 data:image... we need just the data
                    const base64data = reader.result.split(',')[1];
                    doc.addFileToVFS('Amiri-Regular.ttf', base64data);
                    doc.addFont('Amiri-Regular.ttf', fontName, 'normal');
                    doc.setFont(fontName);
                    resolve();
                };
                reader.readAsDataURL(fontBlob);
            });
        } catch (fontError) {
            console.error("Font loading error:", fontError);
            console.warn("Falling back to standard font (Polish chars may fail)");
        }

        // -- COLORS & FONTS --
        const primaryColor = [14, 165, 233]; // sky-500
        const textColor = [31, 41, 55];      // gray-800
        const lightText = [107, 114, 128];   // gray-500

        // -- HEADER --
        doc.setFontSize(22);
        doc.setFontSize(22);
        doc.setTextColor(...primaryColor);
        doc.text(tutorName || "TutorFlow", 14, 20);

        doc.setFontSize(10);
        doc.setTextColor(...lightText);
        doc.text("Powered by TutorFlow", 14, 26);

        doc.setFontSize(10);
        doc.setTextColor(...lightText);
        const dateStr = new Date().toLocaleDateString('pl-PL');
        doc.text(`Data raportu: ${dateStr}`, 14, 34);

        doc.setFontSize(16);
        doc.setTextColor(...textColor);
        // Polish chars in name should work now if font loaded
        doc.text(`Raport Ucznia: ${student.name}`, 14, 46);

        // -- SUMMARY DATA --
        let totalLessons = lessonsToReport.length;
        let totalPaid = 0;
        let totalUnpaid = 0;
        let totalHours = 0;

        lessonsToReport.forEach(l => {
            const price = l.price !== undefined ? l.price : 0;
            if (l.isPaid) {
                totalPaid += price;
            } else {
                totalUnpaid += price;
            }
            // Fix: Duration is already in hours
            totalHours += (l.duration || 0);
        });

        const summaryY = 56;
        doc.setFontSize(10);
        doc.setTextColor(...textColor);

        doc.text(`Liczba lekcji: ${totalLessons}`, 14, summaryY);
        // Fix: Display generic "godzin"
        doc.text(`Suma godzin: ${parseFloat(totalHours.toFixed(2))} godz.`, 14, summaryY + 6);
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
        const sortedLessons = [...lessonsToReport].sort((a, b) => new Date(b.date) - new Date(a.date));

        sortedLessons.forEach(lesson => {
            // Fix: Duration is already in hours
            const hours = lesson.duration || 0;
            // Handle integers cleanly (1) -> "1 godzina"
            // Handle decimals cleanly (1.5) -> "1.5 godz."
            // Handle small decimals (0.1666) -> "0.17 godz."
            let timeStr;
            if (Number.isInteger(hours)) {
                timeStr = (hours === 1) ? `1 godzina` : `${hours} godz.`;
            } else {
                timeStr = `${parseFloat(hours.toFixed(2))} godz.`;
            }

            const topic = lesson.title || lesson.topic || 'Korepetycje informatyka'; // Use title first, then topic fallback

            const lessonData = [
                new Date(lesson.date).toLocaleDateString('pl-PL'),
                topic,
                timeStr,
                `${lesson.price !== undefined ? lesson.price : '-'} PLN`,
                lesson.isPaid ? "Opłacona" : "Nieopłacona"
            ];
            tableRows.push(lessonData);
        });

        // Use explicit autoTable function
        autoTable(doc, {
            startY: summaryY + 25,
            head: [tableColumn],
            body: tableRows,
            theme: 'grid',
            styles: {
                font: fontName, // Use the custom font in table
                fontSize: 9,
                cellPadding: 3
            },
            headStyles: {
                fillColor: primaryColor,
                textColor: 255,
                fontSize: 10,
                font: fontName
            },
            alternateRowStyles: {
                fillColor: [249, 250, 251] // gray-50
            }
        });

        // -- SAVE --
        doc.save(`Raport_${student.name.replace(/\s+/g, '_')}_${dateStr}.pdf`);

    } catch (error) {
        console.error("PDF Generation Error:", error);
        alert("Wystąpił błąd podczas generowania PDF: " + error.message);
    }
};

export const generateMonthlyReport = async (students, year, month, tutorName = '') => {
    try {
        const doc = new jsPDF();

        // Filter lessons for the specific month/year across all students
        const monthlyLessons = [];
        students.forEach(student => {
            student.lessons.forEach(lesson => {
                const d = new Date(lesson.date);
                if (d.getFullYear() === parseInt(year) && (d.getMonth() + 1) === parseInt(month)) {
                    monthlyLessons.push({
                        ...lesson,
                        studentName: student.name
                    });
                }
            });
        });

        if (monthlyLessons.length === 0) {
            alert("Brak lekcji w wybranym miesiącu.");
            return;
        }

        // Font Loading (Reuse logic if possible, but duplicating for safety in this scope)
        const fontUrl = '/fonts/Amiri-Regular.ttf';
        const fontName = 'Amiri';

        try {
            const response = await fetch(fontUrl);
            if (!response.ok) throw new Error('Nie udało się pobrać czcionki');
            const fontBlob = await response.blob();
            const reader = new FileReader();

            await new Promise((resolve) => {
                reader.onloadend = () => {
                    const base64data = reader.result.split(',')[1];
                    doc.addFileToVFS('Amiri-Regular.ttf', base64data);
                    doc.addFont('Amiri-Regular.ttf', fontName, 'normal');
                    doc.setFont(fontName);
                    resolve();
                };
                reader.readAsDataURL(fontBlob);
            });
        } catch (fontError) {
            console.warn("Falling back to standard font");
        }

        const primaryColor = [14, 165, 233];
        const textColor = [31, 41, 55];

        // Header
        doc.setFontSize(22);
        doc.setFontSize(22);
        doc.setTextColor(...primaryColor);
        doc.text(`${tutorName || 'TutorFlow'} - Raport Miesięczny`, 14, 20);

        const monthName = new Date(year, month - 1).toLocaleString('pl-PL', { month: 'long', year: 'numeric' });

        doc.setFontSize(16);
        doc.setTextColor(...textColor);
        doc.text(`Okres: ${monthName.charAt(0).toUpperCase() + monthName.slice(1)}`, 14, 32);

        // Stats
        let totalEarnings = 0;
        let totalHours = 0;
        let totalPaid = 0;

        monthlyLessons.forEach(l => {
            totalEarnings += (l.price || 0);
            totalHours += (l.duration || 0);
            if (l.isPaid) totalPaid += (l.price || 0);
        });

        doc.setFontSize(10);
        doc.text(`Łączny dochód: ${totalEarnings} PLN`, 14, 42);
        doc.text(`Wypłacono: ${totalPaid} PLN`, 14, 48);
        doc.text(`Liczba godzin: ${parseFloat(totalHours.toFixed(2))}`, 14, 54);
        doc.text(`Liczba lekcji: ${monthlyLessons.length}`, 14, 60);

        // Table
        const tableColumn = ["Data", "Uczeń", "Temat", "Czas", "Cena", "Status"];
        const tableRows = monthlyLessons
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map(l => {
                const hours = l.duration || 0;
                const timeStr = Number.isInteger(hours) ? (hours === 1 ? '1 godzina' : `${hours} godz.`) : `${parseFloat(hours.toFixed(2))} godz.`;

                return [
                    new Date(l.date).toLocaleDateString('pl-PL'),
                    l.studentName,
                    l.title || l.topic || 'Korepetycje',
                    timeStr,
                    `${l.price || 0} PLN`,
                    l.isPaid ? "Opłacona" : "Nieopłacona"
                ];
            });

        autoTable(doc, {
            startY: 70,
            head: [tableColumn],
            body: tableRows,
            theme: 'grid',
            styles: { font: fontName, fontSize: 9 },
            headStyles: { fillColor: primaryColor, textColor: 255, font: fontName }
        });

        doc.save(`Raport_Miesiac_${year}_${String(month).padStart(2, '0')}.pdf`);

    } catch (error) {
        console.error("Monthly Report Error:", error);
        alert("Błąd generowania raportu: " + error.message);
    }
};
