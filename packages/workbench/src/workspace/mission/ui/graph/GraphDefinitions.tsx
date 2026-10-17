import type { Investigation } from '../../model/types';
export default function GraphDefinitions({ cases }: {
    cases: Investigation[];
}) {
    return <defs>
    <pattern id="mission-grid" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#648cb5" opacity=".25"/></pattern>
    <filter id="link-glow"><feGaussianBlur stdDeviation="3"/></filter>
    {(cases.length ? cases : [undefined]).map(item => <marker key={item?.id ?? 'default'} id={'attack-arrow-' + (item?.id ?? 'default')} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5 0 10Z" fill={item?.color ?? '#c63c54'}/></marker>)}
  </defs>;
}
