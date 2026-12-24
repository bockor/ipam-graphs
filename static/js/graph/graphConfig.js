// Node type -> yFiles shape, legend label (not used), and SVG preview geometry (not used)
export const NODE_TYPES = {
  faz: {
    shape: 'hexagon',
    label: 'Fixed Address (FAZ)',
    svgType: 'polygon',
    points: '12,2 22,7 22,17 12,22 2,17 2,7'
  },
  gateway: {
    shape: 'ellipse',
    label: 'Gateway',
    svgType: 'ellipse'
  },
  site: {
    shape: 'pentagon',
    label: 'Site',
    svgType: 'polygon',
    points: '12,2 22,9 18,21 6,21 2,9'
  },
  default: {
    shape: 'round-rectangle',
    label: 'Network / Subnet',
    svgType: 'rect'
  }
}

// Security domain -> fill color and legend label
export const SECURITY_DOMAINS = {
  NU: { color: '#25d35f', label: 'NU' },
  NS: { color: '#ea242e', label: 'NS' },
  MS: { color: '#1a7fde', label: 'MS' },
  NR: { color: '#eae324', label: 'NR' },
  PUBLIC: { color: '#e9ad20', label: 'PUBLIC' },
  BLACK: { color: '#918b8b', label: 'BLACK' }
}

// Fallback color when a node has no security domain (e.g. 'site' nodes)
export const DEFAULT_NODE_COLOR = '#ed6cc5'

// Default list of active domains for filtering
export const ALL_SECURITY_DOMAINS = Object.keys(SECURITY_DOMAINS)

// Helper functions used by graphBuilder.js
export function getNodeShape(type) {
  return (NODE_TYPES[type] || NODE_TYPES.default).shape
}

export function getSecurityDomainColor(secdom) {
  return SECURITY_DOMAINS[secdom]?.color || DEFAULT_NODE_COLOR
}
