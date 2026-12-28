/*
Holds the singleton graphComponent and configures node/edge defaults, JSON tooltips, and orange highlight decorators:
• Responsibility: Imports your license file, instantiates the main GraphComponent on #graphComponent, 
  configures GraphEditorInputMode,
  sets default node/edge/group styles,
  attaches the JSON tooltip listener
  and registers the orange highlight decorators.
• Exports: graphComponent (so every other module can import the exact same instance).
*/

// ---------------------------------------------------------------------
// 1. INITIAL SETUP
// ---------------------------------------------------------------------

// We first need to import the yfiles license file !!!
// Add the license.js file in the static/js folder

import '../license.js'
// Other imports hereunder
import {
    GraphComponent,
    ShapeNodeStyle,
    PolylineEdgeStyle,
    Size,
    GraphViewerInputMode,   // [+]
    GraphEditorInputMode,   // [-] required for JSON tooltip
    INode,                  // required for JSON tooltip
    GraphItemTypes,         // required for JSON tooltip
    Point,                  // required for JSON tooltip
    TimeSpan,               // required for JSON tooltip
    GroupNodeLabelModel,    // required for groupnode
    LabelStyle,             // required for groupnode
    GroupNodeStyle,         // required for groupnode
    Insets,                 // required for groupnode cand svg / png export
    NodeStyleIndicatorRenderer, // <-- Add this for SEARCH highlight styling
    EdgeStyleIndicatorRenderer, // <-- Add this for highlighting connected edges
} from '../yfiles/yfiles.js'

// Initialize the GraphComponent (the UI control that displays the graph)
export const graphComponent = new GraphComponent('#graphComponent');
const graph = graphComponent.graph;

// [-] User interaction is enabled by setting an input mode to the GraphComponent
// export const inputMode = new GraphEditorInputMode();
// graphComponent.inputMode = inputMode;

/* [+] Make the entire graph read-only (Viewer mode)

Since we are generating this graph dynamically with GraphBuilder, 
users shouldn't edit, delete, or move anything at all, switch to GraphViewerInputMode instead

This disables all editing gestures (node/edge creation, dragging, resizing, deleting)
while keeping selection, zooming, panning, and click/hover events active.
*/

export const inputMode = new GraphViewerInputMode();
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
// JSON data is displayed in a Styled key-value HTML table


// Enable tooltips for nodes and configure timing via toolTipInputMode
inputMode.toolTipItems = GraphItemTypes.NODE
inputMode.toolTipInputMode.toolTipLocationOffset = new Point(10, 10)
inputMode.toolTipInputMode.delay = TimeSpan.fromMilliseconds(300)
inputMode.toolTipInputMode.duration = TimeSpan.fromSeconds(10)

inputMode.addEventListener('query-item-tool-tip', (evt) => {
  if (evt.handled || !(evt.item instanceof INode) || typeof evt.item.tag !== 'object' || evt.item.tag === null) {
    return
  }

  evt.toolTip = createJsonTable(evt.item.tag)
  evt.handled = true
})

function createJsonTable(data) {
  const table = document.createElement('table')
  table.className = 'json-tooltip-table'

  const tbody = document.createElement('tbody')

  for (const [key, value] of Object.entries(data)) {
    const row = document.createElement('tr')

    const keyCell = document.createElement('th')
    keyCell.textContent = key

    const valCell = document.createElement('td')
    // Format nested objects/arrays cleanly; display primitives directly
    valCell.textContent =
      typeof value === 'object' && value !== null
        ? JSON.stringify(value)
        : String(value)

    row.appendChild(keyCell)
    row.appendChild(valCell)
    tbody.appendChild(row)
  }

  table.appendChild(tbody)
  return table
}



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
