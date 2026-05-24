export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/entry/index',
    'pages/records/index',
    'pages/shopping/index',
    'pages/menu/index',
    'pages/profile/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '家庭小账本',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#7a8794',
    selectedColor: '#0d8f72',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页'
      },
      {
        pagePath: 'pages/entry/index',
        text: '记账'
      },
      {
        pagePath: 'pages/shopping/index',
        text: '买菜'
      },
      {
        pagePath: 'pages/menu/index',
        text: '菜单'
      },
      {
        pagePath: 'pages/profile/index',
        text: '我的'
      }
    ]
  }
})
