# B.9 基础页面布局

## 会话时间
2026-01-17

## 核心问题
- 如何创建多个页面
- 如何配置底部导航栏（TabBar）
- 如何实现二次元风格

## 已知程度
- 已掌握单页面结构
- 未接触多页面和导航配置

## 解决方案

### 页面规划
| 页面 | 路径 | 功能 |
|------|------|------|
| 首页 | pages/index/index | 宠物展示 + 情绪输入 |
| 历史 | pages/history/history | 情绪记录列表 |
| 我的 | pages/mine/mine | 个人中心 + 设置 |

### 创建新页面
每个页面需要 3 个文件：
- `页面名.js` - 逻辑
- `页面名.wxml` - 结构
- `页面名.wxss` - 样式

### TabBar 配置（app.json）
```json
"tabBar": {
  "color": "#999999",
  "selectedColor": "#FF6B9D",
  "list": [
    {
      "pagePath": "pages/index/index",
      "text": "宠物",
      "iconPath": "images/icon-pet.png",
      "selectedIconPath": "images/icon-pet-active.png"
    }
    // ... 其他页面
  ]
}
```

### 二次元风格配色
| 元素 | 颜色 |
|------|------|
| 主色（樱花粉） | #FF6B9D |
| 辅色（梦幻紫） | #A855F7 |
| 背景渐变 | #FFF0F5 → #F8F0FF |

### 样式技巧
- 渐变背景：`background: linear-gradient(...)`
- 渐变文字：`-webkit-background-clip: text`
- 浮动动画：`@keyframes bounce { 0%,100%{...} 50%{...} }`
- 圆角卡片：`border-radius: 40rpx`
- 柔和阴影：`box-shadow: 0 8rpx 40rpx rgba(255,107,157,0.2)`

## 验证结果
✅ 已解决 - 成功创建 3 个页面，底部导航可切换，二次元风格生效

## 研发卡点
- TabBar 图标必须小于 40KB，用户下载的图标过大（700KB-1MB）
- 临时解决：创建透明占位图标，后续替换

## 下一步建议
- 替换正式的小尺寸图标（81x81，<40KB）
- 完善各页面的交互功能
- 对接 Gemini API 实现 AI 对话
