import { defineConfig } from 'vite';
import solidStyled from 'vite-plugin-solid-styled';
import solidPlugin from 'vite-plugin-solid';
import cssnano from 'cssnano';

export default defineConfig({
  plugins: [
    solidPlugin(),
    solidStyled({
      prefix: 'HJdNdAyNEWHOhzCJwQJrbYvTmlCxTOMgQnUwPjfDxYUZByAVoEHgxQBhMAtjyx',
      filter: {
        include: 'src/**/*.{js,tsx,jsx}',
        exclude: 'node_modules/**/*.{js,tsx,jsx}',
      },
      postcss: {
        plugins: [
          cssnano({
            preset: 'default',
          }),
        ],
      },
    }),
  ],
  server: {
    host: '127.0.0.1',
    port: 3000,
  },
  build: {
    target: 'esnext',
    minify: 'terser',
    cssCodeSplit: true,
    sourcemap: false,
    outDir: 'dist',
    rollupOptions: {
      entryFileNames: '[name].[hash].js',
      chunkFileNames: '[name].[hash].js',
      assetFileNames: '[name].[hash].[ext]',
    },
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});
