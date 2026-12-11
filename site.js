/* Axium.Perform — script commun à toutes les pages. Sans lui, tout reste
   lisible et cliquable : il ne fait qu'ajouter du confort. */
(function () {
  'use strict';

  var root = document.documentElement;

  /* Année du pied de page */
  var annee = document.getElementById('annee');
  if (annee) annee.textContent = new Date().getFullYear();

  /* Un filet sous l'en-tête dès qu'on quitte le haut de page */
  var attente = false;
  function surDefilement() {
    root.classList.toggle('defile', window.scrollY > 8);
    attente = false;
  }
  window.addEventListener('scroll', function () {
    if (!attente) { attente = true; requestAnimationFrame(surDefilement); }
  }, { passive: true });
  surDefilement();

  /* Accueil : la grande signature fait office de logo. Celui de l'en-tête
     n'apparaît qu'une fois qu'elle est sortie de l'écran. */
  var signature = document.querySelector('.hero .signature');
  if (signature && 'IntersectionObserver' in window) {
    var hauteurEntete = function () {
      var e = document.querySelector('.entete');
      return e ? e.offsetHeight : 64;
    };
    root.classList.add('logo-en-attente');
    new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) { root.classList.toggle('logo-en-attente', e.isIntersecting); });
    }, { rootMargin: '-' + hauteurEntete() + 'px 0px 0px 0px' }).observe(signature);
  }
  /* Filet de sécurité : l'animation d'écriture est retirée après coup,
     pour qu'aucun navigateur ne puisse laisser la signature invisible. */
  if (signature) setTimeout(function () { signature.classList.remove('ecrit'); }, 4200);

  /* Menu mobile */
  var bouton = document.querySelector('.menu-bouton');
  var menu = document.getElementById('menu-mobile');
  function fermer() {
    document.body.classList.remove('menu-ouvert');
    if (bouton) {
      bouton.setAttribute('aria-expanded', 'false');
      bouton.setAttribute('aria-label', 'Ouvrir le menu');
    }
  }
  if (bouton && menu) {
    bouton.addEventListener('click', function () {
      var ouvert = document.body.classList.toggle('menu-ouvert');
      bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      bouton.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', fermer); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 960) fermer(); });
  }

  /* Questions : une seule réponse ouverte à la fois, par liste */
  document.querySelectorAll('.faq').forEach(function (liste) {
    var items = liste.querySelectorAll('details');
    items.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) items.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  });

  /* Copier l'adresse e-mail. Le presse-papiers moderne exige https ; à
     défaut, on passe par une sélection. Si l'autorisation est refusée en
     silence, un délai tranche. L'adresse reste de toute façon affichée. */
  document.querySelectorAll('[data-copie]').forEach(function (b) {
    var libelle = b.textContent;
    function repondre(ok) {
      if (b.dataset.fait) return;
      b.dataset.fait = '1';
      b.textContent = ok ? 'Copié' : 'À recopier';
      setTimeout(function () { b.textContent = libelle; delete b.dataset.fait; }, 2000);
    }
    function parSelection(texte) {
      var z = document.createElement('textarea');
      z.value = texte; z.setAttribute('readonly', '');
      z.style.cssText = 'position:fixed;top:-100px;opacity:0';
      document.body.appendChild(z); z.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      z.remove();
      return ok;
    }
    b.addEventListener('click', function () {
      var texte = b.dataset.copie;
      if (window.isSecureContext && navigator.clipboard) {
        navigator.clipboard.writeText(texte)
          .then(function () { repondre(true); })
          .catch(function () { repondre(parSelection(texte)); });
        setTimeout(function () { repondre(false); }, 1200);
      } else {
        repondre(parSelection(texte));
      }
    });
  });

  /* Calendrier Cal.com : chargé quand la section approche, avec un repli
     (lien direct, téléphone, WhatsApp) si le service ne répond pas. */
  var widget = document.getElementById('cal-widget');
  if (widget) {
    var repli = document.getElementById('cal-repli');
    var etat = document.getElementById('cal-etat');
    var vu = new MutationObserver(function () {
      if (widget.querySelector('iframe')) {
        vu.disconnect();
        setTimeout(function () { if (repli) repli.classList.add('fini'); }, 500);
      }
    });
    vu.observe(widget, { childList: true, subtree: true });

    var echec = function () {
      if (widget.querySelector('iframe')) return;
      if (etat) etat.textContent = 'Le calendrier ne répond pas pour le moment. Réservez par téléphone au 078 731 07 32, sur WhatsApp, ou ouvrez-le dans un nouvel onglet.';
    };
    var charger = function () {
      var s = document.createElement('script');
      s.src = 'https://app.cal.com/embed/embed.js';
      s.async = true;
      s.onload = function () {
        if (!window.Cal) { echec(); return; }
        try {
          window.Cal('init', { origin: 'https://cal.com' });
          window.Cal('inline', { elementOrSelector: '#cal-widget', calLink: widget.dataset.cal });
          window.Cal('ui', { theme: 'light', hideEventTypeDetails: false });
        } catch (e) { echec(); }
      };
      s.onerror = echec;
      document.head.appendChild(s);
      setTimeout(echec, 12000);
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); charger(); }
      }, { rootMargin: '800px 0px' });
      io.observe(widget);
    } else {
      charger();
    }
  }
})();
