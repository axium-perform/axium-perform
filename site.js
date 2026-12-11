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

  /* Calendrier Cal.com, chargé quand la section approche.
     Le script de Cal.com exige son « chargeur » officiel : une fonction
     window.Cal qui met les instructions en file d'attente AVANT que le
     script n'arrive. Sans elle, le script s'arrête net au chargement
     (« Cal is not defined ») et le calendrier ne s'affiche jamais.
     Le panneau de repli (lien direct, téléphone, WhatsApp) reste visible
     tant que le calendrier n'est pas prêt. */
  var widget = document.getElementById('cal-widget');
  if (widget) {
    var repli = document.getElementById('cal-repli');
    var etat = document.getElementById('cal-etat');
    var pret = false;
    var montrer = function () {
      if (pret) return;
      pret = true;
      if (repli) repli.classList.add('fini');
    };
    var echec = function (texte) {
      if (pret) return;
      if (etat) etat.textContent = texte || 'Le calendrier met du temps à s’afficher. Ouvrez-le dans un nouvel onglet, ou réservez par téléphone au 078 731 07 32 ou sur WhatsApp.';
    };
    var charger = function () {
      /* Chargeur officiel de Cal.com (embed-snippet), avec en plus une
         alerte si le script ne peut pas être téléchargé. */
      (function (C, A, L) {
        var p = function (a, ar) { a.q.push(ar); };
        var d = C.document;
        C.Cal = C.Cal || function () {
          var cal = C.Cal, ar = arguments;
          if (!cal.loaded) {
            cal.ns = {}; cal.q = cal.q || [];
            var s = d.createElement('script');
            s.src = A; s.async = true;
            s.onerror = function () { echec(); };
            d.head.appendChild(s);
            cal.loaded = true;
          }
          if (ar[0] === L) {
            var api = function () { p(api, arguments); };
            var ns = ar[1];
            api.q = api.q || [];
            if (typeof ns === 'string') {
              cal.ns[ns] = cal.ns[ns] || api;
              p(cal.ns[ns], ar);
              p(cal, ['initNamespace', ns]);
            } else {
              p(cal, ar);
            }
            return;
          }
          p(cal, ar);
        };
      })(window, 'https://app.cal.com/embed/embed.js', 'init');

      var Cal = window.Cal;
      Cal('init', { origin: 'https://cal.com' });
      Cal('inline', {
        elementOrSelector: '#cal-widget',
        calLink: widget.dataset.cal,
        config: { layout: 'month_view', theme: 'light' }
      });
      Cal('ui', {
        theme: 'light',
        layout: 'month_view',
        hideEventTypeDetails: false,
        cssVarsPerTheme: { light: { 'cal-brand': '#000000' }, dark: { 'cal-brand': '#ffffff' } }
      });
      Cal('on', { action: 'linkReady', callback: montrer });
      Cal('on', {
        action: 'linkFailed',
        callback: function () {
          pret = false;
          if (repli) repli.classList.remove('fini');
          echec('Le calendrier n’a pas pu s’afficher. Ouvrez-le dans un nouvel onglet, ou réservez par téléphone au 078 731 07 32 ou sur WhatsApp.');
        }
      });

      /* Filet : si l'évènement « prêt » n'arrive pas, on montre quand même
         le calendrier dès que sa page a fini de charger. */
      var guet = new MutationObserver(function () {
        var iframe = widget.querySelector('iframe');
        if (!iframe) return;
        guet.disconnect();
        iframe.addEventListener('load', function () { setTimeout(montrer, 1500); });
      });
      guet.observe(widget, { childList: true, subtree: true });
      setTimeout(function () { echec(); }, 15000);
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
