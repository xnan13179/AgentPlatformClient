export const MISSION_STORAGE_KEY = 'honeyagent.mission.v1';
export const SYNTHETIC_ARCHIVE_KEY = 'tracegrid.mission.synthetic-archive.v1';

export function isSyntheticMission(session) {
    return !session.remote && session.operations.some(operation =>
        /合成|模拟|synthetic|mock/i.test(operation.source || '') ||
        /^SIM-/.test(operation.evidence || '') ||
        /合成|模拟|synthetic|mock/i.test(operation.change?.node?.source || ''));
}
export function freshMission(id) {
    return { id, title: '新任务', scope: '', note: '', status: 'draft', completed: 0, operations: [], messages: [] };
}
export function restoreMissions(storage, createId) {
    try {
        const raw = storage.getItem(MISSION_STORAGE_KEY);
        if (!raw)
            return { sessions: [freshMission(createId())], error: '' };
        let sessions = JSON.parse(raw);
        if (!Array.isArray(sessions) || !sessions.length || sessions.some(session => !session.id || !Array.isArray(session.operations) || !Array.isArray(session.messages) ||
            !Number.isInteger(session.completed) || session.completed < 0 || session.completed > session.operations.length))
            throw Error();
        const synthetic = sessions.filter(isSyntheticMission);
        if (synthetic.length) {
            // The user removed demo support. Archive only explicitly synthetic records before removing them from the task list.
            // If either storage write fails, keep the original task payload and stop automatic saving.
            const archived = JSON.parse(storage.getItem(SYNTHETIC_ARCHIVE_KEY) || '[]');
            if (!Array.isArray(archived)) throw Error();
            const records = new Map(archived.map(session => [session.id, session]));
            synthetic.forEach(session => records.set(session.id, session));
            storage.setItem(SYNTHETIC_ARCHIVE_KEY, JSON.stringify([...records.values()]));
            sessions = sessions.filter(session => !isSyntheticMission(session));
            if (!sessions.length) sessions = [freshMission(createId())];
            storage.setItem(MISSION_STORAGE_KEY, JSON.stringify(sessions));
        }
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
