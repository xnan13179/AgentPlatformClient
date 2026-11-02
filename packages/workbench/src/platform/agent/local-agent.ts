import type { LocalAgentPort } from '../../../../contracts/src/local-agent';

export function localAgent(): LocalAgentPort {
    const bridge = (window as unknown as { tracegridAgent?: LocalAgentPort }).tracegridAgent;
    if (!bridge) throw Error('本机 Agent 目前通过 Electron 桌面客户端接入，请打开桌面应用。');
    return bridge;
}
