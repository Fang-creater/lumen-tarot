import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

rmSync(fileURLToPath(new URL('../mobile/dist', import.meta.url)), { recursive: true, force: true })
console.log('cleaned mobile/dist')
