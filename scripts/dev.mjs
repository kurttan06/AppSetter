import { readdir, readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lockDirectory = path.join(projectRoot, 'node_modules', '.vite', 'lock')

async function findActiveServer() {
  let files
  try {
    files = await readdir(lockDirectory)
  } catch {
    return null
  }

  for (const file of files) {
    if (!file.endsWith('.json')) continue

    try {
      const lock = JSON.parse(await readFile(path.join(lockDirectory, file), 'utf8'))
      if (lock.command !== 'dev' || path.resolve(lock.root) !== projectRoot) continue

      try {
        process.kill(lock.pid, 0)
      } catch {
        continue
      }

      for (const url of lock.urls?.local ?? []) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(1500) })
          const html = await response.text()
          if (response.ok && html.includes('/@vite/client')) return url
        } catch {
          // A live Vite process may still be starting. Let Vite handle its lock.
        }
      }
    } catch {
      // Ignore malformed lock files; Vite performs its own stale lock cleanup.
    }
  }

  return null
}

const activeUrl = await findActiveServer()
if (activeUrl) {
  console.log(`Appointment Setter is already running at ${activeUrl}`)
  process.exit(0)
}

const viteCli = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js')
const vite = spawn(process.execPath, [viteCli, ...process.argv.slice(2)], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: process.env,
})

vite.on('error', (error) => {
  console.error(`Could not start Vite: ${error.message}`)
  process.exitCode = 1
})
vite.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0)
})
