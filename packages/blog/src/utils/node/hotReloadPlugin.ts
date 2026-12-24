import fs from 'node:fs'
import path from 'node:path'

import { resetAnalyticsState } from '../../list-helpers/loadPostsStats.ts'

// Inline interfaces so we do not need an explicit `vite` dependency.
// VitePress bundles vite, so at runtime the types match.
interface ViteDevServer {
  watcher: {
    add(pattern: string | string[]): void
    on(event: string, handler: (filePath: string) => void): void
    emit?(event: string, ...args: unknown[]): boolean
  }
  config: {
    root?: string
    logger: {
      info(msg: string, options?: { timestamp?: boolean }): void
      error(msg: string): void
    }
  }
  restart(): Promise<void>
}

interface Plugin {
  name: string
  configureServer(server: ViteDevServer): void
}

const VITEPRESS_CONFIG_FILES = [
  'config.ts',
  'config.mts',
  'config.js',
  'config.mjs',
]

function findVitePressConfigPath(dirs: Array<string | undefined>): string | undefined {
  for (const dir of dirs) {
    if (!dir) continue
    const vpDir = path.join(path.resolve(dir), '.vitepress')
    for (const file of VITEPRESS_CONFIG_FILES) {
      const candidate = path.join(vpDir, file)
      if (fs.existsSync(candidate)) return candidate
    }
  }
  return undefined
}

/**
 * Vite plugin that watches the admin-editable site config files under
 * `srcDir` and triggers a dev-server restart when any of them changes.
 *
 * Files watched:
 *   - <srcDir>/site.{yaml,ts}
 *   - <srcDir>/<locale>/_site.{yaml,ts}
 *   - <srcDir>/<locale>/_authors.{yaml,ts}
 *   - <srcDir>/<locale>/_categories.{yaml,ts}
 *
 * A restart is required (rather than HMR) because these files feed into
 * the VitePress config itself, which is resolved once at server startup.
 */
export function createSiteYamlHotReloadPlugin(srcDir: string): Plugin {
  const absSrcDir = path.resolve(srcDir)
  const watchedBaseNames = new Set([
    'site.yaml',
    'site.ts',
    '_site.yaml',
    '_site.ts',
    '_authors.yaml',
    '_authors.ts',
    '_categories.yaml',
    '_categories.ts',
  ])

  function shouldHandle(changedPath: string): boolean {
    if (!changedPath.startsWith(absSrcDir)) return false
    return watchedBaseNames.has(path.basename(changedPath))
  }

  return {
    name: 'vitepress-theme-neptu:site-yaml-hot-reload',
    configureServer(server: ViteDevServer) {
      // Register explicit watch patterns so additions are also caught on
      // platforms where the default recursive watch skips new files.
      server.watcher.add([
        path.join(absSrcDir, '**/site.yaml'),
        path.join(absSrcDir, '**/site.ts'),
        path.join(absSrcDir, '**/_site.yaml'),
        path.join(absSrcDir, '**/_site.ts'),
        path.join(absSrcDir, '**/_authors.yaml'),
        path.join(absSrcDir, '**/_authors.ts'),
        path.join(absSrcDir, '**/_categories.yaml'),
        path.join(absSrcDir, '**/_categories.ts'),
      ])

      let restartTimer: ReturnType<typeof setTimeout> | null = null

      const onChange = (changedPath: string): void => {
        if (!shouldHandle(changedPath)) return

        if (restartTimer) clearTimeout(restartTimer)
        restartTimer = setTimeout(() => {
          restartTimer = null
          server.config.logger.info(
            `\n[neptu-blog] Site config changed: ${path.relative(absSrcDir, changedPath)} — restarting dev server...`,
            { timestamp: true }
          )
          // Analytics state lives on `globalThis` and therefore survives the
          // restart. Clearing it lets a config change re-fetch GA stats — and
          // gives a build that hit an analytics outage a way to recover
          // without killing the dev server.
          resetAnalyticsState()

          // Trigger VitePress's own config-reload path (hotUpdate -> restartServer)
          // instead of calling Vite's server.restart() directly, which closes
          // the Vite server without VitePress recreating it and exits `npm run dev`.
          const configPath = findVitePressConfigPath([
            absSrcDir,
            server.config.root,
          ])
          if (configPath && typeof server.watcher.emit === 'function') {
            server.watcher.emit('change', configPath)
          } else {
            server.restart().catch((error: Error) => {
              server.config.logger.error(
                `[neptu-blog] Failed to restart dev server: ${error.message}`
              )
            })
          }
        }, 300)
      }

      server.watcher.on('add', onChange)
      server.watcher.on('change', onChange)
      server.watcher.on('unlink', onChange)
    },
  }
}
