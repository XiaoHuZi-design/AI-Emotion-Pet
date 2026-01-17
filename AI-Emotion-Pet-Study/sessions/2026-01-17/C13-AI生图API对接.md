# C.13 AI生图API对接

## 会话时间
2026-01-17

## 核心问题
- 微信云函数无外网访问能力，无法直连 Gemini/GPT
- 需要找到国内可用的免费生图API

## 解决方案

### 最终API配置（优先级从高到低）
1. **智谱 CogView** (国内直连，免费额度)
   - URL: `https://open.bigmodel.cn/api/paas/v4/images/generations`
   - Model: `cogview-3-flash`

2. **Gemini** (需外网，备用)
   - URL: `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent`

3. **DALL-E** (需外网，备用)
   - URL: `https://api.openai.com/v1/images/generations`
   - Model: `dall-e-3`

### 云函数实现要点
- 三种不同API格式的适配（CogView/Gemini/DALL-E）
- 支持返回 base64 和 URL 两种图片格式
- 自动降级机制：主API失败自动尝试下一个
- 超时设置 60 秒

### 前端处理要点
- base64 图片需先写入临时文件再显示
- URL 图片可直接展示
- 预览和保存到相册功能

## 同步完成
- D.17 宠物表情随情绪变化（6种情绪对应6种猫咪表情）
- D.19 卡片生成与保存功能

## 研发卡点
- 智谱 CogView 生图质量一般，二次元风格表现有限
- 需外网才能使用 Gemini/DALL-E 高质量生图

## 验证结果
✅ 已解决 - 国内生图链路畅通

## 下一步建议
- D.20 历史记录存储
- E.24 社交分享功能
