const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
function validate(key, model) {
    if (typeof key !== 'string' || key.trim().length < 8 || key.length > 1000 || /[\x00-\x1f\x7f]/.test(key))
        throw Error('API Key 格式无效。');
    if (typeof model !== 'string' || model.length > 160 || /[\x00-\x1f\x7f]/.test(model))
        throw Error('请填写有效的模型 ID。');
    return { key: key.trim(), model: model.trim() };
}
function parseModelEnv(content) {
    if (Buffer.byteLength(content, 'utf8') > 16384)
        throw Error('.env 不能超过 16 KB。');
    const values = {};
    for (const [index, raw] of content.replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
        const line = raw.trim();
        if (!line || line.startsWith('#'))
            continue;
        const equal = line.indexOf('='), name = line.slice(0, equal).trim();
        let value = line.slice(equal + 1).trim();
        if (equal < 0 || !['SILICONFLOW_API_KEY', 'SILICONFLOW_MODEL', 'HONEYAGENT_ALLOWED_CIDRS'].includes(name) || Object.hasOwn(values, name))
            throw Error(`.env 第 ${index + 1} 行不受支持或重复。`);
        if (value.startsWith('"') || value.startsWith("'")) {
            if (value.length < 2 || value.at(-1) !== value[0])
                throw Error(`.env 第 ${index + 1} 行引号不完整。`);
            value = value.slice(1, -1);
        }
        else if (/\s/.test(value))
            throw Error(`.env 第 ${index + 1} 行不支持行尾注释或未加引号的空白。`);
        if (/[\x00-\x1f\x7f]/.test(value) || value.length > 2000)
            throw Error(`.env 第 ${index + 1} 行格式无效。`);
        values[name] = value;
    }
    if (!values.SILICONFLOW_MODEL?.trim())
        throw Error('.env 尚未填写模型 ID。');
    return validate(values.SILICONFLOW_API_KEY, values.SILICONFLOW_MODEL);
}
function createCredentials({ directory, safeStorage, platform = process.platform }) {
    const file = path.join(directory, 'model-credentials.json');
    let current = { key: '', model: '', remember: false }, warning = '', queue = Promise.resolve();
    const canPersist = () => safeStorage.isEncryptionAvailable() && (platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text');
    const serial = fn => { const next = queue.then(fn); queue = next.catch(() => { }); return next; };
    async function persist(value) {
        if (!canPersist())
            throw Error('系统加密存储不可用，可取消“记住配置”后仅在本次会话使用。');
        const encrypted = await safeStorage.encryptStringAsync(JSON.stringify(value));
        fs.mkdirSync(directory, { recursive: true });
        const temp = file + '.' + randomUUID() + '.tmp';
        try {
            fs.writeFileSync(temp, JSON.stringify({ version: 1, encrypted: encrypted.toString('base64') }), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
            fs.renameSync(temp, file);
        }
        finally {
            if (fs.existsSync(temp))
                fs.unlinkSync(temp);
        }
    }
    function remove() { try {
        fs.unlinkSync(file);
    }
    catch (e) {
        if (e.code !== 'ENOENT')
            throw Error('无法清除已保存配置，请检查本机文件权限。');
    } }
    return {
        config: () => ({ configured: !!current.key, model: current.model, available: true, remember: current.remember, canPersist: canPersist(), warning }),
        get: () => ({ ...current }),
        load: () => serial(async () => {
            try {
                if (!fs.existsSync(file))
                    return;
                if (!canPersist() || fs.statSync(file).size > 16384)
                    throw Error('unavailable');
                const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
                if (saved.version !== 1 || typeof saved.encrypted !== 'string')
                    throw Error('format');
                const decrypted = await safeStorage.decryptStringAsync(Buffer.from(saved.encrypted, 'base64'));
                const value = JSON.parse(decrypted.result);
                const checked = validate(value.key, value.model);
                current = { ...checked, remember: true };
                warning = '';
                if (decrypted.shouldReEncrypt)
                    await persist(checked);
            }
            catch {
                warning = '已保存的配置暂时无法读取，请重新填写或清除配置；原文件已保留。';
            }
        }),
        configure: input => serial(async () => {
            if (!input || input.remember !== undefined && typeof input.remember !== 'boolean')
                throw Error('保存选项无效。');
            const next = validate(input.key === undefined ? current.key : input.key, input.model), remember = input.remember ?? current.remember;
            if (remember) {
                try {
                    await persist(next);
                }
                catch (e) {
                    if (!canPersist())
                        throw e;
                    throw Error('配置保存失败，请检查本机存储权限。');
                }
            }
            else
                remove();
            current = { ...next, remember };
            warning = '';
        }),
        clear: () => serial(async () => { remove(); current = { key: '', model: '', remember: false }; warning = ''; }),
    };
}
module.exports = { createCredentials, parseModelEnv };
