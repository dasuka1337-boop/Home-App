/* Konfiguration der Wohnungssteuerung.
   mode: 'mock' = Demo ohne echte Geräte (Standard)
         'http' = echte Steuerung über ein Backend (baseUrl)
   Beispiel für später:
   window.HOME_CONFIG = { mode: 'http', baseUrl: 'https://meine-wohnung.example/api', token: '...' }; */
window.HOME_CONFIG = { mode: 'mock' };
