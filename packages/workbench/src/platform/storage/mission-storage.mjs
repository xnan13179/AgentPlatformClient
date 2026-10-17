export const MISSION_STORAGE_KEY = 'honeyagent.mission.v1';
export function freshMission(id) {
    return { id, title: '新任务', scope: '', note: '', status: 'draft', completed: 0, operations: [], messages: [] };
}
export function restoreMissions(storage, createId) {
    try {
        const raw = storage.getItem(MISSION_STORAGE_KEY);
        if (!raw)
            return { sessions: [freshMission(createId())], error: '' };
        const sessions = JSON.parse(raw);
        if (!Array.isArray(sessions) || !sessions.length || sessions.some(session => !session.id || !Array.isArray(session.operations) || !Array.isArray(session.messages) ||
            !Number.isInteger(session.completed) || session.completed < 0 || session.completed > session.operations.length))
            throw Error();
        return { sessions: sessions.map(session => ({ ...session, runAll: false,
                status: session.status === 'running' ? 'paused' : session.status,
                awaitingApproval: session.status === 'running' ? true : session.awaitingApproval })), error: '' };
    }
    catch {
        // Reading errors never clear, replace or silently migrate the original record.
        return { sessions: [freshMission(createId())], error: '任务记录读取失败，原数据已保留。' };
    }
}
export function saveMissions(storage, sessions, recoveryError = '') {
    if (recoveryError)
        return recoveryError;
    try {
        storage.setItem(MISSION_STORAGE_KEY, JSON.stringify(sessions));
        return '';
    }
    catch {
        return '本机存储失败，最新记录尚未保存。';
    }
}
