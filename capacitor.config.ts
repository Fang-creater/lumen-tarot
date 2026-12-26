import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.fangcreater.lumen',
  appName: '微光塔罗',
  webDir: 'mobile/dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0d0d20',
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
}

export default config
