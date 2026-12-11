// Écrans de démarrage iOS (Safari n'utilise pas le manifeste pour le splash).
// Le logo occupe 30 % du plus petit côté (marge 0.7) : l'écran de démarrage HTML
// d'index.html reprend la même taille (30vmin) pour que la transition ne saute pas.
import { createAppleSplashScreens, defineConfig } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    transparent: { sizes: [], favicons: [] },
    maskable: { sizes: [] },
    apple: { sizes: [] },
    appleSplashScreens: createAppleSplashScreens({
      padding: 0.7,
      resizeOptions: { background: '#0b0712', fit: 'contain' },
      linkMediaOptions: { log: true, addMediaScreen: true, basePath: '/splash/', xhtml: false },
      png: { compressionLevel: 9, quality: 70 },
    }),
  },
  images: ['public/splash/logo.svg'],
});
