/**
 * MAP.JS (Versión 6 - Lógica de Clic Mejorada + Debug)
 * * Lógica para el mapa interactivo en mapas.html.
 * - onMarkerClick ahora distingue entre Áreas (panel lateral) y Items (modal).
 * - Carga la IMAGEN del mapa base.
 * - Posiciona marcadores (divs) usando PORCENTAJES.
 * - Implementa Zoom y Pan.
 * - Incluye herramienta de debug en consola.
 */

(function(window) {
    'useSctrict';
    
    // --- URLs de Archivos ---
    const MAP_IMAGE_URL = '../assets/images/hallownest-map.png'; // Asegúrate que esta es tu imagen
    const MAP_DATA_URL = '../data/map-data.json';
    const AREAS_DATA_URL = '../data/areas.json'; 

    // --- Elementos del DOM ---
    let viewport;
    let transformWrapper;
    let infoPanel;
    let infoTitle;
    let infoDescription;
    let infoLinks;
    let infoCloseBtn;

    // --- Estado del Mapa ---
    let mapMarkersData = [];
    let areasData = {};
    let mapElement = null;
    let state = {
        isDragging: false,
        scale: 1,
        minScale: 0.5,
        maxScale: 6,
        panX: 0,
        panY: 0,
        dragStartX: 0,
        dragStartY: 0,
        originalMapWidth: 1,
        originalMapHeight: 1
    };

    /**
     * INICIALIZACIÓN
     */
    async function init() {
        viewport = document.getElementById('map-viewport');
        transformWrapper = document.getElementById('map-transform-wrapper');
        infoPanel = document.getElementById('map-info-panel');
        infoTitle = document.getElementById('map-info-title');
        infoDescription = document.getElementById('map-info-description');
        infoLinks = document.getElementById('map-info-links');
        infoCloseBtn = document.getElementById('map-info-close-btn');

        if (!viewport || !transformWrapper || !infoPanel) return;

        try {
            const [markers, areas] = await Promise.all([
                fetch(MAP_DATA_URL).then(res => res.json()),
                fetch(AREAS_DATA_URL).then(res => res.json())
            ]);

            mapMarkersData = markers;
            areas.forEach(area => { areasData[area.id] = area; });
            
            await loadMapAsImage();
            
            attachEventListeners();
            
            centerMapOnLoad();

        } catch (error) {
            console.error('Error al inicializar el mapa:', error);
            transformWrapper.innerHTML = `<p style="color: var(--color-text-main); padding: 2rem;">Error al cargar el mapa: ${error.message}</p>`;
        }
    }

    /**
     * Cargar la imagen del mapa
     */
    async function loadMapAsImage() {
        mapElement = new Image();
        mapElement.src = MAP_IMAGE_URL;
        mapElement.id = "main-hallownest-map";
        
        return new Promise((resolve, reject) => {
            mapElement.onload = () => {
                state.originalMapWidth = mapElement.naturalWidth;
                state.originalMapHeight = mapElement.naturalHeight;
                transformWrapper.style.width = `${state.originalMapWidth}px`;
                transformWrapper.style.height = `${state.originalMapHeight}px`;
                transformWrapper.innerHTML = '';
                transformWrapper.appendChild(mapElement);
                addMarkersToImage();
                resolve();
            };
            mapElement.onerror = (e) => reject(new Error('La imagen del mapa no se pudo cargar. Revisa la ruta: ' + MAP_IMAGE_URL));
        });
    }

    /**
     * AÑADIR MARCADORES A LA IMAGEN (usando <div>s)
     */
    function addMarkersToImage() {
        mapMarkersData.forEach(marker => {
            const markerDiv = document.createElement('div');
            const markerType = areasData[marker.id] ? 'area' : 'item';
            markerDiv.className = `map-marker-div map-marker-${markerType}`;
            markerDiv.dataset.markerId = marker.id;
            
            markerDiv.style.left = `${marker.x}%`; 
            markerDiv.style.top = `${marker.y}%`;
            
            const label = document.createElement('span');
            label.className = 'map-marker-div-label';
            label.textContent = marker.title;
            markerDiv.appendChild(label);
            
            markerDiv.addEventListener('click', (e) => {
                e.stopPropagation();
                onMarkerClick(marker.id);
            });
            
            transformWrapper.appendChild(markerDiv);
        });
    }

    /**
     * MANEJO DE EVENTOS (Zoom y Pan)
     */
    function attachEventListeners() {
        
        // --- HERRAMIENTA DE DEP DEBUG ---
        viewport.addEventListener('click', (e) => {
            if (state.isDragging) return;
            const viewportRect = viewport.getBoundingClientRect();
            const mouseX = e.clientX - viewportRect.left;
            const mouseY = e.clientY - viewportRect.top;
            const mapX = (mouseX - state.panX) / state.scale;
            const mapY = (mouseY - state.panY) / state.scale;
            const percentX = (mapX / state.originalMapWidth) * 100;
            const percentY = (mapY / state.originalMapHeight) * 100;
            console.log(`% Coordenadas (X, Y): { "x": ${percentX.toFixed(1)}, "y": ${percentY.toFixed(1)} }`);
        });
        // --- FIN DE HERRAMIENTA ---

        // --- Zoom (Rueda del ratón) ---
        viewport.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = -Math.sign(e.deltaY);
            const zoomAmount = 0.1;
            const viewportRect = viewport.getBoundingClientRect();
            const mouseX = e.clientX - viewportRect.left;
            const mouseY = e.clientY - viewportRect.top;
            const mapMouseX = (mouseX - state.panX) / state.scale;
            const mapMouseY = (mouseY - state.panY) / state.scale;
            const newScale = state.scale * (1 + delta * zoomAmount);
            state.scale = Math.min(Math.max(newScale, state.minScale), state.maxScale);
            state.panX = mouseX - mapMouseX * state.scale;
            state.panY = mouseY - mapMouseY * state.scale;
            applyTransform();
        });

        // --- Pan (Arrastrar) ---
        viewport.addEventListener('mousedown', (e) => {
            e.preventDefault();
            state.isDragging = true;
            state.dragStartX = e.clientX - state.panX;
            state.dragStartY = e.clientY - state.panY;
            viewport.style.cursor = 'grabbing';
        });
        viewport.addEventListener('mouseup', () => { state.isDragging = false; viewport.style.cursor = 'grab'; });
        viewport.addEventListener('mouseleave', () => { state.isDragging = false; viewport.style.cursor = 'grab'; });
        viewport.addEventListener('mousemove', (e) => {
            if (!state.isDragging) return;
            state.panX = e.clientX - state.dragStartX;
            state.panY = e.clientY - state.dragStartY;
            applyTransform();
        });
        
        // --- Controles de Botones ---
        document.getElementById('map-zoom-in').addEventListener('click', () => zoomByButton(1.2));
        document.getElementById('map-zoom-out').addEventListener('click', () => zoomByButton(0.8));
        document.getElementById('map-reset').addEventListener('click', resetView);
        
        // --- Panel Lateral ---
        infoCloseBtn.addEventListener('click', hideMarkerInfo);
    }
    
    /**
     * FUNCIONES DE TRANSFORMACIÓN (Zoom/Pan)
     */
    function applyTransform() {
        transformWrapper.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.scale})`;
    }

    function centerMapOnLoad() {
        state.scale = 1;
        const viewportRect = viewport.getBoundingClientRect();
        state.panX = (viewportRect.width - state.originalMapWidth) / 2;
        state.panY = (viewportRect.height - state.originalMapHeight) / 2;
        applyTransform();
    }
    
    function zoomByButton(factor) {
        const newScale = state.scale * factor;
        state.scale = Math.min(Math.max(newScale, state.minScale), state.maxScale);
        const viewportRect = viewport.getBoundingClientRect();
        const centerViewportX = viewportRect.width / 2;
        const centerViewportY = viewportRect.height / 2;
        const mapCenterX = (centerViewportX - state.panX) / (state.scale / factor);
        const mapCenterY = (centerViewportY - state.panY) / (state.scale / factor);
        state.panX = centerViewportX - mapCenterX * state.scale;
        state.panY = centerViewportY - mapCenterY * state.scale;
        applyTransform();
    }
    
    function resetView() {
        centerMapOnLoad();
        hideMarkerInfo();
    }

    /**
     * LÓGICA DE CLIC DEL MARCADOR
     */
    function onMarkerClick(markerId) {
        if (areasData[markerId]) {
            showAreaInfo(markerId);
        } else {
            hideMarkerInfo(); 
            if (window.Data && window.Data.openDetailModal) {
                window.Data.openDetailModal(markerId);
            } else {
                alert('Error: No se pudo cargar el módulo de datos para mostrar este item.');
            }
        }
    }

    /**
     * PANEL LATERAL DE INFORMACIÓN (SOLO PARA ÁREAS)
     */
    function showAreaInfo(areaId) {
        const areaInfo = areasData[areaId]; 
        
        if (!areaInfo) {
            console.error(`Error interno: No se encontró info de área para ${areaId}`);
            return;
        }
        
        infoTitle.textContent = areaInfo.name;
        infoDescription.innerHTML = areaInfo.long.replace(/\n/g, '<br>');
        
        infoLinks.innerHTML = '';
        if (areaInfo.related_links && areaInfo.related_links.length > 0) {
            areaInfo.related_links.forEach(link => {
                const a = document.createElement('a');
                a.href = `#${link.ref_id}`;
                a.textContent = link.text;
                a.classList.add('button', 'secondary');
                a.style.display = 'block';
                a.style.marginBottom = '0.5rem';
                
                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    onMarkerClick(link.ref_id); 
                });
                infoLinks.appendChild(a);
            });
        }
        
        infoPanel.classList.remove('hidden');
    }
    
    function hideMarkerInfo() {
        infoPanel.classList.add('hidden');
    }

    window.Map = {
        init
    };

})(window);