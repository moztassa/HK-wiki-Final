/**
 * ADMIN.JS
 * * Lógica para el panel de administración en admin.html.
 * - Carga el JSON seleccionado en un <textarea>.
 * - Valida el JSON en tiempo real (básico).
 * - Permite al usuario descargar el JSON modificado.
 */

(function(window) {
    'useSctrict';
    
    // --- Elementos del DOM ---
    let selectEl;
    let editorEl;
    let exportBtn;
    let statusEl;
    
    // --- Estado ---
    let currentFileName = '';

    /**
     * INICIALIZACIÓN
     */
    function init() {
        selectEl = document.getElementById('json-file-select');
        editorEl = document.getElementById('json-editor');
        exportBtn = document.getElementById('export-json-btn');
        statusEl = document.getElementById('json-status');
        
        if (!selectEl || !editorEl || !exportBtn || !statusEl) {
            console.error('No se encontraron los elementos del panel de admin.');
            return;
        }
        
        // 1. Evento para cargar el JSON
        selectEl.addEventListener('change', loadJsonToEditor);
        
        // 2. Evento para validar el JSON al escribir
        editorEl.addEventListener('input', validateJson);
        
        // 3. Evento para exportar
        exportBtn.addEventListener('click', exportJson);
    }
    
    /**
     * Cargar el archivo JSON seleccionado en el editor
     */
    async function loadJsonToEditor() {
        const filePath = selectEl.value;
        if (!filePath) {
            editorEl.value = '';
            exportBtn.disabled = true;
            statusEl.textContent = '';
            return;
        }
        
        // Extraer el nombre del archivo (ej. "characters.json")
        currentFileName = filePath.split('/').pop();
        
        try {
            // Asumimos que admin.html está en la raíz
            const response = await fetch(filePath); 
            if (!response.ok) {
                throw new Error(`No se pudo cargar ${filePath}`);
            }
            const data = await response.json();
            
            // Formatear el JSON para que sea legible (pretty-print)
            editorEl.value = JSON.stringify(data, null, 2);
            
            exportBtn.disabled = false;
            setStatus('Archivo cargado correctamente.', 'success');
            
        } catch (error) {
            console.error('Error al cargar JSON:', error);
            editorEl.value = '';
            exportBtn.disabled = true;
            setStatus(`Error al cargar el archivo: ${error.message}`, 'error');
        }
    }
    
    /**
     * Validar el contenido del textarea
     */
    function validateJson() {
        const text = editorEl.value;
        if (text.trim() === '') {
            setStatus('El editor está vacío.', 'error');
            exportBtn.disabled = true;
            return;
        }
        
        try {
            JSON.parse(text);
            setStatus('JSON válido.', 'success');
            exportBtn.disabled = false;
        } catch (error) {
            setStatus(`JSON inválido: ${error.message}`, 'error');
            exportBtn.disabled = true;
        }
    }
    
    /**
     * Exportar (descargar) el contenido del editor como un archivo
     */
    function exportJson() {
        if (!currentFileName || exportBtn.disabled) return;
        
        const content = editorEl.value;
        
        // Crear un objeto Blob
        const blob = new Blob([content], { type: 'application/json' });
        
        // Crear una URL para el Blob
        const url = URL.createObjectURL(blob);
        
        // Crear un enlace <a> temporal para la descarga
        const a = document.createElement('a');
        a.href = url;
        a.download = currentFileName; // Usar el nombre del archivo original
        
        // Simular clic en el enlace
        document.body.appendChild(a);
        a.click();
        
        // Limpiar
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setStatus('¡Archivo exportado! Reemplaza el archivo antiguo en /data/ con este.', 'success');
    }

    /**
     * Mostrar mensajes de estado
     */
    function setStatus(message, type = 'info') {
        statusEl.textContent = message;
        statusEl.className = type; // 'success' o 'error'
    }

    // Exponer la función de inicialización
    window.Admin = {
        init
    };

})(window);