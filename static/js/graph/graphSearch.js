/*
• Responsibility: Handles highlightNodesAndNeighbors, click/canvas highlight listeners, and searchNodes.
• Imports: graphComponent from ./graphSetup.js.
• Exports: searchNodes.
*/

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

import { INode, Rect } from '../yfiles/yfiles.js'
import { graphComponent, inputMode } from './graphSetup.js'

const graph = graphComponent.graph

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
