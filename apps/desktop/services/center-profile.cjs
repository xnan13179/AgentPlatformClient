const fs = require('node:fs/promises');
const path = require('node:path');

function validateProfile(profile) {
    if (profile.schemaVersion !== undefined && profile.schemaVersion !== 1) throw Error('控制中心配置版本无效');
    const url = new URL(profile.url);
    const secure = url.protocol === 'https:' || url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname);
    if (!secure || url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
        typeof profile.token !== 'string' || profile.token.length < 32 || profile.token.length > 8192)
        throw Error('控制中心地址或访问令牌无效；远程连接须使用 HTTPS。');
    return { schemaVersion: 1, url: url.origin, token: profile.token };
}

function createCenterProfile({ directory, safeStorage }) {
    const file = path.join(directory, 'center-connection.json');
    let cached;
    let writing = Promise.resolve();
    return {
        async load() {
            if (cached) return cached;
            let raw;
            try { raw = JSON.parse(await fs.readFile(file, 'utf8')); }
            catch (error) { if (error.code === 'ENOENT') return undefined; throw Error('控制中心连接设置无法读取，请在设置中重新保存。'); }
            if (!safeStorage.isEncryptionAvailable()) throw Error('系统凭据存储不可用，请检查桌面登录环境。');
            cached = validateProfile({ url: raw.url, token: safeStorage.decryptString(Buffer.from(raw.encryptedToken, 'base64')) });
            return cached;
        },
        save(raw, previous) {
            const operation = writing.then(async () => {
            if (!raw || typeof raw !== 'object' || Object.keys(raw).some(key => !['url', 'token'].includes(key))) throw Error('连接设置无效');
            const profile = validateProfile({ url: raw.url, token: raw.token || cached?.token || previous?.token });
            if (!safeStorage.isEncryptionAvailable()) throw Error('系统凭据存储不可用，无法保存访问令牌。');
            await fs.mkdir(directory, { recursive: true });
            const temporary = file + '.tmp';
            await fs.writeFile(temporary, JSON.stringify({ url: profile.url, encryptedToken: safeStorage.encryptString(profile.token).toString('base64') }), { mode: 0o600 });
            await fs.rename(temporary, file);
            cached = profile;
            return { url: profile.url, configured: true };
            });
            writing = operation.catch(() => {});
            return operation;
        }
    };
}
module.exports = { createCenterProfile, validateProfile };
