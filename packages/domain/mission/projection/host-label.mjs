// Labels for the canvas. They describe evidence quality and do not upgrade a guess into a confirmed identity.
const NOISE = /workgroup|msbrowse|_tcp\.|_udp\.|dns-sd|_services|printer\._|ipp\._|smb\._|device-info|airplay|raop|companion|nvstream|http-alt|_http\./i;

export function cleanNames(node) {
    const raw = [...(node.hostnames ?? []), ...(node.identity?.observations ?? []).flatMap(item => item.attributes?.computerName ? [String(item.attributes.computerName)] : [])];
    return [...new Set(raw.filter(name => typeof name === 'string' && name && !/[\u0000-\u001f]/.test(name) && !NOISE.test(name) && name !== node.ip)
        .map(name => name.replace(/\.local\.?$/i, '').replace(/\.$/, '')))];
}

export function announcedPrinter(node) {
    const own = (node.hostnames ?? []).find(name => /^HP [^@]+?\s*\([0-9A-Fa-f]{4,}\)\./.test(name));
    return own ? own.split('._')[0].replace(/\s*\([0-9A-Fa-f]+\)\s*$/, '').trim() : '';
}

const ONLINE = '这台设备最可能是一台在线主机。';

function evidenceText(node) {
    const identity = node.identity ?? {};
    const services = Array.isArray(node.services) ? node.services : [];
    return [services.join(' '), (identity.products ?? []).join(' '), identity.summary ?? '', identity.os ?? '', (node.hostnames ?? []).join(' ')].join(' ').toLowerCase();
}

function computerLabel(names) {
    const marked = names.find(name => /(?:^|[-_])(?:desktop|destop|laptop|notebook|workstation)(?:[-_]|$)|(?:^|[-_])pc$|^pc[-_]|macbook|imac|iphone|ipad/i.test(name));
    return marked || names.find(name => !name.includes('.') && !/^[0-9.]+$/.test(name)) || '';
}

function computerNote(name, evidence) {
    const windowsBanner = /\bwindows\b|msrpc/.test(evidence);
    const linuxBanner = /ubuntu|debian|\blinux\b|samba smbd|\bcups\b/.test(evidence);
    const windowsName = /^(?:desktop|laptop)-/i.test(name);
    const windows = (windowsBanner || windowsName) && !linuxBanner;
    const linux = linuxBanner && !windowsBanner;
    const system = windows ? 'Windows' : linux ? 'Linux' : '';
    return (system ? system + ' ' : '') + '主机 · ' + name;
}

function deviceNote(evidence) {
    if (/comware|switch sshd|cisco.*switch|procurve|switchos/.test(evidence))
        return '这台设备最可能是交换机。';
    if (/openwrt|linksys|routeros|fortigate|pfsense|internetgateway/.test(evidence))
        return '这台设备最可能是网关。';
    return '';
}

function serviceNote(evidence) {
    if (/openssh/.test(evidence)) {
        if (/\bwindows\b/.test(evidence) && !/ubuntu|debian/.test(evidence))
            return '这台设备最可能是运行 OpenSSH 的 Windows 主机。';
        if (/ubuntu|debian|\blinux\b/.test(evidence))
            return '这台设备最可能是运行 OpenSSH 的 Linux 主机。';
        return '这台设备最可能是运行 OpenSSH 的主机。';
    }
    if (/nginx/.test(evidence))
        return /\bwindows\b|msrpc/.test(evidence) && !/ubuntu|debian/.test(evidence) ? '这台设备最可能是运行 nginx 的 Windows 主机。' : '这台设备最可能是运行 nginx 的主机。';
    if (/\bwindows\b|msrpc/.test(evidence))
        return '这台设备最可能是一台 Windows 主机。';
    if (/mysql/.test(evidence))
        return '这台设备最可能是运行 MySQL 的主机。';
    if (/lighttpd|uvicorn|microsoft httpapi/.test(evidence))
        return '这台设备最可能是运行 Web 服务的主机。';
    return '';
}

export function displayHost(node) {
    const names = cleanNames(node);
    const printer = announcedPrinter(node);
    const computer = computerLabel(names);
    const evidence = evidenceText(node);
    const title = computer || (node.name && node.name !== node.ip ? node.name : node.ip);
    if (node.observationState === 'candidate' && node.discoveryMethods?.includes('passive_subdomain_discovery'))
        return { title: names[0] || (node.name && node.name !== node.ip ? node.name : node.ip), grade: 'address',
            note: '公开证书域名线索 · 尚未确认在线', names };
    if (node.observationState === 'candidate')
        return { title, grade: 'address', note: '地址记录 · 本次未收到响应', names };
    if (printer)
        return { title: printer, grade: 'device', note: '打印机 · ' + printer, names: [printer, ...names.filter(name => name !== printer)] };
    if (node.type === '打印机' && node.identity?.model)
        return { title, grade: 'device', note: '打印机 · ' + node.identity.model, names };
    if (node.identity?.category)
        return { title, grade: node.identity.confidence === 'identified' ? 'identified' : node.identity.basis?.length ? 'declared' : 'address',
            note: node.identity.summary || node.identity.category, names };
    const role = deviceNote(evidence);
    if (role)
        return { title, grade: 'device', note: role, names };
    if (computer)
        return { title: computer, grade: 'name', note: computerNote(computer, evidence), names };
    const service = serviceNote(evidence);
    if (service)
        return { title, grade: 'service', note: service, names };
    return { title, grade: 'address', note: ONLINE, names };
}

const SERVICE_RANK = { named: 3, guess: 2, wrapped: 1, open: 0 };
const SERVICE_PURPOSE = [
    [/cups|ipp\b|ipps|网络打印/, '共享打印机'],
    [/jetdirect|pdl-datastream|\bprinter\b|打印端口|打印服务|打印数据流/, '打印'],
    [/netbios-ns/, '报电脑名'],
    [/mdns/, '发现身边设备'],
    [/ws-discovery|ssdp/, '发现设备'],
    [/microsoft-ds|netbios-ssn|samba|smbd/, '共享文件夹'],
    [/ms-wbt-server|terminal service/, '远程桌面'],
    [/ssh|dropbear/, '远程登录'],
    [/telnet/, '远程登录'],
    [/\bdomain\b|\bdns\b/, '域名解析'],
    [/https/, '加密网页'],
    [/http-proxy/, '网页代理'],
    [/http\b|nginx|lighttpd|uvicorn|httpapi/, '网页'],
    [/mysql/, '数据库'],
    [/ftp/, '传文件'],
    [/msrpc|rpcbind/, '远程调用'],
];

function servicePurpose(text) {
    const found = SERVICE_PURPOSE.find(([pattern]) => pattern.test(text.toLowerCase()));
    return found ? found[1] : '';
}

export function serviceLines(services) {
    if (!Array.isArray(services))
        return [];
    const best = new Map();
    for (const raw of services) {
        if (typeof raw !== 'string' || !raw.trim())
            continue;
        const [portText, ...rest] = raw.split(' · ');
        const port = portText.trim();
        const kind = /tcpwrapped/i.test(raw) ? 'wrapped' : raw.includes('端口推定') ? 'guess' : rest.length ? 'named' : 'open';
        const detail = rest.join(' · ').replace(/tcpwrapped/ig, '').replace(/\s+/g, ' ').trim();
        const printName = { jetdirect: 'HP JetDirect 打印端口', ipp: '网络打印 IPP', ipps: '加密网络打印', printer: '打印服务', 'pdl-datastream': '打印数据流' }[detail.toLowerCase()];
        const line = { port, detail: printName || detail, kind, purpose: servicePurpose(raw + ' ' + detail) };
        const previous = best.get(port);
        if (!previous || SERVICE_RANK[kind] > SERVICE_RANK[previous.kind] || (kind === previous.kind && detail.length > previous.detail.length))
            best.set(port, line);
    }
    return [...best.values()];
}

export const GRADE_LABEL = {
    identified: '已识别',
    device: '设备声明',
    declared: '系统声明',
    service: '服务声明',
    name: '名称线索',
    guess: '端口推定',
    address: '仅响应',
};
