export class ApiError extends Error {
  constructor(message, status = 0) { super(message); this.status = status; }
}

export function normalizeServerUrl(input) {
  const url = new URL(input);
  if (url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' || url.protocol === 'http:' && url.hostname === '127.0.0.1')) {
    throw new Error('使用 HTTPS 服务地址，或本机 http://127.0.0.1:8000。');
  }
  return url.href.replace(/\/$/, '');
}

export async function consumeRunEvents(body, onEvent) {
  const reader = body.getReader(), decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, {stream: true});
      if (buffer.length > 2 * 1024 * 1024) throw new ApiError('事件数据过大。');
      let match;
      while ((match = /\r?\n\r?\n/.exec(buffer))) {
        const frame = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
        if (!data) continue;
        const event = JSON.parse(data);
        if (!Number.isInteger(event.sequence) || event.sequence < 1 || typeof event.text !== 'string') throw new ApiError('服务端事件格式无效。');
        await onEvent(event);
      }
    }
    // An incomplete frame is replayed after the last acknowledged event on reconnect.
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export class RunClient {
  constructor(base, token, fetcher = fetch) {
    this.base = normalizeServerUrl(base); this.token = token; this.fetcher = fetcher.bind(globalThis);
  }
  async request(path, init = {}) {
    const signal = init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(15000);
    const response = await this.fetcher(this.base + path, {...init, signal, headers: {
      Authorization: 'Bearer ' + this.token, 'Content-Type': 'application/json', ...init.headers,
    }});
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      const detail = typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? data.detail.slice(0,3).map(e=>(Array.isArray(e.loc)?e.loc.filter(k=>k!=='body').join('.')+': ':'')+(typeof e.msg==='string'?e.msg:'字段无效')).join('；') : '';
      throw new ApiError(response.status === 401 ? '访问令牌无效。' : detail || '服务端请求失败：HTTP ' + response.status, response.status);
    }
    return response;
  }
  async worker() { return (await this.request('/api/v1/worker')).json(); }
  async agents() { return (await this.request('/api/v1/agents')).json(); }
  async createAgent(body) { return (await this.request('/api/v1/agents', {method:'POST',body:JSON.stringify(body)})).json(); }
  async revokeAgent(id) { return (await this.request('/api/v1/agents/'+encodeURIComponent(id)+'/revoke',{method:'POST'})).json(); }
  async previewAgentInventory(body) { return (await this.request('/api/v1/agent-inventories/preview',{method:'POST',body:JSON.stringify(body)})).json(); }
  async createAgentInventory(body) { return (await this.request('/api/v1/agent-inventories',{method:'POST',body:JSON.stringify(body)})).json(); }
  async previewInventory(body) { return (await this.request('/api/v1/inventories/preview', {method:'POST',body:JSON.stringify(body)})).json(); }
  async createInventory(body) { return (await this.request('/api/v1/inventories', {method:'POST',body:JSON.stringify(body)})).json(); }
  async previewCollection(body) { return (await this.request('/api/v1/collections/preview', {method:'POST',body:JSON.stringify(body)})).json(); }
  async createCollection(body) { return (await this.request('/api/v1/collections', {method:'POST',body:JSON.stringify(body)})).json(); }
  async list(conversationId) { return (await this.request('/api/v1/runs?conversationId=' + encodeURIComponent(conversationId))).json(); }
  async get(id) { return (await this.request('/api/v1/runs/' + encodeURIComponent(id))).json(); }
  async create(body) { return (await this.request('/api/v1/runs', {method: 'POST', body: JSON.stringify(body)})).json(); }
  async observations(id, body) { return (await this.request('/api/v1/runs/' + encodeURIComponent(id) + '/observations', {method: 'POST', body: JSON.stringify(body)})).json(); }
  async previewObservations(id, body) { return (await this.request('/api/v1/runs/' + encodeURIComponent(id) + '/observations/preview', {method:'POST',body:JSON.stringify(body)})).json(); }
  async retryAnalysis(id, batchId, body) { return (await this.request('/api/v1/runs/' + encodeURIComponent(id) + '/observations/' + encodeURIComponent(batchId) + '/retry', {method: 'POST', body: JSON.stringify(body)})).json(); }
  async command(id, body) { return (await this.request('/api/v1/runs/' + encodeURIComponent(id) + '/commands', {method: 'POST', body: JSON.stringify(body)})).json(); }
  async watch(id, after, onEvent, signal) {
    const response = await this.request('/api/v1/runs/' + encodeURIComponent(id) + '/events?after=' + after, {signal});
    if (!response.body) throw new ApiError('事件流没有返回内容。');
    await consumeRunEvents(response.body, onEvent);
  }
}
