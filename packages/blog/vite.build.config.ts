import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    ssr: true,
    target: 'node22',
    lib: {
      entry: {
        'configs/index': 'src/configs/index.ts',
        'configs/sharedLocalesBase/en': 'src/configs/sharedLocalesBase/en.ts',
        'configs/sharedLocalesBase/ru': 'src/configs/sharedLocalesBase/ru.ts',
        'utils/shared/index': 'src/utils/shared/index.ts',
        'utils/node/index': 'src/utils/node/index.ts',
        'list-helpers/node': 'src/list-helpers/node.ts',
        constants: 'src/constants.ts',
        'transformers/index': 'src/transformers/index.ts',
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: (id) =>
        !id.startsWith('.') && !id.startsWith('/') && !id.startsWith('\0'),
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
      },
    },
  },
})
