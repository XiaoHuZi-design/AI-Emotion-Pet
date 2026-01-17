# B.10 小程序权限申请

## 会话时间
2026-01-17

## 核心问题
- 如何申请用户权限（相册、用户信息等）
- 如何处理用户拒绝权限的情况
- 如何用 Canvas 生成图片

## 已知程度
- 已完成基础页面布局
- 未接触过权限申请和 Canvas

## 解决方案

### 1. 权限声明（app.json）
```json
"permission": {
  "scope.writePhotosAlbum": {
    "desc": "用于保存情绪卡片到相册"
  }
}
```

### 2. 保存图片到相册
```javascript
wx.saveImageToPhotosAlbum({
  filePath: '图片路径',
  success: () => { /* 保存成功 */ },
  fail: (err) => {
    // 用户拒绝了权限，引导去设置页
    if (err.errMsg.includes('auth deny')) {
      wx.showModal({
        title: '需要相册权限',
        content: '请在设置中允许访问相册',
        confirmText: '去设置',
        success: (res) => {
          if (res.confirm) wx.openSetting()
        }
      })
    }
  }
})
```

### 3. Canvas 生成图片
```javascript
// 1. wxml 中添加隐藏的 canvas
<canvas canvas-id="cardCanvas" style="position: fixed; left: -999px;"></canvas>

// 2. js 中绘制
const ctx = wx.createCanvasContext('cardCanvas')
ctx.setFillStyle('#FF6B9D')     // 设置颜色
ctx.fillRect(0, 0, 300, 200)    // 画矩形
ctx.setFillStyle('#ffffff')
ctx.setFontSize(24)
ctx.fillText('文字内容', x, y)  // 画文字
ctx.draw(false, () => {
  // 绘制完成后导出图片
  wx.canvasToTempFilePath({
    canvasId: 'cardCanvas',
    success: (res) => {
      // res.tempFilePath 就是图片路径
    }
  })
})
```

### 避坑要点
- 下载外网图片需要配置合法域名，或勾选「不校验合法域名」
- Canvas 生成图片不受域名限制，更可靠
- `ctx.draw()` 后需要 setTimeout 等待绘制完成再导出

## 验证结果
✅ 已解决 - 成功生成图片并保存到相册，权限申请流程正常

## 研发卡点
- 首次用网络图片测试时下载失败（域名限制）
- 改用 Canvas 本地生成图片解决

## 下一步建议
- 对接 Gemini API 实现 AI 对话
- 将 Canvas 生成逻辑用于生成情绪卡片
