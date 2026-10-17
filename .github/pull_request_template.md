## 改动目的与行为

<!-- 说明问题、修改后的行为，以及对会话、拓扑、执行轨迹和桌面/网页入口的影响。 -->

## 共享组件或接口改动（必填）

<!-- 无改动时写“无”。有改动时逐项列出文件、调用方、兼容性和回归结果。
关注 Shell、workspace、公共 CSS、domain、contracts、api-client、桌面桥接、任务存储、CI。
审核人和 main 合并规则由团队另行确定，本模板不代表已启用强制审批。 -->

## 验证

- [ ] npm test（含依赖及样式边界检查）
- [ ] npm run build && npm run build:web && npm run check:modules
- [ ] 页面或共享 UI 改动：test:desktop、test:web、test:modules
- [ ] 任务/传输变更：补充受影响的集成测试结果
- [ ] 已记录变更与已知限制，没有提交密钥、用户数据或二进制产物
