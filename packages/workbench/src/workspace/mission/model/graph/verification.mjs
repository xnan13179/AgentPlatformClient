// Candidate addresses have a recorded source, but no evidence of current reachability.
export function addressRecordSource(node) {
    const methods = node.discoveryMethods ?? [];
    const cached = methods.some(method => ['neighbor_inventory', 'neighbor_refresh', 'arp_probe'].includes(method));
    const named = methods.some(method => ['dns_cache', 'dns_ptr'].includes(method));
    return cached && named ? '缓存与名称记录' : cached ? '缓存地址记录' : named ? '名称解析记录' : '未证实的地址记录';
}
export function addressReview(node) {
    return { no_response: '已探测，未收到响应', limited: '探测受限', not_checked: '缺少探测记录' }[node.verification?.state] ?? '尚无补充探测记录';
}
