import { useState } from 'react';
export default function useGraphExplorer(reset: () => void) {
    const [query, setQuery] = useState(''), [group, setGroup] = useState(''), [page, setPage] = useState(0);
    const [focus, setFocus] = useState(false), [chainOnly, setChainOnly] = useState(false), [caseId, setCaseId] = useState('');
    function clear() { setGroup(''); setQuery(''); setPage(0); setFocus(false); reset(); }
    return { query, group, page, focus, chainOnly, caseId,
        search: (value: string) => { clear(); setQuery(value); setChainOnly(false); },
        expandGroup: (value: string) => { clear(); setGroup(value); setChainOnly(false); },
        changePage: (value: number) => { setPage(value); reset(); },
        toggleFocus: () => setFocus(value => !value),
        toggleChain: () => { clear(); setChainOnly(value => !value); },
        selectCase: (value: string) => { clear(); setCaseId(value); if (!value)
            setChainOnly(false); } };
}
