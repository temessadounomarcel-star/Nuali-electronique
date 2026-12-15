// Applique le thème mémorisé (ou celui du système) avant le premier rendu. Fichier externe : compatible CSP stricte.
try {
  var t = JSON.parse(localStorage.getItem('nuali-theme') || '{}').state;
  var theme = t && (t.theme === 'light' || t.theme === 'dark') ? t.theme : 'light';
  document.documentElement.dataset.theme = theme;
} catch (e) {
  document.documentElement.dataset.theme = 'light';
}
