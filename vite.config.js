import { defineConfig } from "vite"
import { resolve } from "path"

export default defineConfig({
  // Base URL for production (change this to your deployment path if needed)
  base: "./",

  // Build configuration
  build: {
    // Output directory
    outDir: "dist",

    // Generate source maps for debugging
    sourcemap: false,

    // Asset handling
    assetsDir: "assets",

    // Rollup options for advanced configuration
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
      },
      output: {
        // Ensure assets are properly named
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split(".")
          const ext = info[info.length - 1]

          // Handle different asset types
          if (/\.(glb|gltf)$/i.test(assetInfo.name)) {
            return `models/[name].[ext]`
          }
          if (/\.(png|jpe?g|svg|gif|tiff|bmp|ico)$/i.test(assetInfo.name)) {
            return `images/[name].[ext]`
          }
          if (/\.(mp3|wav|ogg)$/i.test(assetInfo.name)) {
            return `audio/[name].[ext]`
          }
          if (/\.(woff2?|eot|ttf|otf)$/i.test(assetInfo.name)) {
            return `fonts/[name].[ext]`
          }

          return `assets/[name].[ext]`
        },
      },
    },

    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000,

    // Minification
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },

  // Development server configuration
  server: {
    port: 3000,
    open: true,
    cors: true,
  },

  // Preview server configuration
  preview: {
    port: 4173,
    open: true,
  },

  // Asset handling
  assetsInclude: ["**/*.glb", "**/*.gltf", "**/*.exr"],

  // Resolve configuration
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },

  // Optimize dependencies
  optimizeDeps: {
    include: ["three"],
  },
})
