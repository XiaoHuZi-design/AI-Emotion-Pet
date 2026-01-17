# B.8 云开发环境配置

## 会话时间
2026-01-17

## 核心问题
- 什么是云开发，为什么需要它
- 如何开通云开发
- 如何创建和调用云函数

## 已知程度
- 理解服务器概念："不断网在运行项目的平台"
- 未接触过云开发

## 解决方案

### 为什么需要云开发
| 功能 | 原因 |
|------|------|
| 调用 Gemini API | API密钥不能放前端，会被偷 |
| 保存用户数据 | 情绪记录需要存数据库 |
| 存储图片 | 生成的卡片需要云存储 |

### 开通步骤
1. 开发者工具顶部点击「云开发」按钮
2. 首次点击会提示开通，填写环境名称
3. 选择免费套餐，等待创建完成
4. 获取环境ID（如 `cloud1-3gwtmxaxc7e32854`）

### 项目配置
1. `project.config.json` 添加 `"cloudfunctionRoot": "cloudfunctions/"`
2. `app.js` 中初始化：
```javascript
wx.cloud.init({
  env: '你的环境ID',
  traceUser: true
})
```

### 云函数创建与部署
1. 在 `cloudfunctions` 目录创建函数文件夹
2. 包含 `index.js`（入口）和 `package.json`（依赖）
3. 右键 cloudfunctions 选择环境
4. 右键函数文件夹 →「上传并部署：云端安装依赖」

### 调用云函数
```javascript
wx.cloud.callFunction({
  name: '函数名',
  data: { /* 参数 */ }
}).then(res => {
  console.log(res.result)
})
```

## 验证结果
✅ 已解决 - 成功部署 testCloud 云函数并调用返回结果

## 研发卡点
- 首次部署提示「请选择云环境」→ 需先右键 cloudfunctions 文件夹选择环境

## 下一步建议
- 创建用于调用 Gemini API 的云函数
- 配置云数据库存储用户数据
