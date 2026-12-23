// We first need to import the yfiles license file !!!
// Add the license.js file in the static/js folder
import './license.js'
// Other imports hereunder
import {
    // DefaultLabelStyle,
    HierarchicalLayout,
    HierarchicalLayoutData,
    LayoutOrientation,
    License,
    GraphComponent,
    GraphBuilder,
    ShapeNodeStyle,
    PolylineEdgeStyle,
    Size,
    GraphEditorInputMode,   // required for JSON tooltip
    INode,                  // required for JSON tooltip
    GraphItemTypes,         // required for JSON tooltip
    GroupNodeLabelModel,    // required for groupnode
    LabelStyle,             // required for groupnode
    GroupNodeStyle,         // required for groupnode
    Insets,                 // required for groupnode cand svg / png export
    RadialLayout,           // <-- Added for Radial layout
    RadialLayoutData,       // <-- Added for Radial layout data
    // RadialGroupLayout,
    // RadialGroupLayoutData,
    CircularLayout,         // <-- Added for Circular layout
    CircularLayoutData,     // <-- Added for Circular layout data
    NodeStyleIndicatorRenderer, // <-- Add this for SEARCH highlight styling
    EdgeStyleIndicatorRenderer, // <-- Add this for highlighting connected edges
    Rect,                     // <-- Add this for SEARCH zooming to search matches
    SvgExport,              // Added for svg / png export
} from './yfiles/yfiles.js'


// ---------------------------------------------------------------------
// 1. INITIAL SETUP
// ---------------------------------------------------------------------
// Initialize the GraphComponent (the UI control that displays the graph)
const graphComponent = new GraphComponent('#graphComponent');
const graph = graphComponent.graph;

// User interaction is enabled by setting an input mode to the GraphComponent
const inputMode = new GraphEditorInputMode();
graphComponent.inputMode = inputMode;

// Optional: Default size for all new nodes
graph.nodeDefaults.size = new Size(100, 50);

// Optional: Apply some default styles to make the graph look nice
// graph.nodeDefaults.style = new ShapeNodeStyle({
//     shape: 'ROUND_RECTANGLE',
//     fill: '#4bc498',
//     stroke: '#2e5e8a'
// });

//graph.nodeDefaults.labels.style = new DefaultLabelStyle({ textColor: 'white', font: '12px sans-serif' });

graph.edgeDefaults.style = new PolylineEdgeStyle({
    stroke: '2px #010516'
});

// Assign GroupNodeStyle to group nodes
graph.groupNodeDefaults.style = new GroupNodeStyle({
  tabFill: '#a0a79f',
  tabPosition: 'top-leading', // or 'top', 'top-trailing', etc.
  tabWidth: 150,
  tabHeight: 24,
  contentAreaPadding: new Insets(15) // keep children away from the edges
})

// Use GroupNodeLabelModel to place the label inside the tab
const labelModel = new GroupNodeLabelModel();
graph.groupNodeDefaults.labels.layoutParameter = labelModel.createTabParameter();

// Optional: Style the label text to match the tab
graph.groupNodeDefaults.labels.style = new LabelStyle({
  textFill: 'white',
  horizontalTextAlignment: 'left',
  textSize: 20
});
 
// ---------------------------------------------------------------------
// 2. ENABLE AND DISPLAY THE JSON HOVER TOOLTIP
// ---------------------------------------------------------------------
// See static/css/yfiles.css
// Recommended CSS Styling :
// By default, yFiles renders tooltips inside a basic .yfiles-tooltip container. 
// Adding a few CSS rules ensures long JSON payloads remain readable and don't overflow the viewport.

    inputMode.toolTipItems = GraphItemTypes.NODE

inputMode.addEventListener('query-item-tool-tip', (evt) => {
    if (evt.handled) {
        return;
    }

    if (evt.item instanceof INode && evt.item.tag) {
        const pre = document.createElement('pre');
        pre.className = 'yfiles-json-tooltip';
        pre.textContent = JSON.stringify(evt.item.tag, null, 2);

        evt.toolTip = pre;
        evt.handled = true;
    }
});


// ---------------------------------------------------------------------
// 2B. CONFIGURE NODE & EDGE HIGHLIGHT STYLES
// ---------------------------------------------------------------------
// Highlight border for matched & neighbor nodes
graph.decorator.nodes.highlightRenderer.addConstant(
    new NodeStyleIndicatorRenderer({
        nodeStyle: new ShapeNodeStyle({
            shape: 'round-rectangle',
            fill: 'transparent',
            stroke: '4px #ff6c00'
        }),
        margins: 5
    })
);

// Highlight stroke for edges connected to matched/clicked nodes
graph.decorator.edges.highlightRenderer.addConstant(
    new EdgeStyleIndicatorRenderer({
        edgeStyle: new PolylineEdgeStyle({
            stroke: '4px #ff6c00' // Matches the orange node highlight
        })
    })
);


// ---------------------------------------------------------------------
// 3. LAYOUT HELPER (HIERARCHICAL, RADIAL, CIRCULAR)
// ---------------------------------------------------------------------
export async function applyGraphLayout(layoutType = 'hierarchical') {
    if (graph.nodes.size === 0) {
        return;
    }

    let layout;
    let layoutData;

    if (layoutType === 'radial') {
        // layout = new RadialLayout({
        //     minimumLayerDistance: 60,
        //     minimumNodeToNodeDistance: 30,
        //     edgeRoutingStyle: 'radial-polyline'
        // });

        // layoutData = new RadialLayoutData({
        //     // Places 'site' nodes in the center ring of the radial layout
        //     centerNodes: (node) => node.tag?.type === 'site'
        // });


    layout = new RadialLayout({
        layeringStrategy: 'dendrogram', // Pushes leaves outward cleanly by depth
        minimumLayerDistance: 80,       // Extra radial gap to fit group headers/borders
        minimumNodeDistance: 40,
        minimumSectorDistance: 35,      // Separates angular wedges between groups
        edgeRoutingStyle: 'radial-polyline'
    });

    layoutData = new RadialLayoutData({
        centerNodes: (node) => node.tag?.type === 'site',
        // Forces RadialLayout to keep nodes of the same routing_domain in contiguous angular sectors
        nodeTypes: (node) => node.tag?.routing_domain || 'unassigned',
        // Reserves breathing room inside each rectangular group box
        groupNodePadding: () => ({ top: 30, left: 20, right: 20, bottom: 20 })
    });

    
    } else if (layoutType === 'circular') {

/*         layout = new CircularLayout({
            // Arranges each routing_domain group into its own clean circle
            partitionLayoutStyle: 'disk',
            minimumNodeDistance: 30
        });
        layoutData = new CircularLayoutData(); */
        
        layout = new CircularLayout({
            // 1. Force CircularLayout to use the custom partitions defined in CircularLayoutData
            partitioningPolicy: 'custom',

            // 2. Configure how nodes are arranged INSIDE each routing_domain circle
            partitionDescriptor: {
                style: 'cycle',           // 'cycle' (ring perimeter), 'disk' (border + interior), or 'compact-disk'
                minimumNodeDistance: 35,  // Spacing between nodes along the circle
                minimumRadius: 60         // Ensures small routing_domains still form a clean circle
            },

            // 3. Configure how the routing_domain circles are arranged RELATIVE TO EACH OTHER
            backboneLayout: {
                minimumEdgeLength: 120,   // Distance between separate routing_domain circles
                compactnessFactor: 0.5    // 0.0 (spread out) to 1.0 (tightly clustered)
            },

            // 4. Route intra-circle edges cleanly without cluttering the center
            edgeRoutingPolicy: 'interior' // Options: 'interior', 'exterior', or 'automatic'
        });

        layoutData = new CircularLayoutData({
            // Explicitly group nodes into separate circles by their routing_domain
            partitions: (node) => node.tag?.routing_domain || 'unassigned'
        });
    } else {
        layout = new HierarchicalLayout({
            // LEFT_TO_RIGHT, `TOP_TO_BOTTOM ...
            layoutOrientation: LayoutOrientation.TOP_TO_BOTTOM,
            nodeDistance: 50,
            minimumEdgeLength: 50
        });
        layoutData = new HierarchicalLayoutData();
    }

    await graphComponent.applyLayoutAnimated(layout, '0.3s', layoutData);
    graphComponent.fitGraphBounds();
}

// ---------------------------------------------------------------------
// 3B. HIGHLIGHT NEIGHBORHOOD ON SEARCH & CLICK
// ---------------------------------------------------------------------
/**
 * Highlights the given primary nodes, all edges directly connected to them,
 * and all immediate neighbor nodes (excluding outer routing_domain group boxes).
 * 
 * Keeping highlightNodesAndNeighbors internal to graphs_sites_yfiles.js 
 * keeps the module exports clean and focused on what your HTML UI needs.
 * 
 * How It Behaves
 *
 * -Click a node (e.g., a gateway or subnet): That node, all its connected edges, 
 *   and all direct neighbor nodes light up in orange.
 *   Clicking empty canvas space clears the highlight.
 * -Type or press Enter in search: 
 *   Every matching node plus its connected edges and immediate neighbors highlight together,
 *   while pressing Enter still zooms snugly onto the matched nodes.
 * 
 */

function highlightNodesAndNeighbors(primaryNodes) {
    const highlights = graphComponent.highlights;
    highlights.clear();

    for (const node of primaryNodes) {
        if (graph.isGroupNode(node)) {
            continue;
        }

        // 1. Highlight the matched/clicked node itself
        highlights.add(node);

        // 2. Highlight all incoming and outgoing edges connected to this node
        for (const edge of graph.edgesAt(node)) {
            highlights.add(edge);
        }

        // 3. Highlight all direct neighbor nodes (skipping group containers)
        for (const neighbor of graph.neighbors(node)) {
            if (!graph.isGroupNode(neighbor)) {
                highlights.add(neighbor);
            }
        }
    }

    graphComponent.invalidate();
}

// Trigger neighborhood highlighting when clicking a node or empty canvas
inputMode.addEventListener('item-clicked', (evt) => {
    if (evt.item instanceof INode && !graph.isGroupNode(evt.item)) {
        highlightNodesAndNeighbors([evt.item]);
    }
});

inputMode.addEventListener('canvas-clicked', () => {
    graphComponent.highlights.clear();
    graphComponent.invalidate();
});

// Updated searchNodes: highlights matched nodes + their neighbors & edges
export async function searchNodes(searchText, zoomToMatches = false) {
    const query = searchText.trim().toLowerCase();
    if (!query) {
        graphComponent.highlights.clear();
        graphComponent.invalidate();
        return 0;
    }

    const matchedNodes = [];

    for (const node of graph.nodes) {
        if (graph.isGroupNode(node)) {
            continue;
        }

        const searchableValues = [
            ...node.labels.map((l) => l.text),
            node.tag?.name,
            node.tag?.comment,
            node.tag?.type,
            node.tag?.routing_domain
        ];

        const isMatch = searchableValues.some(
            (val) => val && String(val).toLowerCase().includes(query)
        );

        if (isMatch) {
            matchedNodes.push(node);
        }
    }

    // Highlight matched nodes along with their connected edges and neighbors
    highlightNodesAndNeighbors(matchedNodes);

    // Zoom only to the matched nodes themselves so the view stays focused
    if (zoomToMatches && matchedNodes.length > 0) {
        let bounds = Rect.EMPTY;
        for (const node of matchedNodes) {
            bounds = Rect.add(bounds, node.layout.toRect());
        }
        await graphComponent.zoomToAnimated(bounds.getEnlarged(80));
    }

    return matchedNodes.length;
}


// ---------------------------------------------------------------------
// 3C. NODE SEARCH Reset Zoom to Full Graph on Escape
// ---------------------------------------------------------------------
export async function resetGraphZoom() {
    if (graph.nodes.size > 0) {
        // Instantly fits the whole graph back into view (or use fitGraphBounds(new Insets(20)) for padding)
        graphComponent.fitGraphBounds({ animated: true });
    }
}

// ---------------------------------------------------------------------
// 3D. VIEWPORT ZOOM CONTROLS (ZOOM IN, ZOOM OUT, FIT CONTENT)
// ---------------------------------------------------------------------
export async function zoomIn() {
    // yFiles 3.0 signature: zoomToAnimated(zoomFactor, centerPoint)
    await graphComponent.zoomToAnimated(
        graphComponent.zoom * 1.25,
        graphComponent.center
    );
}

export async function zoomOut() {
    await graphComponent.zoomToAnimated(
        graphComponent.zoom * 0.8,
        graphComponent.center
    );
}

export async function fitContent() {
    if (graph.nodes.size > 0) {
        // Built-in yFiles 3.0 animated fit to all graph elements
        await graphComponent.fitGraphBounds({ animated: true });
    }
}


// ---------------------------------------------------------------------
// 4. FETCH JSON DATA AND BUILD THE GRAPH
// ---------------------------------------------------------------------
const siteCache = {};

export async function loadGraphFromJson(someSite, filters = {}, forceRefresh = false) {
    try {
        let jsonData = siteCache[someSite];

        if (!jsonData || forceRefresh) {
            const response = await fetch(`/graphz/site/${encodeURIComponent(someSite)}`);
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            jsonData = await response.json();

            if (!jsonData.nodes || !jsonData.edges) {
                throw new Error('Invalid JSON format: Expected "nodes" and "edges" arrays.');
            }

            siteCache[someSite] = jsonData;
        }

        await renderFilteredGraph(jsonData, filters);
    } catch (error) {
        console.error('Error loading graph from JSON:', error);
    }
}

async function renderFilteredGraph(
    jsonData,
    {
        includeFaz = false,
        activeDomains = ['NU', 'NR', 'NS', 'MS', 'BLACK', 'PUBLIC'],
        layoutType = 'hierarchical'
    } = {}
) {
    const allowedDomains = new Set(activeDomains);

    // 1. Filter nodes by Fixed Addresses (faz) and selected security domains
    const visibleNodes = jsonData.nodes.filter((node) => {
        if (!includeFaz && node.type === 'faz') {
            return false;
        }
        if (node.secdom && !allowedDomains.has(node.secdom)) {
            return false;
        }
        return true;
    });

    // 2. Keep only edges where both endpoints are visible
    const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = jsonData.edges.filter(
        (edge) => visibleNodeIds.has(edge.from) && visibleNodeIds.has(edge.to)
    );

    // 3. Keep only group nodes that still have at least one visible child node
    const activeGroupIds = new Set(visibleNodes.map((n) => n.routing_domain).filter(Boolean));
    const visibleGroupNodes = (jsonData.groupnodes || []).filter((group) =>
        activeGroupIds.has(group.id)
    );

    // 4. Rebuild graph
    graph.clear();
    graphComponent.highlights.clear(); // <-- Wipe stale search highlights on filter/site change
    const graphBuilder = new GraphBuilder(graph);

    graphBuilder.createGroupNodesSource({
        data: visibleGroupNodes,
        id: 'id',
        labels: 'id'
    });

    graphBuilder.createNodesSource({
        data: visibleNodes,
        id: 'id',
        labels: 'id',
        parentId: 'routing_domain',
        style: (dataItem) =>
            new ShapeNodeStyle({
                shape:
                    dataItem.type === 'faz'
                        ? 'hexagon'
                        : dataItem.type === 'gateway'
                        ? 'ellipse'
                        : dataItem.type === 'site'
                        ? 'pentagon'
                        : 'round-rectangle',
                fill:
                    dataItem.secdom === 'NU'
                        ? '#25d35f'
                        : dataItem.secdom === 'NS'
                        ? '#ea242e'
                        : dataItem.secdom === 'MS'
                        ? '#1a7fde'
                        : dataItem.secdom === 'NR'
                        ? '#eae324'
                        : dataItem.secdom === 'PUBLIC'
                        ? '#e9ad20'
                        : dataItem.secdom === 'BLACK'
                        ? '#918b8b'
                        : '#ed6cc5'  // SITE
            }),
        tag: (dataItem) => ({
            type: dataItem.type, // <-- Added so RadialLayoutData can identify 'site' center nodes
            comment: dataItem.comment,
            name: dataItem.name,
            routing_domain: dataItem.routing_domain
        })
    });

    graphBuilder.createEdgesSource({
        data: visibleEdges,
        sourceId: 'from',
        targetId: 'to'
    });

    graphBuilder.buildGraph();

    // 5. Re-apply selected layout
    await applyGraphLayout(layoutType);
    console.log(visibleNodeIds)
}

// ---------------------------------------------------------------------
// 5. EXPORT GRAPH VIEW AS SVG OR PNG FOR DOCUMENTATION

// These two exported functions to graphs_sites_yfiles.js. 
// They use SvgExport to render the entire graph (graphComponent.contentBounds) cleanly 
// with a 20px margin, then trigger an automatic browser download

// Why Both Formats Are Useful:

// SVG (exportGraphAsSvg):
//   stays infinitely sharp when zoomed in inside Confluence, or PDF documentation,
//   and can be edited in Visio, Inkscape, or draw.io.
// PNG (exportGraphAsPng)
//   renders at 2x resolution (scale = 2) with a clean white background,
//   ready to paste directly into Word documents, tickets, or slides.

// ---------------------------------------------------------------------
/**
 * Helper to trigger a browser file download from a Blob.
 */
function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Exports the entire graph as a crisp, scalable vector graphic (.svg).
 */
export async function exportGraphAsSvg(filename = 'ipam-site-topology.svg') {
    if (graph.nodes.size === 0) return;

    const exporter = new SvgExport({
        worldBounds: graphComponent.contentBounds,
        margins: new Insets(20)
    });

    const svgElement = await exporter.exportSvgAsync(graphComponent);
    const svgString = SvgExport.exportSvgString(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });

    triggerDownload(blob, filename);
}

/**
 * Exports the entire graph as a high-resolution raster image (.png).
 * scale = 2 produces sharp 2x Retina/print-quality output for documentation.
 */
export async function exportGraphAsPng(filename = 'ipam-site-topology.png', scale = 2) {
    if (graph.nodes.size === 0) return;

    const exporter = new SvgExport({
        worldBounds: graphComponent.contentBounds,
        scale: scale,
        margins: new Insets(20)
    });

    const svgElement = await exporter.exportSvgAsync(graphComponent);
    const svgString = SvgExport.exportSvgString(svgElement);
    const svgDataUrl = SvgExport.encodeSvgDataUrl(svgString);

    // Draw the exported SVG onto an offscreen HTML5 Canvas with a white background
    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = exporter.viewWidth;
        canvas.height = exporter.viewHeight;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; // Solid white background (remove if transparent PNG is preferred)
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        canvas.toBlob((blob) => {
            if (blob) {
                triggerDownload(blob, filename);
            }
        }, 'image/png');
    };
    img.src = svgDataUrl;
}
