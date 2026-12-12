/* Konfiguration der Wohnungssteuerung.
   mode: 'mock' = Demo ohne echte Geräte (Standard)
         'http' = echte Steuerung über ein Backend (baseUrl)
   Beispiel für später:
   window.HOME_CONFIG = { mode: 'http', baseUrl: 'https://meine-wohnung.example/api', token: '...' }; */
window.HOME_CONFIG = { mode: 'mock' };

/* Gemeinsame Daten (Synchronisierung). Leer = nur lokal auf dem Gerät.
   firebaseUrl: Adresse der Firebase Realtime Database, z. B.
   'https://forest-wohnung-default-rtdb.europe-west1.firebasedatabase.app' */
window.HOME_CONFIG.sync = { firebaseUrl: 'https://home-app-6c578-default-rtdb.europe-west1.firebasedatabase.app' };

/* Push-Erinnerungen (Web Push). Öffentlicher Schlüssel – der private liegt als
   GitHub-Secret VAPID_PRIVATE_KEY und wird nur von .github/workflows/reminders.yml genutzt. */
window.HOME_CONFIG.push = {
  vapidPublicKey: 'BNyxYfM3iJQnMxawtFvN_hwm-ragxoaZC3QryCodYZDQygxYU7Wba6aW8gSAj73CVQ_N5gqVyHzNbsYns58adqk',
};
