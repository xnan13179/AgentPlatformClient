# HoneyAgent 观测数据格式 v1

以下完整拓扑格式用于主画布的“导入数据”：数据在客户端本地解析，不上传，不连接内网设备。导入会替换当前拓扑并清空本次模拟部署。“服务端任务”中的观测批次使用文末另一种格式，会在确认后上传保存。
支持 1～300 台资产、每类最多 5000 条记录，总输入不超过 2 MB。当前支持 IPv4。

```json
{
  "version": 1,
  "label": "办公网络观测",
  "collectedAt": "2026-09-14T14:00:00Z",
  "assets": [
    {"id":"sw1","name":"交换机","ip":"10.0.0.1","subnet":"10.0.0.0/24","type":"switch"},
    {"id":"host1","name":"主机","ip":"10.0.0.2","mac":"00:11:22:33:44:55","subnet":"10.0.0.0/24","type":"server","managed":true,"os":"Linux","ports":[22,443]}
  ],
  "neighbors": [],
  "fdb": [{"switch":"sw1","port":"Gi1/2","mac":"00:11:22:33:44:55","vlan":10}],
  "arp": [{"observer":"sw1","ip":"10.0.0.2","mac":"00:11:22:33:44:55","vlan":10}],
  "flows": [{"source":"host1","target":"sw1","protocol":"TCP","port":443}]
}
```

## 资产

- `id` 必填且唯一。其他端点引用优先使用它。
- `ip` / `mac` 可选。重复 IP 或 MAC 不合并；无法唯一解析的关系会被跳过并报告。
- `subnet` 可选，格式为 CIDR。不提供时分入“网段未知”，不会猜测 /24。
- `type` 为 router / switch / server / pc / iot / probe / honey。
- `managed: true` 表示输入声明该主机已纳管，仅影响演示预检，不证明实际部署权限。
- `ports` 为业务监听端口数组；`risk: true` 是来源标记，不是平台检测出的漏洞。

## 关系

- `neighbors`: `{local, remote, localPort, remotePort, protocol:"LLDP"}`。支持 LLDP / CDP，生成邻居连接。
- `fdb`: `{switch, port, mac, vlan?}`。目标 MAC 通过唯一资产 MAC，或同观察设备、同 VLAN 的唯一 ARP 映射关联，仅生成**推测可达**。多 MAC 端口可能是上联或下游网络。
- `arp`: `{observer, ip, mac, vlan?}`。observer 为观察设备资产 ID；仅辅助地址映射，不单独推导连线。VLAN 未知可省略，不与明确 VLAN 混合关联。
- `flows`: `{source, target, protocol, port}`。生成有方向的通信关系，不意味着物理连接或攻击。
- 每条记录可选 `observedAt`；缺省采用 `collectedAt`。FDB 关联要求可解析的时间，相关 MAC/ARP 与 FDB 相差不超过五分钟；未知时间不强行关联。五分钟为应用关联规则，不代表网络设备的协议老化时间。
- 同交换机/VLAN/MAC 的 FDB 使用最新端口记录；同刻端口冲突、多个候选资产、冲突 IP 映射保留为缺口。原始记录保留；未实现历史邻居关系的自动撤回与实时老化。
- 可提供 `evidenceId` 与 `collector`，在连线详情显示证据编号和记录来源。
- 同网段仅分组，不生成连接。证据不足的资产保留为孤立节点。
- 文件记录未经独立验证；页面区分“示例观测”和“导入观测”。

## 当前边界

这是标准化数据导入与推导原型，不是 SNMP / LLDP 采集器，不直接解析厂商原始导出或抓包。
需要先由采集工具或转换脚本生成上述 JSON。导入本身不执行漏洞检测、模型调用或远程部署；服务端另有受限 TCP 采集和可选的批次模型分析。
布局支持连通分组、环路、孤立节点与网段分组；大图使用缩放和平移查看。
部署仍为本地模拟，按独立任务保存；重新导入完整拓扑会重置模拟部署。

## 服务端观测批次

入口：“服务端任务 → 分批观测”。支持表单填写资产信息、LLDP/CDP 邻居、ARP、FDB 和通信记录，也可导入下列 JSON。先预览，确认后保存；分析独立执行。已启用模型分析的任务，其补充记录也会发送到配置的模型。

```json
{
  "batchId":"a7dc9e8b-4523-49cb-9d94-6c8f9a8098ec",
  "source":"实际导出记录或检查人",
  "observedAt":"2026-09-26T10:00:00+08:00",
  "assets":[],
  "links":[],
  "arp":[{"id":"arp-1","observer":"sw1","ip":"10.0.0.2","mac":"00:11:22:33:44:55","vlan":10}],
  "fdb":[{"id":"fdb-1","switch":"sw1","port":"Gi1/2","mac":"00:11:22:33:44:55","vlan":10}]
}
```

需先在该运行内保存 sw1、目标 IP 对应的资产，或后续补齐。资产和 ARP 的 IP 必须在原任务范围内。服务端批次不接受 managed/risk 字段，不会授予权限或制造风险结论。每批连接证据合计最多 500 条，单次运行最多 3,000 条；相同批次重试不重复保存。预览不冻结运行状态，确认时仍会校验。


### Windows 路由与邻居表

服务端观测批次新增可选 `routes` 数组，每条包含 `id`、`observer`（资产 ID）、`destination`（IPv4 CIDR）、`nextHop`（IPv4）、`interface`（接口编号文本）、`metric`（非负整数）。非零下一跳须属于当前运行范围；`0.0.0.0` 仅表示直连路由配置，不表示链路已验证。路由作为带来源/时间的配置证据保存，不自动生成物理连线。

`arp` 可额外携带 `interface` 和 `state`。Windows 缓存状态为 Reachable、Stale、Delay、Probe 或 Permanent；记录状态不等于持续在线。本机采集器过滤无法唯一关联的多地址接口，相关缺口在步骤说明中保留。
