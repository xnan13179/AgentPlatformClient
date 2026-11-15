import type { Session } from '../../../../contracts/src/mission';
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
export const MISSION_STORAGE_KEY: string;
export const SYNTHETIC_ARCHIVE_KEY: string;
export function isSyntheticMission(session: Session): boolean;
export function freshMission(id: string): Session;
export function restoreMissions(storage: StoragePort, createId: () => string): {
    sessions: Session[];
    error: string;
};
export function saveMissions(storage: StoragePort, sessions: Session[], recoveryError?: string): string;
