export function validateScope(value) {
    const text = value.trim();
    const parts = text.split('/');
    if (parts.length > 2 || !/^\d{1,3}(\.\d{1,3}){3}$/.test(parts[0]) || parts[0].split('.').some(n => Number(n) > 255))
        return '请输入 IPv4 主机地址或网段，例如 192.0.2.0/24';
    if (parts.length === 2 && (!/^\d{1,2}$/.test(parts[1]) || Number(parts[1]) > 32))
        return '网段前缀应在 0–32 之间';
    return '';
}
