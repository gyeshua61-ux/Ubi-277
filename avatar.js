'use strict';

/**
 * AVATAR INTEGRATION
 * Proyecto: Ubi-277
 * Función: mostrar la misma imagen en las tres escenas.
 * No modifica el orden, las animaciones ni los botones.
 */

(() => {

  // ==========================================
  // 1. CONFIGURACIÓN DE LA IMAGEN
  // ==========================================

  const AVATAR_CONFIG = {
    imagePath: './assets/avatar-reference.webp',

    altText: 'Avatar de Roblox de cabello rubio y atuendo rosa y blanco',

    selectors: [
      '.avatar-image',
      '.mini-avatar-image'
    ]
  };


  // ==========================================
  // 2. OBTENER LA RUTA CORRECTA
  // ==========================================

  function getAvatarURL() {

    return new URL(
      AVATAR_CONFIG.imagePath,
      document.baseURI
    ).href;

  }


  // ==========================================
  // 3. BUSCAR LAS IMÁGENES EN LA WEB
  // ==========================================

  function findAvatarImages() {

    const selector = AVATAR_CONFIG.selectors.join(',');

    return document.querySelectorAll(selector);

  }


  // ==========================================
  // 4. PREPARAR CADA IMAGEN
  // ==========================================

  function prepareAvatar(image, index, imageURL) {

    if (!(image instanceof HTMLImageElement)) {
      return;
    }

    image.alt = image.alt || AVATAR_CONFIG.altText;

    image.decoding = 'async';

    image.loading = index === 0 ? 'eager' : 'lazy';

    image.dataset.avatarManaged = 'true';

    image.dataset.avatarState = 'loading';


    // Confirmar que la imagen se ha cargado.

    image.addEventListener('load', () => {

      image.dataset.avatarState = 'loaded';

      image.classList.add('avatar-loaded');

      image.classList.remove('avatar-error');

      console.info(
        '[AVATAR] Imagen cargada correctamente:',
        image
      );

    }, { once: true });


    // Detectar errores de carga.

    image.addEventListener('error', () => {

      image.dataset.avatarState = 'error';

      image.classList.remove('avatar-loaded');

      image.classList.add('avatar-error');

      console.error(
        '[AVATAR] No se pudo cargar la imagen.',
        'Comprueba la carpeta assets y el archivo avatar-reference.webp.'
      );

    }, { once: true });


    // Colocar la imagen correspondiente.

    if (image.src !== imageURL) {

      image.src = imageURL;

    }

  }


  // ==========================================
  // 5. INTEGRAR EL AVATAR EN LAS TRES ESCENAS
  // ==========================================

  function integrateAvatar() {

    const images = findAvatarImages();

    if (images.length === 0) {

      console.warn(
        '[AVATAR] No se encontraron espacios para el avatar.'
      );

      return;

    }

    const imageURL = getAvatarURL();

    images.forEach((image, index) => {

      prepareAvatar(image, index, imageURL);

    });

    console.info(
      `[AVATAR] Integración completada: ${images.length} imágenes encontradas.`
    );

  }


  // ==========================================
  // 6. COMPROBAR QUE EL ARCHIVO EXISTE
  // ==========================================

  function checkAvatarElements() {

    const images = findAvatarImages();

    const welcomeImage = document.querySelector(
      '#sceneWelcome .avatar-image'
    );

    const worldImage = document.querySelector(
      '#sceneWorld .avatar-image'
    );

    const finalImage = document.querySelector(
      '#sceneFinal .mini-avatar-image'
    );

    return {

      totalImages: images.length,

      welcome: Boolean(welcomeImage),

      world: Boolean(worldImage),

      final: Boolean(finalImage)

    };

  }


  // ==========================================
  // 7. VERIFICAR LAS TRES UBICACIONES
  // ==========================================

  function verifyIntegration() {

    const status = checkAvatarElements();

    console.info(
      '[AVATAR] Estado de integración:',
      status
    );

    if (
      !status.welcome ||
      !status.world ||
      !status.final
    ) {

      console.warn(
        '[AVATAR] Revisa que existan las tres imágenes en index.html.'
      );

    }

  }


  // ==========================================
  // 8. INICIAR LA INTEGRACIÓN
  // ==========================================

  function initAvatar() {

    integrateAvatar();

    verifyIntegration();

  }


  // ==========================================
  // 9. ESPERAR A QUE SE CARGUE EL DOCUMENTO
  // ==========================================

  if (document.readyState === 'loading') {

    document.addEventListener(
      'DOMContentLoaded',
      initAvatar,
      { once: true }
    );

  } else {

    initAvatar();

  }


})();
