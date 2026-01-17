# C.11 AI文本接口对接

## 会话时间
2026-01-17 15:00 - 15:40

## 核心问题
- 如何在微信小程序云函数中调用多个AI API（豆包、Gemini）
- 云函数超时问题排查与解决
- API优先级配置

## 已知程度
- 学习者已完成B模块（小程序基础搭建）
- 对API调用有基础认知，但未实际操作过云函数调用外部API

## 解决方案

### 1. 创建aiChat云函数
位置：`cloudfunctions/aiChat/index.js`

核心结构：
```javascript
// API配置（豆包优先，Gemini备用）
const API_CONFIG = {
  gemini: { key: '...', url: '...' },
  doubao: { key: '...', url: '...', model: '...' }
}

// 按优先级依次尝试
const providers = ['doubao', 'gemini']
for (const provider of providers) {
  try {
    const result = await callAI(provider, prompt)
    return { success: true, reply: result }
  } catch (error) {
    continue  // 失败则尝试下一个
  }
}
```

### 2. 解决云函数超时问题
创建 `cloudfunctions/aiChat/config.json`：
```json
{
  "timeout": 30,
  "memory": 256
}
```
**关键点**：默认超时仅3秒，API调用需要更长时间，必须增加超时配置。

### 3. 前端调用
```javascript
wx.cloud.callFunction({
  name: 'aiChat',
  data: { mood: currentMood, message: inputText }
}).then(res => {
  this.setData({ greeting: res.result.reply })
})
```

## 验证结果
已解决 - AI对话功能正常工作，粉色气泡框能显示AI回复

## 研发卡点记录
1. **超时问题**：云函数默认3秒超时，需要创建config.json增加到30秒
2. **Gemini国内访问**：可能被墙，建议国内API优先
3. **模型ID确认**：豆包需要使用正确的模型ID或接入点ID

## 避坑要点
- 云函数config.json修改后必须重新部署才能生效
- 使用https模块发起请求时，timeout需要手动处理
- 多API fallback机制可以提高可用性

## 下一步建议
- C.13 Gemini生图API对接（生成宠物卡片图片）
- 优化提示词，让AI回复更加个性化

## 涉及文件
- cloudfunctions/aiChat/index.js（云函数主逻辑）
- cloudfunctions/aiChat/config.json（超时配置）
- cloudfunctions/aiChat/package.json（依赖配置）
- pages/index/index.js（前端调用逻辑）
- pages/index/index.wxml（UI结构）
- pages/index/index.wxss（样式）
