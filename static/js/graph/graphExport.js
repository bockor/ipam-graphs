/*
• Responsibility: Contains triggerDownload, exportGraphAsSvg, and exportGraphAsPng (plus your floating legend renderer if you add it there).
• Imports: graphComponent from ./graphSetup.js.
• Exports: exportGraphAsSvg, exportGraphAsPng.
*/

// ---------------------------------------------------------------------
// EXPORT GRAPH VIEW AS SVG OR PNG FOR DOCUMENTATION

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

import { SvgExport, Insets } from '../yfiles/yfiles.js'
import { graphComponent } from './graphSetup.js'

const graph = graphComponent.graph

/**
 * Helper to trigger a browser file download from a Blob.
 */
function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    // Create the <a> element in memory
    const link = document.createElement('a');
    // Set its destination URL and visible text
    link.href = url;
    link.download = filename;
    // Add it to an existing element on the page so the user can see it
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
