import { buildStory } from './build-story.mjs';
export function createSupplyChainInvestigation(nodes) {
    return buildStory({
        nodes, required: ['mail', 'office2', 'auth', 'bastion', 'git', 'ci', 'registry'], id: 'supply',
        title: '邮件来源与构建发布关联链', color: '#b66b12',
        origin: { id: 'supply-origin', name: '邮件投递来源', ip: '203.0.113.124', type: '外部来源' },
        destination: { id: 'supply-egress', name: '构建出站目的', ip: '198.51.100.146', type: '外部目的' },
        tools: [
            { id: 'mail-client', name: '邮件客户端', category: '初始访问', description: '合成邮件投递与办公访问记录。' },
            { id: 'token-client', name: '会话客户端', category: '身份访问', description: '会话令牌使用样例，未采集真实凭据。' },
            { id: 'ssh-client', name: 'SSH 客户端', category: '远程管理', description: '合成堡垒机访问与代码服务访问序列。' },
            { id: 'git-client', name: 'Git 客户端', category: '代码访问', description: '仓库访问与构建任务的候选关联记录。' },
            { id: 'runner', name: '构建执行器', category: '自动化流程', description: '仅描述构建与制品访问事件，不运行流水线。' },
            { id: 'https-client', name: 'HTTPS 客户端', category: '出站通信', description: '制品服务到外部目的的合成连接记录。' },
        ],
        rows: [
            [4, '外部邮件投递', 'origin', 'mail', '登记来源地址与邮件服务接收事件', 'mail-client', '入口访问', 'SMTP / 25'],
            [16, '办公邮件访问', 'mail', 'office2', '邮件样例与办公终端访问记录建立候选关联', 'mail-client', '入口访问', 'HTTPS / 443'],
            [25, '会话令牌使用', 'office2', 'office2', '办公进程出现会话客户端活动样例', 'token-client', '身份访问', '进程事件'],
            [39, '身份服务认证', 'office2', 'auth', '办公会话访问共享身份服务，保留主体关联缺口', 'token-client', '身份访问', 'HTTPS / 443'],
            [57, '堡垒会话访问', 'auth', 'bastion', '身份认证样例与堡垒会话建立时间关联', 'ssh-client', '横向访问', 'SSH / 22'],
            [78, '代码仓库访问', 'bastion', 'git', '堡垒会话主体访问代码仓库', 'git-client', '代码访问', 'SSH / 22'],
            [102, '构建任务关联', 'git', 'ci', '代码提交样例与自动构建任务建立候选关联', 'runner', '自动化执行', '构建事件'],
            [128, '制品仓库访问', 'ci', 'registry', '构建执行器登记制品读取与推送样例', 'runner', '自动化执行', 'HTTPS / 443'],
            [153, '制品出站连接', 'registry', 'egress', '登记制品服务与外部目的的候选出站连接', 'https-client', '出站关联', 'HTTPS / 443'],
        ],
        summary: '外部邮件、办公身份、堡垒会话、代码仓库与构建发布已建立候选时序关联；与远程接入链共享身份服务，不据此推断同一攻击者。',
    });
}
