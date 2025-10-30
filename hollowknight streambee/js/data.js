/**
 * DATA.JS (Versión 2)
 * * Maneja la carga, renderizado y filtrado de datos.
 * - Carga de JSONs (fetch) y creación de una base de datos central.
 * - Renderizado de tarjetas (Cards)
 * - Renderizado de detalles (Modal)
 * - Búsqueda Global (más robusta)
 * - Filtros de página
 * - Sistema de Favoritos (localStorage)
 */

(function(window) {
    'useSctrict';

    // --- Estado del Módulo ---
    let pageData = []; // Datos para la página de lista actual
    let wikiDatabase = null; // Base de datos completa (todos los JSONs cargados)
    let favorites = new Set();
    const favoritesStorageKey = 'hk-wiki-favorites';
    const allDataFilesKey = 'allDataFiles';

    // --- Plantillas HTML ---
    let cardTemplate = null;
    let detailTemplate = null;
    
    // --- URLs de Datos ---
    let dataFileUrls = [];

    /**
     * INICIALIZACIÓN
     */
    function initFavorites() {
        const savedFavorites = localStorage.getItem(favoritesStorageKey);
        if (savedFavorites) {
            favorites = new Set(JSON.parse(savedFavorites));
        }
        cardTemplate = document.getElementById('card-template');
        detailTemplate = document.getElementById('detail-template');
    }

    async function loadOverviewUpdates() {
        const listElement = document.getElementById('updates-list');
        const overviewUrl = adjustPath('data/overview.json');

        const data = await fetchData(overviewUrl);
        if (!data) return;
        
        // Guardar la lista de archivos para la búsqueda global
        if (data[allDataFilesKey]) {
            dataFileUrls = data[allDataFilesKey].map(url => adjustPath(url));
        }
        
        // Renderizar actualizaciones
        if (listElement && data.updates) {
            listElement.innerHTML = data.updates
                .map(update => `
                    <li>
                        <span class="update-date">${update.date}</span>
                        <span class="update-entry">${update.entry}</span>
                    </li>
                `)
                .join('');
        }
    }

    async function initListPage() {
        const grid = document.getElementById('content-grid');
        if (!grid) return;

        const dataSource = grid.dataset.source;
        if (!dataSource) {
            grid.innerHTML = '<p>Error: No se especificó un origen de datos (data-source).</p>';
            return;
        }

        pageData = await fetchData(dataSource);
        if (pageData.length > 0) {
            renderCards(pageData);
            initFilters(pageData);
        } else {
            grid.innerHTML = '<p>No se encontraron entradas.</p>';
        }
    }


    /**
     * 1. MANEJO DE DATOS (FETCH Y BASE DE DATOS)
     */
    async function fetchData(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`No se pudo cargar el archivo de datos (${url}):`, error);
            return null;
        }
    }

    /**
     * Carga todos los JSONs definidos en 'overview.json' en la variable 'wikiDatabase'.
     * Solo se ejecuta una vez.
     */
    async function loadDatabase() {
        if (wikiDatabase) {
            return wikiDatabase; // Ya está cargada
        }
        
        // Si dataFileUrls está vacío, cargarlo primero
        if (dataFileUrls.length === 0) {
            await loadOverviewUpdates();
        }

        if (dataFileUrls.length === 0) {
            console.error('No se pudieron encontrar los archivos de datos en overview.json');
            return null;
        }

        const allDataPromises = dataFileUrls.map(url => fetchData(url));
        const allDataSets = await Promise.all(allDataPromises);
        
        wikiDatabase = {};
        
        allDataSets.forEach((dataSet, index) => {
            if (dataSet && Array.isArray(dataSet)) {
                // Guardar cada item en la base de datos, indexado por ID
                dataSet.forEach(item => {
                    // Añadir una pista sobre de qué archivo vino (útil para depurar)
                    item._dataSource = dataFileUrls[index];
                    wikiDatabase[item.id] = item;
                });
            }
        });
        
        console.log('Base de datos de la Wiki cargada.', wikiDatabase);
        return wikiDatabase;
    }
    
    /**
     * Busca un item por su ID en toda la base de datos.
     * Carga la BD si es necesario.
     */
    async function getItemById(id) {
        const db = await loadDatabase();
        if (db && db[id]) {
            return db[id];
        } else {
            console.warn(`No se pudo encontrar el item con ID: ${id} en la base de datos.`);
            return null;
        }
    }


    /**
     * 2. RENDERIZADO (TARJETAS Y DETALLES)
     */
    function renderCards(dataArray, containerId = 'content-grid') {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = '';
        
        if (!cardTemplate) {
            console.error('No se encontró la plantilla de tarjeta (#card-template).');
            return;
        }

        if (dataArray.length === 0) {
            container.innerHTML = '<p>No se encontraron resultados.</p>';
            return;
        }

        dataArray.forEach(item => {
            const card = cardTemplate.content.cloneNode(true).firstElementChild;
            
            card.dataset.cardId = item.id;
            card.querySelector('.card-title').textContent = item.name;
            card.querySelector('.card-short-desc').textContent = item.short;
            
            const imgEl = card.querySelector('.card-image-placeholder');
            let imagePath = adjustPath(item.image || 'assets/images/placeholder.png');
            imgEl.style.backgroundImage = `url('${imagePath}')`;

            const tagsContainer = card.querySelector('.card-tags');
            tagsContainer.innerHTML = '';
            if (item.tags && item.tags.length > 0) {
                item.tags.forEach(tag => {
                    const tagEl = document.createElement('span');
                    tagEl.className = 'tag';
                    // Añadir clase especial para tags comunes (ej. 'boss')
                    tagEl.classList.add(tag.toLowerCase().replace(' ', '-'));
                    tagEl.textContent = tag;
                    tagsContainer.appendChild(tagEl);
                });
            }
            
            const favButton = card.querySelector('.favorite-toggle');
            if (favorites.has(item.id)) {
                favButton.classList.add('is-favorite');
                favButton.setAttribute('aria-label', 'Quitar de favoritos');
            }
            favButton.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFavorite(item.id, favButton);
            });
            
            card.addEventListener('click', () => {
                openDetailModal(item.id);
            });

            container.appendChild(card);
        });
    }

    async function openDetailModal(itemId) {
        if (!itemId) {
            console.error('Se intentó abrir el modal sin un ID.');
            return;
        }

        const item = await getItemById(itemId);

        if (!item) {
            window.UI.openModal('Error', '<p>No se pudo encontrar la información para este item.</p>');
            return;
        }
        
        if (!detailTemplate) {
            console.error('No se encontró la plantilla de detalles (#detail-template).');
            return;
        }
        
        const detailView = detailTemplate.content.cloneNode(true);
        
        detailView.querySelector('.detail-name').textContent = item.name;
        detailView.querySelector('.detail-type').textContent = item.type || '';
        
        const imgEl = detailView.querySelector('.detail-image');
        imgEl.src = adjustPath(item.image || 'assets/images/placeholder.png');
        imgEl.alt = item.name;

        detailView.querySelector('.detail-long').innerHTML = item.long ? item.long.replace('\n', '<br>') : item.short;

        const tagsContainer = detailView.querySelector('.detail-tags');
        tagsContainer.innerHTML = '';
        if (item.tags) {
            item.tags.forEach(tag => {
                const tagEl = document.createElement('span');
                tagEl.className = 'tag';
                tagEl.classList.add(tag.toLowerCase().replace(' ', '-'));
                tagEl.textContent = tag;
                tagsContainer.appendChild(tagEl);
            });
        }
        
        const statsSection = detailView.querySelector('[data-section="stats"]');
        const statsList = detailView.querySelector('.detail-stats-list');
        if (item.stats && Object.keys(item.stats).length > 0) {
            statsList.innerHTML = '';
            for (const [key, value] of Object.entries(item.stats)) {
                const li = document.createElement('li');
                li.innerHTML = `<strong>${key}:</strong> ${value}`;
                statsList.appendChild(li);
            }
            statsSection.classList.remove('hidden');
        } else {
            statsSection.classList.add('hidden');
        }

        const relatedSection = detailView.querySelector('[data-section="related"]');
        const relatedList = detailView.querySelector('.detail-related-list');
        if (item.related && item.related.length > 0) {
            relatedList.innerHTML = '';
            item.related.forEach(relatedId => {
                const li = document.createElement('li');
                // Crear un enlace que abre otro modal
                const a = document.createElement('a');
                a.href = `#${relatedId}`;
                a.textContent = relatedId.replace(/-/g, ' '); // 'false-knight' -> 'false knight'
                a.onclick = (e) => {
                    e.preventDefault();
                    // Cerrar este modal y abrir el nuevo
                    window.UI.closeModal();
                    // Pequeño retraso para que la animación de cierre termine
                    setTimeout(() => openDetailModal(relatedId), 300); 
                };
                li.appendChild(a);
                relatedList.appendChild(li);
            });
            relatedSection.classList.remove('hidden');
        } else {
            relatedSection.classList.add('hidden');
        }
        
        const notesSection = detailView.querySelector('[data-section="notes"]');
        const notesP = detailView.querySelector('.detail-notes');
        if (item.notes) {
            notesP.innerHTML = item.notes.replace('\n', '<br>');
            notesSection.classList.remove('hidden');
        } else {
            notesSection.classList.add('hidden');
        }

        window.UI.openModal(item.name, detailView);
    }
    
    function adjustPath(path) {
        if (!path) return '';
        // Si ya contiene '../', no lo duplicamos
        if (path.startsWith('../')) {
            return path;
        }
        if (window.location.pathname.includes('/pages/')) {
            return `../${path}`;
        }
        return path;
    }


    /**
     * 3. SISTEMA DE FAVORITOS
     */
    function toggleFavorite(itemId, button) {
        if (favorites.has(itemId)) {
            favorites.delete(itemId);
            button.classList.remove('is-favorite');
            button.setAttribute('aria-label', 'Marcar como favorito');
        } else {
            favorites.add(itemId);
            button.classList.add('is-favorite');
            button.setAttribute('aria-label', 'Quitar de favoritos');
        }
        localStorage.setItem(favoritesStorageKey, JSON.stringify(Array.from(favorites)));
    }


    /**
     * 4. BÚSQUEDA GLOBAL (MEJORADA)
     */
    function initGlobalSearch() {
        // Asegurarse de que la BD se cargue al inicio si es necesario
        loadDatabase();

        document.querySelectorAll('#global-search-form, #global-search-form-hero').forEach(form => {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const input = form.querySelector('input[type="search"]');
                const query = input.value.trim();
                
                if (query.length < 2) {
                    window.UI.openModal('Búsqueda', '<p>Por favor, introduce al menos 2 caracteres.</p>');
                    return;
                }
                
                window.UI.openModal('Buscando...', '<p>Buscando en toda la wiki...</p>');
                
                const results = await performGlobalSearch(query);
                
                const resultsContainer = document.createElement('div');
                resultsContainer.id = 'search-results-grid';
                resultsContainer.className = 'grid-container';
                
                // Rellenar el contenedor
                document.getElementById('modal-body-content').innerHTML = '';
                document.getElementById('modal-body-content').appendChild(resultsContainer);

                // Renderizar las tarjetas de resultados DENTRO del modal
                renderCards(results, 'search-results-grid');
                
                document.getElementById('modal-title').textContent = `Resultados para "${query}" (${results.length})`;
            });
        });
    }

    async function performGlobalSearch(query) {
        const lowerQuery = query.toLowerCase();
        
        // Cargar (o reusar) la base de datos completa
        const db = await loadDatabase();
        if (!db) return [];

        const allResults = [];
        
        // Buscar en la base de datos de objetos
        for (const id in db) {
            const item = db[id];
            const nameMatch = item.name && item.name.toLowerCase().includes(lowerQuery);
            const shortMatch = item.short && item.short.toLowerCase().includes(lowerQuery);
            const longMatch = item.long && item.long.toLowerCase().includes(lowerQuery);
            const tagsMatch = item.tags && item.tags.some(tag => tag.toLowerCase().includes(lowerQuery));

            if (nameMatch || shortMatch || longMatch || tagsMatch) {
                allResults.push(item);
            }
        }
        
        return allResults;
    }


    /**
     * 5. FILTROS DE PÁGINA (Sidebar)
     */
    let activeFilters = {
        text: '',
        tags: new Set()
    };

    function initFilters() {
        // (Esta función ahora se llama desde initListPage() *después* de cargar pageData)
        
        const textFilter = document.getElementById('filter-text');
        const tagsContainer = document.getElementById('filter-tags-container');

        if (!textFilter || !tagsContainer || !pageData) return;
        
        const allTags = new Set();
        pageData.forEach(item => {
            if (item.tags) {
                item.tags.forEach(tag => allTags.add(tag));
            }
        });
        
        tagsContainer.innerHTML = '';
        allTags.forEach(tag => {
            const tagEl = document.createElement('button');
            tagEl.className = 'tag-filter tag';
            tagEl.classList.add(tag.toLowerCase().replace(' ', '-'));
            tagEl.textContent = tag;
            tagEl.dataset.tag = tag;
            
            tagEl.addEventListener('click', () => {
                if (activeFilters.tags.has(tag)) {
                    activeFilters.tags.delete(tag);
                    tagEl.classList.remove('active');
                } else {
                    activeFilters.tags.add(tag);
                    tagEl.classList.add('active');
                }
                applyFilters();
            });
            tagsContainer.appendChild(tagEl);
        });
        
        textFilter.addEventListener('input', (e) => {
            activeFilters.text = e.target.value.toLowerCase();
            applyFilters();
        });
    }
    
    function applyFilters() {
        if (!pageData) return;
        
        const filteredData = pageData.filter(item => {
            const nameMatch = item.name.toLowerCase().includes(activeFilters.text);
            
            let tagsMatch = true;
            if (activeFilters.tags.size > 0) {
                if (!item.tags || item.tags.length === 0) {
                    tagsMatch = false;
                } else {
                    tagsMatch = Array.from(activeFilters.tags).every(activeTag => 
                        item.tags.includes(activeTag)
                    );
                }
            }
            return nameMatch && tagsMatch;
        });
        
        renderCards(filteredData);
    }

    // Exponer las funciones públicas
    window.Data = {
        initFavorites,
        loadOverviewUpdates,
        initListPage,
        initGlobalSearch,
        initFilters,
        openDetailModal, // Exponer para que el mapa pueda llamarlo
        getItemById      // Exponer para que el mapa pueda llamarlo
    };

})(window);