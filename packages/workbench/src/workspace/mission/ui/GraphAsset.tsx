/** Device silhouettes stay independent from graph coordinates and selection. */
export default function GraphAsset({ type, spatial }: { type: string; spatial: boolean }) {
    const icon = type === '网关' ? 'M0 -15L13 -9V1Q13 11 0 17Q-13 11 -13 1V-9Z M-6 0L-1 5 7 -5'
        : type === '交换机' ? 'M-15 -10H15V10H-15Z M-10 -4H-6M-2 -4H2M6 -4H10 M-10 4H-6M-2 4H2M6 4H10'
        : type === '数据库' ? 'M-13 -10C-13 -18 13 -18 13 -10V10C13 18 -13 18 -13 10Z M-13 -10C-13 -2 13 -2 13 -10 M-13 0C-13 8 13 8 13 0'
        : type === '终端' ? 'M-15 -12H15V8H-15Z M0 8V15M-8 15H8'
        : type === '代理' ? 'M-13 -13H13V13H-13Z M-6 -6H6V6H-6Z M-19 -7H-13M-19 7H-13M13 -7H19M13 7H19'
        : 'M-13 -15H13V15H-13Z M-8 -8H4M-8 0H4M-8 8H4';
    return spatial ? <g className="node-cube">
        <path className="cube-top" d="M0 -42L32 -24 0 -6 -32 -24Z"/>
        <path className="cube-left" d="M-32 -24L0 -6V30L-32 12Z"/>
        <path className="cube-right" d="M0 -6L32 -24V12L0 30Z"/>
        <path className="cube-seam" d="M-32 -16L0 2 32 -16M-32 4L0 22 32 4"/>
        <g transform="matrix(.72 .4 0 .72 -16 -3)"><path className="asset-symbol" d={icon}/></g>
        <path className="cube-detail" d="M7 3L24 -7M7 11L24 1M7 19L24 9"/>
        <circle className="asset-led" cx="24" cy="-12" r="2"/>
    </g> : <g className="flat-asset"><path className="asset-hex" d="M0 -36L31 -18V18L0 36 -31 18V-18Z"/><path className="asset-symbol" d={icon}/></g>;
}
