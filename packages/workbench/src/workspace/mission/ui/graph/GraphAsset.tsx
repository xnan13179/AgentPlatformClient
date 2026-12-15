/** Device geometry is presentation-only; graph selection and evidence stay shared. */
export default function GraphAsset({ type: deviceType, category = '', spatial }: {
    type: string;
    category?: string;
    spatial: boolean;
}) {
    const type = /数据库|缓存|搜索服务/.test(category) ? '数据库'
        : category === 'Web服务' || category === '容器服务' || category === 'DNS服务' ? '服务器' : deviceType;
    const symbols: Record<string, string> = {
        '打印机': 'M-10 -6V-16H10V-6M-14 9H-18V-6H18V9H14M-10 3H10V17H-10ZM9 -1H13',
        '摄像头': 'M-15 -10H8V8H-15ZM8 -6L18 -12V10L8 4M-5 8V16M-12 16H2',
        'NAS': 'M-16 -16H16V16H-16ZM-10 -10H-1V10H-10ZM4 -10H12V10H4',
        '未知设备': 'M0 -17L15 -8V9L0 18 -15 9V-8ZM-4 -5Q-4 -11 3 -9Q9 -5 1 0V4M1 10V11',
        '地址记录': 'M-13 -17H7L14 -10V17H-13ZM7 -17V-10H14M-7 -2H8M-7 5H8M-7 12H3',
        '防火墙': 'M0 -17L14 -10V0Q14 11 0 18Q-14 11 -14 0V-10ZM-10 -5H10M-12 1H12M-8 7H8M-3 -10V-5M4 -5V1M-3 1V7',
        '移动设备': 'M-10 -17H10V17H-10ZM-3 -12H3M-2 12H2',
        '无线AP': 'M-15 7H15V16H-15ZM0 7V-5M-10 -4Q0 -14 10 -4M-16 -10Q0 -26 16 -10',
        'IP电话': 'M-15 -13H15V15H-15ZM-7 -10V-3H10V-10ZM-8 3H-5M0 3H3M8 3H11M-8 9H-5M0 9H3M8 9H11',
        '媒体设备': 'M-16 -12H16V10H-16ZM-2 -6L7 -1 -2 5ZM-9 16H9M0 10V16',
    };
    const categorySymbols: Record<string, string> = {
        'Windows主机': 'M-12 -10L-2 -12V-1H-12ZM2 -13L13 -15V-1H2ZM-12 3H-2V14L-12 12ZM2 3H13V17L2 15Z',
        'Windows服务器': 'M-12 -10L-2 -12V-1H-12ZM2 -13L13 -15V-1H2ZM-12 3H-2V14L-12 12ZM2 3H13V17L2 15Z',
        'Linux主机': 'M-12 -8L-3 -1 -12 6M1 8H13',
        'Unix主机': 'M-12 -8L-3 -1 -12 6M1 8H13',
        'Mac主机': 'M-15 -10H15V9H-15ZM-19 13H19M-5 13H5',
        'Web服务': 'M0 -16A16 16 0 1 0 0 16A16 16 0 1 0 0 -16ZM-16 0H16M0 -16Q-12 0 0 16Q12 0 0 -16M-12 -9H12M-12 9H12',
        '容器服务': 'M-12 -10H-4V-2H-12ZM0 -10H8V-2H0ZM-12 2H-4V10H-12ZM0 2H8V10H0ZM-17 13H13L18 7',
        '文件共享主机': 'M-16 -10H-4L0 -5H16V14H-16ZM-8 4H8M3 -1L8 4 3 9',
        '打印服务': symbols['打印机'],
        'DNS服务': 'M0 -16A16 16 0 1 0 0 16A16 16 0 1 0 0 -16ZM-16 0H16M0 -16V16M-7 -9H7M-7 9H7',
        '远程管理主机': 'M-15 -12H15V9H-15ZM-8 -5L-2 0 -8 5M1 5H9M-8 15H8M0 9V15',
    };
    const icon = categorySymbols[category] || symbols[type] || (type === '网关' ? 'M0 -15L13 -9V1Q13 11 0 17Q-13 11 -13 1V-9Z M-6 0L-1 5 7 -5'
        : type === '交换机' ? 'M-15 -10H15V10H-15Z M-10 -4H-6M-2 -4H2M6 -4H10 M-10 4H-6M-2 4H2M6 4H10'
            : type === '数据库' ? 'M-13 -10C-13 -18 13 -18 13 -10V10C13 18 -13 18 -13 10Z M-13 -10C-13 -2 13 -2 13 -10 M-13 0C-13 8 13 8 13 0'
                : (type === '终端' || type === '主机') ? 'M-15 -12H15V8H-15Z M0 8V15M-8 15H8'
                    : type === '代理' ? 'M-13 -13H13V13H-13Z M-6 -6H6V6H-6Z M-19 -7H-13M-19 7H-13M13 -7H19M13 7H19'
                        : 'M-13 -15H13V15H-13Z M-8 -8H4M-8 0H4M-8 8H4');
    if (!spatial)
        return <g className="flat-asset"><rect className="device-card-shadow" x="-87" y="-39" width="174" height="80" rx="13"/><rect className="device-card" x="-86" y="-40" width="172" height="80" rx="13"/><path className="device-card-accent" d="M-72 -39H-36"/><rect className="device-icon-plate" x="-74" y="-25" width="38" height="50" rx="9"/><path className="asset-symbol" transform="translate(-55 0) scale(.85)" d={icon}/><circle className="device-status" cx="73" cy="-25" r="3"/></g>;
    if (type === '打印机') return <g className="node-cube printer-model">
        <ellipse className="device-floor-shadow" cy="32" rx="38" ry="11"/>
        <path className="cube-top" d="M-32 -12L-10 -25 33 -8 10 5Z"/><path className="cube-left" d="M-32 -12L10 5V27L-32 10Z"/><path className="cube-right" d="M10 5L33 -8V14L10 27Z"/>
        <path className="device-front" d="M-19 -19V-46L16 -32V-5ZM-20 9L7 20V40L-20 29Z"/>
        <path className="rack-slots" d="M-13 -35L10 -26M-13 -28L10 -19M-14 19L1 25M-14 25L1 31"/><circle className="asset-led" cx="24" cy="4" r="2"/>
    </g>;
    if (type === '摄像头') return <g className="node-cube camera-model">
        <ellipse className="device-floor-shadow" cy="34" rx="30" ry="9"/>
        <path className="cube-top" d="M-30 -24L-7 -38 30 -23 8 -8Z"/><path className="cube-left" d="M-30 -24L8 -8V15L-30 0Z"/><path className="cube-right" d="M8 -8L30 -23V1L8 15Z"/>
        <ellipse className="device-screen" cx="20" cy="-5" rx="7" ry="10" transform="rotate(30 20 -5)"/><path className="device-stand" d="M-5 10V29L-19 35H12L1 29V13"/>
    </g>;
    if (type === '移动设备') return <g className="node-cube mobile-model">
        <ellipse className="device-floor-shadow" cy="35" rx="26" ry="9"/>
        <path className="device-side" d="M-19 -43L-13 -47 23 -32V30L17 34Z"/>
        <path className="device-front" d="M-19 -43L17 -28V34L-19 19Z"/>
        <path className="device-screen" d="M-14 -33L12 -22V22L-14 11Z"/>
        <path className="asset-symbol" d="M-4 -31L3 -28M-4 19L3 22"/>
    </g>;
    if (type === '地址记录' || type === '未知设备') return <g className="node-cube record-model">
        <ellipse className="device-floor-shadow" cy="33" rx="27" ry="9"/>
        <path className="device-side" d="M-22 -40L-15 -44 28 -26V29L21 33Z"/><path className="device-front" d="M-22 -40L21 -22V33L-22 15Z"/>
        <path className="asset-symbol" transform="matrix(1 .4 0 1 0 -5)" d={icon}/>
    </g>;
    if (type === '数据库')
        return <g className="node-cube database-model"><ellipse className="device-floor-shadow" cx="0" cy="31" rx="35" ry="12"/><path className="database-body" d="M-28 -30V17C-28 34 28 34 28 17V-30Z"/><ellipse className="database-top" cy="-30" rx="28" ry="12"/><path className="database-band" d="M-28 -15C-28 2 28 2 28 -15M-28 1C-28 18 28 18 28 1M-28 17C-28 34 28 34 28 17"/><path className="database-shine" d="M-18 -23V15"/><circle className="asset-led" cx="19" cy="16" r="2"/></g>;
    if ((type === '终端' || type === '主机' || type === '媒体设备'))
        return <g className="node-cube terminal-model"><path className="device-side" d="M-29 -29L-22 -34 35 -23V17L28 23Z"/><path className="device-front" d="M-29 -29L28 -18V23L-29 12Z"/><path className="device-screen" d="M-23 -22L22 -13V15L-23 6Z"/>{categorySymbols[category] || type === '媒体设备' ? <path className="asset-symbol" transform="matrix(.9 .2 0 .75 0 -4)" d={icon}/> : <path className="screen-activity" d="M-17 -4L-10 -3 -5 -12 1 4 7 -2 17 0"/>}<path className="device-stand" d="M-5 17V31L-21 35 2 40 21 34 7 31V20"/></g>;
    const low = type === '交换机' || type === '代理' || type === '无线AP';
    const top = low ? -20 : -48, waist = low ? 0 : -23, bottom = low ? 19 : 32;
    return <g className={'node-cube ' + (low ? 'switch-model' : 'rack-model')}>
        <ellipse className="device-floor-shadow" cx="0" cy={bottom + 5} rx="39" ry="12"/>
        <path className="cube-top" d={`M0 ${top}L35 ${top + 18} 0 ${waist} -35 ${top + 18}Z`}/>
        <path className="cube-left" d={`M-35 ${top + 18}L0 ${waist}V${bottom}L-35 ${bottom - 18}Z`}/>
        <path className="cube-right" d={`M0 ${waist}L35 ${top + 18}V${bottom - 18}L0 ${bottom}Z`}/>
        <path className="device-seam" d={`M-35 ${bottom - 22}L0 ${bottom - 4} 35 ${bottom - 22}`}/>
        {type === 'NAS' ? <g><path className="rack-slots" d="M8 -6L15 -10V14L8 18ZM21 -13L28 -17V7L21 11Z"/><path className="asset-symbol" transform="matrix(.65 .35 0 .65 -17 -2)" d={icon}/></g> : low ? <g className="device-ports">{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${5 + i * 5} ${waist + 1 - i * 2.4}v6l3 -1.5v-6Z`}/>)}</g> : <><g transform="matrix(.74 .39 0 .74 -17 -2)"><path className="asset-symbol" d={icon}/></g><path className="rack-slots" d="M7 -6L28 -17M7 3L28 -8M7 12L28 1M7 21L28 10"/></>}
        <circle className="asset-led" cx="28" cy={low ? -1 : -17} r="2"/>
        {(type === '网关' || type === '无线AP') && <path className="gateway-aerial" d={type === '无线AP' ? 'M-17 -4V-27M-21 -28H-13M17 -4V-27M13 -28H21M-7 -22Q0 -29 7 -22' : 'M-17 -25V-47M-21 -48H-13M17 -25V-40M13 -41H21'}/>}
        {type === '代理' && <path className="agent-aerial" d="M0 -20V-39M-9 -33Q0 -45 9 -33M-15 -38Q0 -56 15 -38"/>}
    </g>;
}
