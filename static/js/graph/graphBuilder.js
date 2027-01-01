/*
• Responsibility: Manages siteCache, fetches site JSON from /graphz/site/<site>, filters nodes/edges/groups,
  maps shapes and security domain colors, builds the graph via GraphBuilder, and triggers applyGraphLayout.
• Imports: graphComponent from ./graphSetup.js and applyGraphLayout from ./graphLayouts.js.
• Exports: loadGraphFromJson.
*/

// ---------------------------------------------------------------------
// FETCH JSON DATA AND BUILD THE GRAPH
// ---------------------------------------------------------------------

import {
    GraphBuilder,
    ShapeNodeStyle
 } from '../yfiles/yfiles.js'
import { graphComponent } from './graphSetup.js'
import { applyGraphLayout } from './graphLayouts.js'
import {
  ALL_SECURITY_DOMAINS,
  getNodeShape,
  getSecurityDomainColor
} from './graphConfig.js'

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
        // Default parameter:
        activeDomains = ALL_SECURITY_DOMAINS,
        // activeDomains = ['NU', 'NR', 'NS', 'MS', 'BLACK', 'PUBLIC'],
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

    /* Only include properties when they have non-empty values:

    • If dataItem.comment is truthy (not null, undefined, or ""),
    ...(dataItem.comment && { comment: dataItem.comment }) spreads 
    { comment: '...' } into the returned tag object.
    • If it is empty ("", null, undefined), 
    && short-circuits to a falsy value, and spreading a falsy value inside { ... }
    simply does nothing—leaving the key completely out of the object.
    */

    graphBuilder.createNodesSource({
        data: visibleNodes,
        id: 'id',
        labels: 'id',
        parentId: 'routing_domain',
        style: (dataItem) =>
            new ShapeNodeStyle({
                shape: getNodeShape(dataItem.type),
                fill: getSecurityDomainColor(dataItem.secdom)
            }),
        tag: (dataItem) => ({
            //...(dataItem.type && { type: dataItem.type }),  // No additional value
            ...(dataItem.comment && { comment: dataItem.comment }),
            ...(dataItem.name && { name: dataItem.name }),
            ...(dataItem.routing_domain && { routing_domain: dataItem.routing_domain })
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
    // console.log(visibleNodeIds)
}
