/**
 * APP.JS
 * * Controlador principal de la aplicación.
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- Inicializadores Globales (se ejecutan en todas las páginas) ---
    
    if (window.UI) {
        // window.UI.initTheme(); // <--- ELIMINADO
        window.UI.initMobileNav();
        window.UI.initModal();
    }

    if (window.Data) {
        window.Data.initGlobalSearch();
        window.Data.initFavorites();
    }

    // --- Inicializadores Específicos de Página ---
    const bodyId = document.body.id;

    switch (bodyId) {
        case 'page-home':
            if (window.Data) {
                window.Data.loadOverviewUpdates();
            }
            break;

        case 'page-list':
            if (window.Data) {
                window.Data.initListPage();
                window.Data.initFilters();
            }
            break;

        case 'page-map':
            if (window.Map) {
                window.Map.init();
            }
            break;

        case 'page-admin':
            if (window.Admin) {
                window.Admin.init();
            }
            break;
            
        default:
            console.log('Página desconocida o sin scripts específicos.');
    }
});