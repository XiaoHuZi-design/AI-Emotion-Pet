// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV  // 使用当前云环境
})

// 云函数入口函数
exports.main = async (event, context) => {
  // event 是小程序端传过来的参数
  // context 包含调用信息（谁调用的、什么时间等）

  return {
    success: true,
    message: '云函数调用成功！',
    receivedData: event,  // 把收到的数据返回，方便测试
    time: new Date().toLocaleString()
  }
}
