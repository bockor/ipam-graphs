/*
• Responsibility: Manages siteCache, fetches site JSON from /graphz/site/<site>, filters nodes/edges/groups,
  maps shapes and security domain colors, builds the graph via GraphBuilder, and triggers applyGraphLayout.
• Imports: graphComponent from ./graphSetup.js and applyGraphLayout from ./graphLayouts.js.
• Exports: loadGraphFromJson.
*/

// ---------------------------------------------------------------------
// 4. FETCH JSON DATA AND BUILD THE GRAPH
// ---------------------------------------------------------------------

import { GraphBuilder, ShapeNodeStyle } from '../yfiles/yfiles.js'
import { graphComponent } from './graphSetup.js'
import { applyGraphLayout } from './graphLayouts.js'

const graph = graphComponent.graph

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
