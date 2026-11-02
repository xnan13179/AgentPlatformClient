import { Play, FastForward, Layers, ShieldCheck, Package, ScanEye, X, ArrowRight } from 'lucide-react';
import { stages, stageId } from '../../../../../../domain/mission.mjs';
import type { useMission } from '../../state/useMission';
export default function StageGate({ mission: m }: {
    mission: ReturnType<typeof useMission>;
}) {
    if (m.session.remote || m.session.status !== 'paused' || !m.session.awaitingApproval || !m.stage)
        return null;
    const next = m.session.operations[m.session.completed];
    const remaining = m.session.operations.slice(m.session.completed).filter(op => stageId(op.stage) === m.stage!.id).length;
    const index = stages.findIndex(stage => stage.id === m.stage!.id);
    const Icon = ({ topology: Layers, health: ShieldCheck, deployment: Package, trace: ScanEye } as Record<string, typeof Layers>)[m.stage.id] ?? Layers;
    return <section className="stage-gate" data-stage={m.stage.id} aria-label="阶段执行确认">
        <div className="gate-heading"><span className="stage-emblem"><Icon size={19}/></span><div><small>STEP {String(index + 1).padStart(2, '0')} / 04</small><h2>{m.stage.label}</h2></div><span className="gate-count">{remaining} 项</span><button aria-label="暂不执行" title="暂不执行" onClick={m.cancel}><X size={14}/></button></div>
        <p className="stage-next"><span>接下来</span><strong>{next.title}</strong></p>
        <div className="stage-gate-actions"><button className="stage-primary" onClick={() => m.authorize('stage')}>执行本阶段<ArrowRight size={14}/></button><button className="stage-once" onClick={() => m.authorize('once')}><Play size={12}/>仅执行一步</button></div>
        <button className="stage-all" aria-label="完成整个流程" onClick={() => m.authorize('all')}><FastForward size={14}/><span>完成整个流程</span><small>剩余 {m.session.operations.length - m.session.completed} 步</small></button>
    </section>;
}
