# TutorFlow 🎓

**TutorFlow** to nowoczesna, profesjonalna aplikacja webowa do zarządzania korepetycjami, śledzenia płatności oraz generowania raportów. Zaprojektowana z myślą o estetyce (Dark Mode, Glassmorphism) i funkcjonalności, pomaga utrzymać porządek w finansach i harmonogramie.

![TutorFlow Dashboard](https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=1000&ixlib=rb-4.0.3)
*(Miejsce na zrzut ekranu aplikacji)*

## ✨ Kluczowe Funkcje

### 🎓 Panel Ucznia (Nowość!)
-   **Przyjazne Linki**: Nowy format linków `twoja-apka.pl/Imie-Nazwisko/ID`, który wygląda profesjonalnie i buduje zaufanie.
-   **Licznik Do Egzaminu**: Motywujący licznik dni pozostałych do egzaminu (np. matury, egzaminu zawodowego).
-   **Transparentność Finansowa**: Uczeń widzi tylko *rzeczywiste* zaległości (przyszłe lekcje nie są wliczane do długu).
-   **Zadania Domowe**: Podgląd aktualnych zadań domowych bezpośrednio w panelu.
-   **Pobieranie Raportów**: Uczeń może samodzielnie pobrać raport PDF ze swoimi postępami.

### 👥 Zarządzanie Uczniami
-   **Baza uczniów**: Łatwe dodawanie, edytowanie i usuwanie uczniów.
-   **Egzaminy i Cele**: Możliwość ustawienia daty egzaminu i kwalifikacji dla każdego ucznia.
-   **Inteligentne Filtrowanie**: Opcja "Pokaż tylko nieopłaconych" ignoruje przyszłe lekcje, skupiając się na realnych długach.
-   **Szczegółowe Informacje**: Notatki, stawki godzinowe, harmonogram zajęć, numer telefonu.

### 📅 Śledzenie Lekcji i Płatności
-   **Precyzyjny Czas**: Rejestrowanie daty oraz **godziny** rozpoczęcia zajęć.
-   **Edycja Historii**: Możliwość usuwania błędnie wprowadzonych lekcji z historii (z potwierdzeniem).
-   **Status Płatności**: Oznaczanie lekcji jako "Opłacone" lub "Nieopłacone" jednym kliknięciem.
-   **Wizualne Wskaźniki**: Czerwone/zielone odznaki informujące o zaległościach.

### ⚙️ Personalizacja (Nowość!)
-   **Profil Korepetytora**: Możliwość ustawienia własnego Imienia i Nazwiska.
-   **Branding w Raportach**: Twoje dane pojawiają się automatycznie w nagłówkach generowanych plików PDF.
-   **Dynamiczny Nagłówek**: Aplikacja wita Cię Twoim imieniem.

### 📊 Statystyki i Finanse (Dashboard)
-   **Podsumowanie Globalne**: Kafelki z liczbą aktywnych uczniów, godzinami tygodniowo oraz łączną kwotą do zapłaty.
-   **Wykresy Dochodów**: Wizualne paski postępu pokazujące zarobki w poszczególnych miesiącach.
-   **Interaktywny Interfejs**: Możliwość ukrywania/pokazywania sekcji statystyk dla zachowania czystości widoku.

### 📄 Raportowanie PDF
-   **Raporty Indywidualne**: Generowanie historii lekcji dla konkretnego ucznia (wszystkie lub wybrane).
-   **Raporty Miesięczne (Globalne)**: Jednym kliknięciem pobierz zestawienie wszystkich lekcji ze wszystkich uczniów dla danego miesiąca.
-   **Profesjonalny Wygląd**: Raporty zawierają Twoje dane, podsumowanie finansowe oraz czytelną tabelę.
-   **Obsługa Polskich Znaków**: Pełne wsparcie dla fontów (Amiri) i polskich liter (ą, ę, ć...).

## 🛠️ Technologie

Aplikacja została zbudowana przy użyciu nowoczesnego stacku technologicznego:
-   **React** - Biblioteka interfejsu użytkownika.
-   **Vite** - Szybki build tool.
-   **Firebase** - Baza danych czasu rzeczywistego (Firestore) i uwierzytelnianie.
-   **Tailwind CSS / Custom CSS** - Nowoczesne style, Glassmorphism, animacje.
-   **Lucide React** - Nowoczesne ikony.
-   **jsPDF & jsPDF-AutoTable** - Generowanie dokumentów PDF.

## 🚀 Instalacja i Uruchomienie

1.  **Sklonuj repozytorium** (lub pobierz pliki):
    ```bash
    git clone https://github.com/twoj-nick/tutorflow.git
    cd tutorflow
    ```

2.  **Zainstaluj zależności**:
    ```bash
    npm install
    ```

3.  **Skonfiguruj Firebase**:
    -   Utwórz projekt w Firebase Console.
    -   Skopiuj dane konfiguracyjne do pliku `.env` (wzorując się na `.env.example`).

4.  **Uruchom serwer deweloperski**:
    ```bash
    npm run dev
    ```

5.  Otwórz przeglądarkę pod adresem `http://localhost:5173`.

## 🎨 Design System

Aplikacja wykorzystuje paletę "Premium Dark":
-   **Tło**: Głęboki granat (`Slate 950`) z subtelnymi gradientami.
-   **Karty**: Efekt szkła (Blur + Transparency).
-   **Akcenty**: Błękit (`Sky 500`) i Szmaragd (`Emerald 400`).
-   **Font**: `Outfit` (Google Fonts).

---

© 2026 TutorFlow. Created by Wikamp AI.
