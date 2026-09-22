# HoneyAgent 观测数据格式 v1

数据在当前浏览器内解析；不上传，不连接内网设备。导入会替换当前拓扑并清空本次模拟部署。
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
  "fdb": [{"switch":"sw1","port":"Gi1/2","mac":"00:11:22:33:44:55"}],
  "arp": [{"ip":"10.0.0.2","mac":"00:11:22:33:44:55"}],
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
- `fdb`: `{switch, port, mac}`。目标 MAC 通过资产 MAC 或唯一 ARP 映射关联，仅生成**推测可达**。多 MAC 端口可能是上联或下游网络。
- `arp`: `{ip, mac}`。辅助标识映射，不单独推导连线。
- `flows`: `{source, target, protocol, port}`。生成有方向的通信关系，不意味着物理连接或攻击。
- 每条记录可选 `observedAt`；缺省采用 `collectedAt`，都未提供则标为时间未知。未实现自动过期校验或时序冲突消解。
- 同网段仅分组，不生成连接。证据不足的资产保留为孤立节点。
- 文件记录未经独立验证；页面区分“示例观测”和“导入观测”。

## 当前边界

这是标准化数据导入与推导原型，不是 SNMP / LLDP 采集器，不直接解析厂商原始导出或抓包。
需要先由采集工具或转换脚本生成上述 JSON。没有实际漏洞检测、大模型调用或远程部署。
布局支持连通分组、环路、孤立节点与网段分组；大图使用缩放和平移查看。
部署为内存中的可回滚演示，刷新或重新导入后清空。
