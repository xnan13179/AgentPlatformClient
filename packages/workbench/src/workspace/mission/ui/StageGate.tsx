import { Play, ArrowUpRight, Radar, GitBranch, ShieldCheck, Package, ScanEye } from 'lucide-react';
import { stages } from '../../../../../domain/mission.mjs';
import type { useMission } from '../state/useMission';
export default function StageGate({ mission: m }: {mission: ReturnType<typeof useMission>}) {
    if (m.session.status !== 'paused' || !m.session.awaitingApproval || !m.stage) return null;
    const next=m.session.operations[m.session.completed];
    const remaining=m.session.operations.slice(m.session.completed).filter(op=>op.stage===m.stage!.id).length;
    const stageIndex=stages.findIndex(stage=>stage.id===m.stage!.id);
    const Icon=({discovery:Radar,topology:GitBranch,health:ShieldCheck,deployment:Package,trace:ScanEye} as Record<string,typeof Radar>)[m.stage.id]??Radar;
    return <section className="stage-gate" data-stage={m.stage.id} aria-label="阶段执行确认">
            <div className="stage-gate-title"><span className="stage-emblem"><Icon size={22}/></span><div><small>阶段 {String(stageIndex+1).padStart(2,'0')} <span>需要确认</span></small><h2>{m.stage.label}</h2></div><span className="stage-remaining"><b>{remaining}</b>项操作</span></div>
        <p className="stage-next"><span>下一步</span><strong>{next.title}</strong></p>
            <div className="stage-gate-actions"><button className="stage-primary" onClick={() => m.authorize('stage')}>执行本阶段<ArrowUpRight size={16}/></button><button className="stage-once" onClick={() => m.authorize('once')}><Play size={13}/>仅执行一步</button><button className="stage-cancel" onClick={m.cancel}>暂不执行</button></div>
    </section>;
}
