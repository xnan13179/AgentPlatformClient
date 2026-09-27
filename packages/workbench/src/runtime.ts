declare const __HONEYAGENT_BROWSER__: boolean;
/** Browser handoff excludes desktop/service controls; desktop remains the default. */
export const browserOnly = typeof __HONEYAGENT_BROWSER__ !== 'undefined' && __HONEYAGENT_BROWSER__;
