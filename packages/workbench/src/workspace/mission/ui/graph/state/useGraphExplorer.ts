import { useState } from 'react';
export default function useGraphExplorer(reset: () => void) {
    const [query, setQuery] = useState(''), [group, setGroup] = useState(''), [page, setPage] = useState(0);
    const [focus, setFocus] = useState(false), [chainOnly, setChainOnly] = useState(false), [caseId, setCaseId] = useState('');
    const [groupOverview, setGroupOverview] = useState(false);
    function clear() { setGroup(''); setQuery(''); setPage(0); setFocus(false); reset(); }
    return { query, group, page, focus, chainOnly, caseId, groupOverview,
        resetOverview: () => setGroupOverview(false),
        search: (value: string) => { clear(); setQuery(value); setChainOnly(false); },
        expandGroup: (value: string) => { setGroup(value); setPage(0); setFocus(false); setChainOnly(false); setGroupOverview(!value); reset(); },
        backGroup: () => { setGroup(value => value.includes('/') ? value.slice(0, value.lastIndexOf('/')) : ''); setPage(0); setFocus(false); setChainOnly(false); setGroupOverview(true); reset(); },
        changePage: (value: number) => { setPage(value); reset(); },
        toggleFocus: () => setFocus(value => !value),
        toggleChain: () => { clear(); setChainOnly(value => !value); },
        selectCase: (value: string) => { clear(); setCaseId(value); if (!value)
            setChainOnly(false); } };
}
