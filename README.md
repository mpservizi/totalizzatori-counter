# Gestione Contatori Offlaga 🚗⛽

Applicazione web mobile-first per la gestione dei contatori carburante e la chiusura giornata presso stazioni di rifornimento.

## 🎯 Caratteristiche

- **Inserimento Totalizzatori**: Gestione di 8 pompe carburante (2 SSP, 4 Gasolio, 2 GPL)
- **Calcolo Automatico**: Erogazione litri e importi calcolati in tempo reale basati su prezzi × volume
- **Chiusura Giornata**: Riconciliazione cassa con metodi di pagamento (carte, conto locale, BNA, contanti)
- **Calcolatrice**: Sommatore di voci libere per riepiloghi e correzioni
- **Offline-First**: Funziona completamente senza internet dopo il primo caricamento
- **Login semplice**: Accesso con password salvato sul dispositivo
- **Logout**: Pulsante per terminare l'accesso e tornare alla schermata di login
- **Responsive**: Design mobile-friendly per l'uso da smartphone in stazione
- **Persistenza Dati**: Tutti i dati salvati automaticamente in localStorage

## 🚀 Accesso Online

L'app è pubblicata su GitHub Pages ed è accessibile direttamente da browser:

```
https://[username].github.io/totalizzatori-counter/
```

### Per pubblicare su GitHub Pages:

1. Crea un repository pubblico su GitHub
2. Carica tutti i file del progetto
3. Va in Settings → Pages → Branch: `main`, Folder: `/root`
4. Salva e accedi al link fornito da GitHub

## 📱 Uso Offline

### Prima visita (con internet):

- L'app scarica tutti i file necessari
- Il browser memorizza l'app nella cache locale
- Ci verrà chiesto se installare come app nativa

### Visite successive:

- **Con internet**: Usa la cache locale, più veloce
- **Senza internet**: Funziona completamente offline
- Tutti i dati rimangono sincronizzati in localStorage

### Installa come app (da telefono):

1. Apri l'app nel browser e accedi con la password
2. Menu browser → "Aggiungi a schermo iniziale"
3. L'app si apre a schermo intero dall'icona, senza barra degli indirizzi

## 📋 Pagine e Funzionalità

### 1. **Accesso** (`index.html`)

- Richiede la password prima di aprire i totalizzatori
- L'accesso viene ricordato sul dispositivo

### 2. **Totalizzatori** (`totalizzatori.html`)

- Inserimento prezzi al litro per 3 carburanti (SSP, Gasolio, GPL)
- Tabella con 8 pompe: contatori prima/dopo, calcolo litri automatico
- Riepilogo per tipo carburante: totale litri e importo
- Pulsante di reset ("Azzera tutto") per iniziare nuova giornata
- Salvataggio automatico in localStorage

### 3. **Chiusura Giornata** (`chiusura.html`)

- Importa automaticamente litri, prezzo e importo per ciascun carburante
- Permette di modificare litri e prezzo; importi e totale giornata si aggiornano automaticamente
- Mostra il totale giornata senza sommare i litri dei diversi carburanti
- Sezione **Digital Payments** con carte e carte locali, separate per pagamenti interni ed esterni e con totale
- Sezione **Cash Payments** con Self-service Opt 1 e Opt 2, Operator cash 1 e 2, monete in entrata e in uscita, con totale
- Sezione **Payments while closed** con BNA 1 e 2, totale BNA e totale contanti giornata
- Controllo automatico: totale carburanti - totale pagamenti digitali - totale pagamenti cash (esclusi i BNA)
- Formule visibili per verificare i totali e la riconciliazione

### 4. **Report giornaliero** (`report.html`)

- Riepilogo compatto dei totali carburanti, pagamenti digitali e cash
- Dettaglio carburanti, carte, contanti operatore, self-service e BNA
- Risultato del controllo pagamenti, pronto per uno screenshot o la stampa

### 5. **Calcolatrice** (`calcolatrice.html`)

- Sommatore di voci libere
- Inserisci importo e premi Invio
- Il totale è sempre visibile in alto (no scroll)
- Supporta numeri negativi per correzioni
- Pulsante per rimuovere singole voci
- Reset lista per cancellare tutto

## 💾 Gestione Dati

Tutti i dati sono salvati nel browser tramite `localStorage`:

- **PRICE_STORAGE_KEY**: Prezzi al litro (SSP, Gasolio, GPL)
- **DAILY_TOTALS_KEY**: Totalizzatori della giornata (litri, prezzi e importi per carburante e totale giornata)
- **CLOSING_PAYMENTS_KEY**: Metodi di pagamento digitali (carte, carte locali)
- **CLOSING_EXTRA_KEY**: Pagamenti cash, prelievi BNA e contanti operatore
- **CLOSING_PRODUCT_TOTALS_KEY**: Valori modificabili per carburante nella chiusura
- **CALCULATOR_STORAGE_KEY**: Voci della calcolatrice

### Backup/Ripristino:

Per fare backup dei dati, apri la console browser (F12) e esegui:

```javascript
localStorage;
```

Copia il contenuto per backup locale.

## 📁 Struttura File

```
totalizzatori_counter/
├── index.html              # Menu principale
├── totalizzatori.html      # Pagina totalizzatori
├── chiusura.html           # Pagina chiusura giornata
├── report.html             # Report compatto della giornata
├── calcolatrice.html       # Pagina calcolatrice
├── script.js               # Logica totalizzatori
├── chiusura.js             # Logica chiusura giornata
├── report.js               # Logica report giornaliero
├── calcolatrice.js         # Logica calcolatrice
├── styles.css              # Stile unico per tutte le pagine
├── service-worker.js       # Service Worker per offline
├── manifest.json           # Configurazione PWA
├── favicon.svg             # Icona app
└── README.md               # Questo file
```

## 🛠️ Tecnologie Utilizzate

- **HTML5**: Struttura semantica
- **CSS3**: Responsive design con CSS Grid e Flexbox, breakpoint a 860px
- **JavaScript (ES6+)**: Logica pura senza framework
- **localStorage API**: Persistenza dati lato client
- **Service Worker**: Caching offline
- **PWA (Progressive Web App)**: Installabilità da browser

## 📦 Installazione Locale

1. Clona o scarica il repository
2. Apri `index.html` nel browser
3. L'app funziona immediatamente (no server richiesto)

Per testare il service worker localmente, usa un piccolo server HTTP:

```bash
# Python 3
python -m http.server 8000

# Node.js (con http-server)
npx http-server
```

Poi accedi a `http://localhost:8000`

## 🌐 Browser Supportati

- ✅ Chrome/Chromium 90+
- ✅ Firefox 88+
- ✅ Safari 14+ (iOS e macOS)
- ✅ Edge 90+
- ✅ Tutti i browser mobile moderni

## ⚙️ Configurazione PWA

L'app è configurata come Progressive Web App:

- **Nome**: Gestione Contatori Offlaga
- **Short Name**: Contatori
- **Display**: Fullscreen (senza barra degli indirizzi)
- **Theme Color**: Teal (#006d77)
- **Icon**: favicon.svg

## 🔒 Privacy e Sicurezza

- ✅ Nessun dato inviato a server (tutto locale nel browser)
- ✅ Nessun tracking o cookie di terze parti
- ✅ Dati residenti solo nel dispositivo (localStorage)
- ⚠️ La password è verificata nel frontend e non offre protezione reale: è visibile nel codice scaricato dal browser. Per proteggere i dati serve un'autenticazione lato server.

## 📝 Note Operative

### Rollover Contatori

Se un contatore supera 10.000.000 (10M), l'app rileva automaticamente il rollover e aggiunge i litri correttamente.

### Formato Numeri

- **Prezzi e importi**: Usa virgola come separatore decimale (es. `1,859`)
- **Contatori**: Numeri interi (es. `0123456`)
- **Calcolatrice**: Supporta sia numeri positivi che negativi

### Salvataggio Dati

I dati vengono salvati automaticamente:

- **Durante l'inserimento**: Al cambio campo
- **Pulsante "Salva dati"**: Conferma esplicita
- **Chiudere la pagina**: I dati rimangono in localStorage

### Reset Totale

Il pulsante "Azzera tutto" (rosso) cancella:

- Tutti i totalizzatori
- I prezzi impostati
- I dati di chiusura giornata
- **Attenzione**: Azione irreversibile

## 🐛 Troubleshooting

### L'app non salva i dati

- Verifica che localStorage sia abilitato nel browser
- Prova in modalità non-privata/incognito

### Offline non funziona

- Ricarica l'app una volta con internet per caricare il service worker
- Aspetta 2-3 secondi dopo il caricamento iniziale
- Verifica la console (F12) per messaggi di errore

### L'icona/favicon non appare

- Svuota cache browser (Ctrl+Shift+Del)
- Ricarica la pagina completamente (Ctrl+Shift+R)

## 📞 Supporto

Per segnalare bug o suggerimenti, apri un issue nel repository GitHub.

---

**Versione**: 1.0  
**Linguaggio**: Italiano  
**Ultimo aggiornamento**: Maggio 2026
