import { defineConfig, type UserConfigExport } from '@tarojs/cli'
import devConfig from './dev'
import prodConfig from './prod'

export default defineConfig(async (merge) => {
  const config: UserConfigExport<'webpack5'> = {
    projectName: 'family-ledger-miniprogram',
    date: '2026-05-22',
    designWidth: 750,
    deviceRatio: {
      640: 2.34 / 2,
      750: 1,
      828: 1.81 / 2
    },
    sourceRoot: 'src',
    outputRoot: `dist/${process.env.TARO_ENV || 'weapp'}`,
    plugins: [],
    defineConstants: {},
    copy: {
      patterns: [],
      options: {}
    },
    framework: 'react',
    compiler: 'webpack5',
    mini: {
      postcss: {
        pxtransform: {
          enable: true,
          config: {}
        },
        cssModules: {
          enable: false,
          config: {
            namingPattern: 'module',
            generateScopedName: '[name]__[local]___[hash:base64:5]'
          }
        }
      }
    },
    h5: {
      publicPath: '/',
      staticDirectory: 'static',
      router: {
        mode: 'hash'
      },
      webpackChain(chain) {
        chain.performance
          .maxEntrypointSize(512000)
          .maxAssetSize(512000)
      },
      devServer: {
        host: '0.0.0.0',
        port: 10086,
        open: false
      }
    }
  }

  if (process.env.NODE_ENV === 'production') {
    return merge({}, config, prodConfig)
  }

  return merge({}, config, devConfig)
})
