import { Wrench } from 'lucide-react';
import type { AttackTool } from '../../model/types';
export default function ToolCatalog({ tools }: {
    tools?: AttackTool[];
}) {
    return <div className="tool-catalog">
    {tools?.length ? tools.map(tool => <article key={tool.id}>
      <Wrench size={15}/>
      <div>
        <h3>{tool.name}<small>{tool.category}</small></h3>
        <p>{tool.description}</p>
        <code>{tool.evidence}</code>
      </div>
    </article>) : <p>此历史任务未记录工具信息。</p>}
  </div>;
}
