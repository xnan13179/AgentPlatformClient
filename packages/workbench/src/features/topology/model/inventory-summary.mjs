/** Presentation-independent inventory summary; absent fields are not negative findings. */
/** @param {import("../../../../../contracts/src/network").Snapshot} snapshot */
export function inventorySummary(snapshot) {
  const connected = new Set(snapshot.edges.flatMap(edge => [edge.source, edge.target]));
  return snapshot.nodes.map(asset => ({
    id: asset.id,
    name: asset.name,
    ip: asset.ip,
    type: asset.type,
    ports: asset.ports,
    missingType: !asset.type || asset.type === 'unknown',
    missingOS: !asset.os || ['未知', '尚未识别', 'unknown'].includes(asset.os.toLowerCase()),
    relationshipUnknown: !connected.has(asset.id),
    // Empty ports mean no recorded open ports, not a verified absence of services.
    portsRecorded: asset.ports.length > 0,
  }));
}
