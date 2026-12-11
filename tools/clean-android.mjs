import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

rmSync(fileURLToPath(new URL('../android/app/src/main/assets/public', import.meta.url)), {
  recursive: true,
  force: true,
})
console.log('cleaned android web assets')
