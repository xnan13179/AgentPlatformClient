import type { Investigation } from '../../model/types';
export default function AttributionDetails({ value }: {
    value: Investigation;
}) {
    const sections = [
        { title: '攻击归因', result: value.attribution, clues: value.attribution?.clues },
        { title: '家族归类', result: value.family, clues: value.family?.traits },
    ];
    return <div className="chain-attribution">
    {sections.map(({ title, result, clues }) => <article key={title}>
      <h3>{title}</h3>
      <strong>{result?.conclusion ?? '等待分析'}</strong>
      <small>{result?.confidence}</small>
      {result && <>
        <ul>{clues?.map(clue => <li key={clue}>{clue}</li>)}</ul>
        <details open>
          <summary>证据缺口</summary>
          <ul>{result.gaps.map(gap => <li key={gap}>{gap}</li>)}</ul>
        </details>
        <small>{result.evidence.join(' · ')}</small>
      </>}
    </article>)}
  </div>;
}
