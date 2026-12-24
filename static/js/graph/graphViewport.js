/*
• Responsibility: Houses zoomIn, zoomOut, fitContent, and resetGraphZoom.
• Imports: graphComponent from ./graphSetup.js.
• Exports: zoomIn, zoomOut, fitContent, resetGraphZoom.
*/

// ---------------------------------------------------------------------
// 3D. VIEWPORT ZOOM CONTROLS (ZOOM IN, ZOOM OUT, FIT CONTENT)
// ---------------------------------------------------------------------

import { graphComponent } from './graphSetup.js'

const graph = graphComponent.graph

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
// 3C. NODE SEARCH Reset Zoom to Full Graph on Escape
// ---------------------------------------------------------------------
export async function resetGraphZoom() {
    if (graph.nodes.size > 0) {
        // Instantly fits the whole graph back into view (or use fitGraphBounds(new Insets(20)) for padding)
        graphComponent.fitGraphBounds({ animated: true });
    }
}
