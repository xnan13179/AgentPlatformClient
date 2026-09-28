import core from "../../../../../domain/network.mjs";
import type { Asset, Edge, Geometry, Snapshot } from "../../../types";
export const infer = (raw: unknown): Snapshot => core.infer(raw);
export const layout = (
  nodes: Asset[],
  edges: Edge[],
  mode: string,
): Geometry => {
  if (mode !== "subnet") return core.layout(nodes, edges, mode) as Geometry;
  const groups = new Map<string, Asset[]>();
  [...nodes]
    .sort(
      (a, b) => a.subnet.localeCompare(b.subnet) || a.id.localeCompare(b.id),
    )
    .forEach((n) => groups.set(n.subnet, [...(groups.get(n.subnet) || []), n]));
  const positions: Geometry["positions"] = {},
    zones: Geometry["zones"] = [];
  const columns = Math.min(2, groups.size);
  let y = 55;
  const entries = [...groups];
  for (let row = 0; row < Math.ceil(entries.length / columns); row++) {
    const slice = entries.slice(row * columns, row * columns + columns),
      height = Math.max(
        ...slice.map(([, ns]) => Math.ceil(ns.length / 3) * 112 + 88),
      );
    slice.forEach(([label, ns], col) => {
      const x = 25 + col * 475;
      zones.push({ x, y, width: 450, height, label });
      ns.forEach(
        (n, i) =>
          (positions[n.id] = {
            x: x + 78 + (i % 3) * 140,
            y: y + 84 + Math.floor(i / 3) * 112,
          }),
      );
    });
    y += height + 24;
  }
  return { positions, zones, width: columns * 475 + 25, height: y + 25 };
};
export const sample = {
  version: 1,
  demo: true,
  label: "HoneyAgent 实验室",
  collectedAt: "2026-09-21T10:30:00+08:00",
  assets: [
    {
      id: "core",
      name: "核心网关",
      ip: "10.10.0.1",
      subnet: "10.10.0.0/24",
      type: "router",
    },
    {
      id: "sw-office",
      name: "办公交换机",
      ip: "10.10.10.1",
      subnet: "10.10.10.0/24",
      type: "switch",
    },
    {
      id: "dev",
      name: "研发工作站",
      ip: "10.10.10.21",
      subnet: "10.10.10.0/24",
      mac: "00:11:22:33:44:21",
      type: "pc",
      managed: true,
      ports: [22],
      os: "Ubuntu 22.04",
    },
    {
      id: "ops",
      name: "运维终端",
      ip: "10.10.10.22",
      subnet: "10.10.10.0/24",
      mac: "00:11:22:33:44:22",
      type: "pc",
      managed: true,
      ports: [22],
      os: "Ubuntu 22.04",
    },
    {
      id: "office",
      name: "办公终端",
      ip: "10.10.10.23",
      subnet: "10.10.10.0/24",
      mac: "00:11:22:33:44:23",
      type: "pc",
      ports: [3389],
      os: "Windows 11",
    },
    {
      id: "sw-server",
      name: "服务交换机",
      ip: "10.10.20.1",
      subnet: "10.10.20.0/24",
      type: "switch",
    },
    {
      id: "db",
      name: "业务数据库",
      ip: "10.10.20.81",
      subnet: "10.10.20.0/24",
      mac: "00:11:22:33:55:81",
      type: "server",
      managed: true,
      risk: true,
      ports: [3306],
      os: "Rocky Linux",
    },
    {
      id: "backup",
      name: "备份服务器",
      ip: "10.10.20.83",
      subnet: "10.10.20.0/24",
      mac: "00:11:22:33:55:83",
      type: "server",
      managed: true,
      ports: [22],
      os: "Debian 12",
    },
    {
      id: "sw-dmz",
      name: "边界交换机",
      ip: "10.10.30.1",
      subnet: "10.10.30.0/24",
      type: "switch",
    },
    {
      id: "web",
      name: "Web 业务入口",
      ip: "10.10.30.80",
      subnet: "10.10.30.0/24",
      mac: "00:11:22:33:66:80",
      type: "server",
      managed: true,
      risk: true,
      ports: [80, 443],
      os: "Ubuntu 22.04",
    },
    {
      id: "api",
      name: "API 服务",
      ip: "10.10.30.82",
      subnet: "10.10.30.0/24",
      mac: "00:11:22:33:66:82",
      type: "server",
      managed: true,
      ports: [443],
      os: "Debian 12",
    },
    {
      id: "unknown",
      name: "未纳管设备",
      ip: "10.10.30.9",
      subnet: "10.10.30.0/24",
      type: "iot",
      ports: [],
    },
  ],
  neighbors: [
    {
      local: "core",
      remote: "sw-office",
      localPort: "eth1",
      remotePort: "uplink",
      protocol: "LLDP",
    },
    {
      local: "core",
      remote: "sw-server",
      localPort: "eth2",
      remotePort: "uplink",
      protocol: "LLDP",
    },
    {
      local: "core",
      remote: "sw-dmz",
      localPort: "eth3",
      remotePort: "uplink",
      protocol: "LLDP",
    },
  ],
  fdb: [
    { switch: "sw-office", port: "Gi1/1", mac: "00:11:22:33:44:21" },
    { switch: "sw-office", port: "Gi1/2", mac: "00:11:22:33:44:22" },
    { switch: "sw-office", port: "Gi1/3", mac: "00:11:22:33:44:23" },
    { switch: "sw-server", port: "Gi1/1", mac: "00:11:22:33:55:81" },
    { switch: "sw-server", port: "Gi1/2", mac: "00:11:22:33:55:83" },
    { switch: "sw-dmz", port: "Gi1/1", mac: "00:11:22:33:66:80" },
    { switch: "sw-dmz", port: "Gi1/2", mac: "00:11:22:33:66:82" },
  ],
  flows: [
    { source: "web", target: "db", protocol: "TCP", port: 3306 },
    { source: "ops", target: "api", protocol: "TCP", port: 443 },
  ],
  arp: [],
};
export const initial = infer(sample);
export { zoneName } from "../../../workspace/networkLabels";
