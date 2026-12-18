/* Tema seçimi sayfa çizilmeden önce uygulanır ki açılışta renk sıçraması olmasın.
   Bu yüzden <head> içinde, "defer" olmadan yüklenir. */
(function temayiUygula() {
  let tema = null;
  try {
    tema = localStorage.getItem('rize-tema');
  } catch (hata) {
    /* Gizli pencerede localStorage kapalı olabilir; o zaman sistem tercihi kullanılır. */
  }
  if (tema !== 'acik' && tema !== 'koyu') {
    tema = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'koyu' : 'acik';
  }
  document.documentElement.dataset.tema = tema;
})();
