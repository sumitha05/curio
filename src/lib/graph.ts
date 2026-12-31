// Graph layout settings shared by the website and the phone app.
export const NODE_HEIGHT = 44;
export const nodeWidth = (title: string) => Math.max(72, 34 + title.length * 8);
export const GRAPH_LAYOUT = {
  "elk.algorithm": "stress",
  "elk.stress.desiredEdgeLength": "190",
  "elk.spacing.nodeNode": "60",
  "elk.separateConnectedComponents": "true",
  "elk.spacing.componentComponent": "70",
};
