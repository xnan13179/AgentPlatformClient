// Read existing identity evidence for older tasks; no new scan or device claim is created here.
const GENERIC = new Set(['主机', '服务器', '终端', '未知设备', '电脑主机']);
const PHYSICAL = new Set(['打印机', 'NAS', '摄像头', '交换机', '网关', '防火墙', '移动设备', '无线AP', 'IP电话', '媒体设备']);

export function deviceCategory(node) {
    const identity = node.identity ?? {};
    if (identity.category && !GENERIC.has(identity.category))
        return { type: node.type, category: identity.category, basis: identity.basis ?? [] };
    const observations = identity.observations ?? [];
    const attributes = observations.map(item => item.attributes ?? {});
    const services = (node.services ?? []).filter(value => typeof value === 'string' && !/端口推定|tcpwrapped/i.test(value));
    const probed = observations.flatMap(item => item.services ?? []).filter(item => item.method !== 'table');
    const titles = attributes.map(item => item.title).filter(value => typeof value === 'string');
    const productText = [...(identity.products ?? []),
        ...attributes.flatMap(item => [item.server, item.poweredBy, item['printer-make-and-model']].filter(Boolean)),
        ...probed.map(item => [item.product, item.version].filter(Boolean).join(' '))].join(' ').toLowerCase();
    const text = [...services, productText, identity.os ?? '',
        ...attributes.flatMap(item => [item.os].filter(Boolean)),
        ...probed.map(item => [item.service, item.product, item.version, item.osType, item.deviceType].filter(Boolean).join(' '))].join(' ').toLowerCase();
    const names = [...(node.hostnames ?? []), ...attributes.map(item => item.computerName).filter(Boolean)].join(' ').toLowerCase();
    const declared = new Set(probed.filter(item => item.method === 'probed').map(item => String(item.deviceType || '').toLowerCase()));
    const result = (type, category, basis) => ({ type, category, basis: [basis] });
    if (/fortigate|pfsense|opnsense|sophos firewall|sonicwall|firewall appliance/.test(productText) || declared.has('firewall'))
        return result('防火墙', '防火墙', '服务或设备协议声明防火墙产品');
    if (/comware|switch sshd|(?:cisco|aruba|hpe?|huawei|h3c)\b.{0,40}\bswitch\b|procurve|switchos/.test(productText) || declared.has('switch'))
        return result('交换机', '交换机', '服务指纹包含交换机产品声明');
    if (declared.has('wap') || /wireless access point|unifi.*(?:ap|access)/.test(productText))
        return result('无线AP', '无线AP', '设备或服务声明无线接入点');
    if (/routeros|openwrt|internetgatewaydevice/.test(productText) || declared.has('router')
        || titles.some(value => /^(?:mikrotik\s+)?routeros\b|^openwrt\b/i.test(value)))
        return result('网关', '网关', '服务指纹包含路由或网关产品声明');
    if (/synology|diskstation|qnap|truenas/.test(productText) || declared.has('storage-misc'))
        return result('NAS', 'NAS', '服务声明网络存储产品');
    if (/hikvision|dahua|network.camera|ip.camera/.test(productText) || declared.has('webcam'))
        return result('摄像头', '摄像头', '服务声明网络摄像设备');
    if (/laserjet|officejet|deskjet|xerox|brother\s+(?:mfc|hl|dcp)|epson|jetdirect/.test(productText) || declared.has('printer'))
        return result('打印机', '打印机', '设备型号或协议声明打印设备');
    if (/android|iphone|ipad|\bios\b/.test(text) || /(?:^|[ ._-])(?:iphone|ipad)(?:[ ._-]|$)/.test(names))
        return result('移动设备', '移动设备', '系统或设备名称声明移动设备');
    if (PHYSICAL.has(node.type) && !identity.conflict)
        return { type: node.type, category: node.type, basis: identity.basis ?? [] };
    const windows = /\bwindows\b|microsoft (?:httpapi|iis|windows)/.test(text);
    const linux = /ubuntu|debian|\blinux\b|centos|red hat|fedora|rocky linux/.test(text);
    const mac = /mac os x|macos|darwin/.test(text);
    if ([windows, linux, mac].filter(Boolean).length > 1) return result('主机', '多系统服务主机', '不同服务同时返回不同系统声明，尚不能确定整机系统');
    if (/windows server/.test(text)) return result('服务器', 'Windows服务器', '系统或服务声明 Windows Server');
    if (mac || /macbook|imac/.test(names)) return result('主机', 'Mac主机', '系统或设备名称声明 Mac');
    if (windows && !linux) return result('主机', 'Windows主机', '服务或系统声明 Windows');
    if (linux && !windows) return result('主机', 'Linux主机', '服务或系统声明 Linux/Unix 软件栈');
    if (/freebsd|openbsd|netbsd|solaris|\bunix\b/.test(text))
        return result('主机', 'Unix主机', '服务或系统声明 Unix');
    if (/(?:^|\s)(?:desktop|destop|laptop|notebook|workstation)[-_]/.test(names))
        return result('主机', 'Windows主机', '计算机名称提供 Windows 主机线索');
    if (/mysql|mariadb|postgres|mongodb|mssql|microsoft sql server|oracle database/.test(text))
        return result('服务器', '数据库服务', '协议或产品声明数据库服务');
    if (/redis|memcached/.test(text)) return result('服务器', '缓存服务', '协议或产品声明缓存服务');
    if (/elasticsearch|opensearch/.test(text)) return result('服务器', '搜索服务', '协议或产品声明搜索服务');
    if (/docker|kubernetes|containerd/.test(text)) return result('服务器', '容器服务', '产品声明容器管理服务');
    if (/\bcups\b|\bipp\b|ipps|printer/.test(text)) return result('主机', '打印服务', '协议或产品声明打印服务');
    if (/microsoft-ds|netbios-ssn|\bsmb\b|samba/.test(text)) return result('主机', '文件共享主机', '协议或产品声明文件共享');
    if (/\bhttp\b|https|nginx|apache|lighttpd|uvicorn|iis/.test(text))
        return result('服务器', 'Web服务', '协议或产品声明 Web 服务');
    if (/openssh|dropbear|\bssh\b|ms-wbt-server|remote desktop/.test(text))
        return result('主机', '远程管理主机', '协议或产品声明远程管理服务');
    if (/bind.*named|dnsmasq|microsoft dns/.test(text)) return result('服务器', 'DNS服务', '产品声明 DNS 服务');
    if (node.groupKey && !GENERIC.has(node.groupKey))
        return { type: node.type, category: node.groupKey, basis: identity.basis ?? [] };
    return { type: GENERIC.has(node.type) ? '主机' : node.type, category: node.type === '采集器' ? '采集视点' : '电脑主机', basis: [] };
}

const observationViews = new WeakMap();
function observationView(item) {
    let view = observationViews.get(item);
    if (view) return view;
    const services = (item.services ?? []).filter(service => service.method !== 'table' && (service.product || service.osType || service.deviceType || service.service));
    const attributes = item.attributes ?? {};
    const populated = Object.keys(attributes).length > 0;
    const record = { ...item, services };
    view = { record, signature: populated || services.length ? JSON.stringify({ attributes, services }) : '',
        weight: (populated ? 8 : 0) + Math.max(0, ...services.map(service =>
            (service.deviceType ? 12 : 0) + (service.osType ? 8 : 0) + (service.product ? 5 : 0) + (service.service ? 2 : 0))) };
    // Operation records are immutable. Reuse this small prepared view when the same
    // observation appears in later identity snapshots; the WeakMap retains no task.
    observationViews.set(item, view);
    observationViews.set(record, view);
    return view;
}

export function mergeIdentity(previous, current) {
    if (!previous || !current) return current ?? previous;
    const observations = [...(previous.observations ?? []), ...(current.observations ?? [])];
    const distinct = new Map();
    for (const item of observations) {
        const view = observationView(item);
        if (view.signature) distinct.set(view.signature, view);
    }
    const remembered = [...distinct.values()].map((view, index) => ({ view, index }))
        .sort((a, b) => b.view.weight - a.view.weight || b.index - a.index).slice(0, 32).sort((a, b) => a.index - b.index).map(entry => entry.view.record);
    return { ...previous, ...current, observations: remembered,
        products: [...new Set([...(previous.products ?? []), ...(current.products ?? [])])].slice(-32),
        os: current.os || previous.os || '', model: current.model || previous.model || '' };
}
