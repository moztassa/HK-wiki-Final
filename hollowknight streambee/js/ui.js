/**
 * UI.JS (Versión 3 - Modo Claro ELIMINADO)
 * * Maneja todas las interacciones de la Interfaz de Usuario.
 * - Navegación Móvil (Hamburger)
 * - Modal Global (para Búsqueda y Detalles)
 */

(function(window) {
    'use strict';

    /**
     * 2. NAVEGACIÓN MÓVIL (HAMBURGER)
     */
    function initMobileNav() {
        const navToggle = document.querySelector('.nav-toggle');
        const navMenu = document.querySelector('.nav-menu');

        if (!navToggle || !navMenu) return;

        navToggle.addEventListener('click', () => {
            const isVisible = navMenu.getAttribute('data-visible') === 'true';
            
            if (isVisible) {
                // Ocultar menú
                navMenu.setAttribute('data-visible', 'false');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.setAttribute('aria-label', 'Abrir menú');
            } else {
                // Mostrar menú
                navMenu.setAttribute('data-visible', 'true');
                navToggle.setAttribute('aria-expanded', 'true');
                navToggle.setAttribute('aria-label', 'Cerrar menú');
            }
        });
    }

    /**
     * 3. MANEJO DEL MODAL GLOBAL
     */
    const modal = {
        overlay: null,
        content: null,
        title: null,
        body: null,
        closeBtn: null,
        lastFocusedElement: null
    };

    function initModal() {
        modal.overlay = document.getElementById('global-modal');
        if (!modal.overlay) return;

        modal.content = modal.overlay.querySelector('.modal-content');
        modal.title = modal.overlay.querySelector('#modal-title');
        modal.body = modal.overlay.querySelector('#modal-body-content');
        modal.closeBtn = modal.overlay.querySelector('#modal-close-btn');

        // Cerrar al hacer clic en el overlay
        modal.overlay.addEventListener('click', (e) => {
            if (e.target === modal.overlay) {
                closeModal();
            }
        });

        // Cerrar con el botón
        modal.closeBtn.addEventListener('click', closeModal);

        // Cerrar con la tecla Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.overlay.classList.contains('hidden')) {
                closeModal();
            }
        });
    }

    function openModal(title, contentHTML) {
        if (!modal.overlay) {
            console.error('Modal no inicializado.');
            return;
        }

        modal.lastFocusedElement = document.activeElement;
        modal.title.textContent = title;
        modal.body.innerHTML = '';
        
        if (contentHTML instanceof Node) {
            modal.body.appendChild(contentHTML);
        } else {
            modal.body.innerHTML = contentHTML;
        }

        modal.overlay.classList.remove('hidden');
        modal.overlay.setAttribute('aria-hidden', 'false');
        modal.closeBtn.focus();
    }

    function closeModal() {
        if (!modal.overlay) return;

        modal.overlay.classList.add('hidden');
        modal.overlay.setAttribute('aria-hidden', 'true');
        modal.body.innerHTML = '';
        
        if (modal.lastFocusedElement) {
            modal.lastFocusedElement.focus();
        }
    }

    // Exponer las funciones públicas al objeto global 'window.UI'
    window.UI = {
        // initTheme, // <--- ELIMINADO
        initMobileNav,
        initModal,
        openModal,
        closeModal
    };

})(window);