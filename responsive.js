// Gestion du menu hamburger pour mobile
document.addEventListener('DOMContentLoaded', function() {
  const sidebar = document.querySelector('.sidebar');
  const mainNav = document.querySelector('#main-nav');
  
  // Créer le bouton hamburger s'il n'existe pas
  let hamburger = document.querySelector('.hamburger-toggle');
  if (!hamburger && sidebar) {
    hamburger = document.createElement('button');
    hamburger.className = 'hamburger-toggle';
    hamburger.innerHTML = '☰';
    hamburger.type = 'button';
    sidebar.insertBefore(hamburger, mainNav);
  }
  
  // Ajouter l'événement au hamburger
  if (hamburger) {
    hamburger.addEventListener('click', function() {
      sidebar.classList.toggle('mobile-open');
    });
  }
  
  // Fermer le menu quand on clique sur un bouton de navigation
  if (mainNav) {
    const navButtons = mainNav.querySelectorAll('button[data-tab]');
    navButtons.forEach(btn => {
      btn.addEventListener('click', function() {
        sidebar.classList.remove('mobile-open');
      });
    });
  }
  
  // Fermer le menu quand la taille de l'écran change
  window.addEventListener('resize', function() {
    if (window.innerWidth > 768) {
      sidebar.classList.remove('mobile-open');
    }
  });
});
