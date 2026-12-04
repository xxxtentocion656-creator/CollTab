document.addEventListener('DOMContentLoaded', function() {
    
    let cy = cytoscape({
        container: document.getElementById('cy'),
        style: [
            {
                selector: 'node',
                style: {
                    'background-color': '#111',
                    'border-width': 2,
                    'border-color': '#A855F7',
                    'label': 'data(label)',
                    'color': '#fff',
                    'font-size': '12px',
                    'font-family': 'Courier New, monospace',
                    'text-valign': 'bottom',
                    'text-margin-y': 10,
                    'width': 60,
                    'height': 60,
                    'text-outline-width': 2,
                    'text-outline-color': '#000',
                    'background-image': 'data(bgImage)', // Поддержка картинок
                    'background-fit': 'cover',
                    'background-opacity': 0.8
                }
            },
            {
                selector: 'edge',
                style: {
                    'width': 2,
                    'line-color': '#ff2222',
                    'target-arrow-color': '#ff2222',
                    'target-arrow-shape': 'triangle',
                    'curve-style': 'bezier',
                    'opacity': 0.8
                }
            },
            {
                selector: ':selected',
                style: {
                    'border-color': '#44ff44',
                    'line-color': '#44ff44',
                    'target-arrow-color': '#44ff44',
                    'box-shadow': '0 0 20px #44ff44'
                }
            }
        ],
        zoomingEnabled: true,
        userZoomingEnabled: true,
        panningEnabled: true,
        userPanningEnabled: true,
        boxSelectionEnabled: false
    });

    // --- ФУНКЦИИ ДОБАВЛЕНИЯ ---
    let nodeCount = 0;
    
    // Добавление узла
    document.getElementById('add-node-btn').addEventListener('click', function() {
        let label = prompt("Название узла (например, Имя, Ник, Телефон):", "Новый узел");
        if (label === null) return; // Отмена
        
        let imageUrl = prompt("Ссылка на картинку (URL) или оставь пустым:", "");
        
        nodeCount++;
        let id = 'n' + Date.now(); // Уникальный ID
        
        let extent = cy.extent();
        let x = (extent.x1 + extent.x2) / 2;
        let y = (extent.y1 + extent.y2) / 2;
        
        cy.add({
            group: 'nodes',
            data: { id: id, label: label, bgImage: imageUrl || null },
            position: { x: x + Math.random()*50, y: y + Math.random()*50 }
        });
    });

    // Создание связи
    let edgeMode = false;
    let sourceNode = null;
    
    document.getElementById('add-edge-btn').addEventListener('click', function() {
        edgeMode = !edgeMode;
        this.style.backgroundColor = edgeMode ? '#A855F7' : '#111';
        this.style.color = edgeMode ? '#000' : '#A855F7';
        sourceNode = null; 
    });

    cy.on('tap', 'node', function(evt){
        let node = evt.target;
        if (edgeMode) {
            if (!sourceNode) {
                sourceNode = node.id();
                node.select();
            } else {
                if (sourceNode !== node.id()) {
                    let edgeId = 'e' + sourceNode + '-' + node.id();
                    if (cy.getElementById(edgeId).length === 0) {
                        cy.add({
                            group: 'edges',
                            data: { id: edgeId, source: sourceNode, target: node.id() }
                        });
                    }
                }
                cy.elements().unselect();
                sourceNode = null;
                edgeMode = false;
                document.getElementById('add-edge-btn').style.backgroundColor = '#111';
                document.getElementById('add-edge-btn').style.color = '#A855F7';
            }
        }
    });

    // Изменение текста по двойному клику (или долгому тапу на телефоне)
    cy.on('dbltap', 'node', function(evt){
        let node = evt.target;
        let newLabel = prompt("Изменить название:", node.data('label'));
        if (newLabel !== null && newLabel.trim() !== "") {
            node.data('label', newLabel);
        }
    });

    // Очистка
    document.getElementById('clear-btn').addEventListener('click', function() {
        if (confirm("Точно удалить весь граф?")) {
            cy.elements().remove();
        }
    });

    // --- СОХРАНЕНИЕ В ПАМЯТЬ ---
    function saveGraph() {
        let graphData = {
            nodes: cy.nodes().map(n => ({ id: n.id(), label: n.data('label'), position: n.position(), bgImage: n.data('bgImage') })),
            edges: cy.edges().map(e => ({ id: e.id(), source: e.data('source'), target: e.data('target') }))
        };
        localStorage.setItem('colltab_graph_v2', JSON.stringify(graphData));
    }

    function loadGraph() {
        let saved = localStorage.getItem('colltab_graph_v2');
        if (saved) {
            cy.elements().remove();
            let data = JSON.parse(saved);
            data.nodes.forEach(n => {
                cy.add({ group: 'nodes', data: { id: n.id, label: n.label, bgImage: n.bgImage }, position: n.position });
            });
            data.edges.forEach(e => {
                cy.add({ group: 'edges', data: { id: e.id, source: e.source, target: e.target } });
            });
        }
    }

    loadGraph();
    cy.on('add remove dragfree', saveGraph);

    // --- СОХРАНЕНИЕ В ГАЛЕРЕЮ (СКРИНШОТ) ---
    document.getElementById('save-img-btn').addEventListener('click', function() {
        // Используем html2canvas, чтобы снять контейнер с графом
        let container = document.getElementById('cy');
        
        html2canvas(container, {
            backgroundColor: '#050510',
            scale: 2 // Делаем картинку четче (2x)
        }).then(canvas => {
            let link = document.createElement('a');
            link.download = 'CollTab_Graph.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
        });
    });
});