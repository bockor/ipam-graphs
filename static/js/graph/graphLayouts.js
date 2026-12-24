/*
• Responsibility: Contains applyGraphLayout along with the configuration objects for radial, circular, and hierarchical layouts.
• Imports: graphComponent from ./graphSetup.js.
• Exports: applyGraphLayout.
*/

// ---------------------------------------------------------------------
// 3. LAYOUT HELPER (HIERARCHICAL, RADIAL, CIRCULAR)
// ---------------------------------------------------------------------

import {
  HierarchicalLayout,
  HierarchicalLayoutData,
  LayoutOrientation,
  RadialLayout,
  RadialLayoutData,
  CircularLayout,
  CircularLayoutData,
  GridInfo
} from '../yfiles/yfiles.js'

import { graphComponent } from './graphSetup.js'

const graph = graphComponent.graph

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