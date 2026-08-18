(function () {
  'use strict';

  const messages = {
    pt: {
      tutorialTip: 'Tutorial dos métodos', tutorialAria: 'Tutorial de como usar os métodos',
      empty: 'Digite um comando para o Lovable...', message: 'MENSAGEM', mode: 'Modo:', optimize: 'Otimizar com IA',
      placeholder: 'Escreva seu comando...', closeTutorial: 'Fechar tutorial', quickGuide: 'GUIA RÁPIDO',
      tutorialTitle: 'Tutorial de como usar os métodos', premiumFirst: 'USE PRIMEIRO O MÉTODO PREMIUM',
      premiumIntro: 'UltraX Mode é o método padrão. Mantenha-o selecionado para uso normal.',
      step1Title: 'UltraX Mode', step1: 'Modo padrão para criar e editar projetos sem limites.',
      step2Title: 'Confirmação', step2: 'Aguarde a confirmação do servidor antes de enviar novamente.',
      limitTitle: 'ACESSO ILIMITADO', visualLimit: 'O <b>UltraX Mode</b> oferece acesso completo a todas as funções da extensão.',
      limit1: 'Aproveite todas as ferramentas de criação, publicação e download.',
      limit2: 'Sessão conectada e sincronizada.',
      understood: 'Entendi — usar UltraX Mode', sendMode: 'Método de envio: {label}', paused: 'ACESSO TEMPORARIAMENTE PAUSADO',
      used10: 'Modo UltraX ativo', sharedHelp: 'Acesso completo ao UltraX Mode.',
      operational: '{label} • OPERACIONAL', available: 'Acesso Ilimitado',
      unlimited: 'Plano Premium • acesso ilimitado', confirmed: 'Envio confirmado com sucesso', serverConfirmed: 'O servidor confirmou o processamento.',
      failed: 'NÃO FOI POSSÍVEL CONCLUIR', retry: '{label} • verifique e tente novamente', serverNoConfirm: 'O servidor não confirmou o envio.',
      premiumReady: 'Premium • ilimitado • pronto para usar', quotaAvailable: 'Disponível • Ilimitado',
      selectedReady: 'Selecionado • pronto para o próximo envio', greenConfirm: 'A confirmação verde aparecerá depois que o servidor responder.',
      within24h: 'em até 24h', sending: 'Enviando para o Lovable…', sendFailed: 'Falha ao enviar. Tente novamente.',
      sentProcessing: 'Mensagem enviada. O Lovable está processando…', attachmentFailed: 'Falha ao preparar anexo: {error}',
      attachmentUploading: 'Enviando anexo {current} de {total}: {name}', attachmentUploadFailed: 'Falha no serviço de anexos.',
      attachmentUploadFailedFile: 'Falha ao enviar o arquivo {name}.', attachmentIntegrityFailed: 'O arquivo {name} não foi confirmado integralmente.',
      attachmentEmpty: 'O arquivo {name} está vazio ou corrompido.', attachmentTooLarge: 'O arquivo {name} ultrapassa o limite de {limit}.',
      attachmentCompressionFailed: 'Não foi possível preparar a imagem {name}.',
      introAria: 'Animação UltraX King', introTagline: 'O REI DESPERTOU', skip: 'Pular', secureAccess: 'Acesso seguro',
      licenseEyebrow: 'IDENTIFICAÇÃO SEGURA', welcomeBack: 'Bem-vindo de volta', licenseIntro: 'Informe sua licença UltraX para acessar seu ambiente inteligente.',
      licenseLabel: 'Chave de licença', activateLicense: 'Ativar Licença', protectedSession: 'Sessão protegida e vinculada ao seu dispositivo',
      chatTip: 'Chat', settingsTip: 'Configurações', toolsTip: 'Ferramentas', favoritesTip: 'Favoritos', sendProjectTip: 'Enviar Projeto',
      publishTip: 'Publicar', downloadTip: 'Baixar', resetTip: 'Redefinir', suggestionsTip: 'Sugestões do Lovable', maskDisableTip: 'Desativar mascaramento do chat',
      logoutTip: 'Sair', attachFile: 'Anexar arquivo', microphone: 'Usar microfone',
      emergencyTitle: 'ACESSO ILIMITADO', emergency1: 'Use o UltraX Mode para todos os seus prompts e edições no Lovable.',
      emergency2: 'Aproveite a velocidade máxima de geração.',
      limitUsed: 'Modo ativo', visualRemaining: 'Acesso Ilimitado',
      visualFull: 'Acesso ilimitado ativado', availableVisual: 'Acesso Ilimitado',
      projectTabMissing: 'Aba do projeto Lovable não encontrada.', createTabMissing: 'Aba do Lovable não encontrada para abrir o projeto.', newProject: 'Novo projeto', creatingShort: 'Criando...',
      creatingProject: 'Criando o projeto na sua conta Lovable...', tokenMissing: 'Token não encontrado. Recarregue a aba do Lovable (F5) e tente novamente.',
      createError: 'Erro ao criar projeto.', noCredits: 'Sua conta do Lovable está sem créditos.', sessionExpired: 'Sessão expirada. Recarregue a aba do Lovable (F5).',
      creationBlocked: 'O Lovable bloqueou a criação. Recarregue a aba e tente novamente.', projectCreatedOpening: 'Projeto criado. Abrindo o chat...',
      publishError: 'Não foi possível publicar o projeto.', publishStarted: 'Publicação iniciada pelo Lovable.', publishFailed: 'Falha ao publicar o projeto.',
      publishSessionExpired: 'Sessão do Lovable expirada. Recarregue a aba (F5).', downloadIncomplete: 'O servidor não retornou todos os arquivos do projeto. O download foi cancelado.',
      secureSessionFailed: 'Falha ao iniciar sessão segura.', emptyMessage: 'Mensagem vazia.', optimizerUnavailable: 'Otimização indisponível.',
      lovableNoConfirm: 'O Lovable não confirmou o envio.', unknownSendError: 'Erro desconhecido no envio.',
      sendButtonMissing: 'Botão de envio não encontrado na página.', publishButtonMissing: 'Botão de publicação não encontrado.',
      downloadButtonMissing: 'Botão de download não encontrado.', resetButtonMissing: 'Botão de redefinição não encontrado.', suggestionsButtonMissing: 'Botão de sugestões não encontrado.',
      suggestionsLoading: 'Lendo sugestões do Lovable…', suggestionsEmpty: 'Nenhuma sugestão visível foi encontrada acima do chat principal.',
      suggestionsError: 'Não foi possível ler a página do Lovable. Recarregue a página e tente novamente.', suggestionsOne: '1 sugestão encontrada',
      suggestionsMany: '{count} sugestões encontradas', useSuggestion: 'Usar', httpErrorStatus: 'ERRO HTTP {status}', edgeSessionFailed: 'Falha ao criar sessão Edge.',
      intelligenceSuite: 'Suite de inteligência Lovable', lovableUnlimited: 'Lovable Ilimitado', aiCodingAssistant: 'Assistente de programação com IA', poweredBy: 'Desenvolvido por UltraX PRO • Edição Premium'
    },
    en: {
      tutorialTip: 'Methods tutorial', tutorialAria: 'Tutorial on how to use the methods', empty: 'Enter a command for Lovable...',
      message: 'MESSAGE', mode: 'Mode:', optimize: 'Optimize with AI', placeholder: 'Enter your command...', closeTutorial: 'Close tutorial',
      quickGuide: 'QUICK GUIDE', tutorialTitle: 'How to use UltraX Mode', premiumFirst: 'USE ULTRAX MODE',
      premiumIntro: 'UltraX Mode is the default method for unlimited generation.', step1Title: 'UltraX Mode',
      step1: 'Default mode for unlimited editing and creation.', step2Title: 'Confirmation',
      step2: 'Wait for server confirmation before sending again.',
      limitTitle: 'UNLIMITED ACCESS', visualLimit: '<b>UltraX Mode provides full access to all features</b>.', limit1: 'Unlimited prompts and Lovable superpowers.',
      limit2: 'Session synced and verified.', understood: 'Got it — use UltraX Mode',
      sendMode: 'Sending method: {label}', paused: 'ACCESS TEMPORARILY PAUSED', used10: '10 of 10 uses • available again at {reset}',
      sharedHelp: 'UltraX 3 has 10 prompts per 24-hour window.', operational: '{label} • OPERATIONAL',
      available: '{remaining} of 10 uses available • renews at {reset}', unlimited: 'Premium plan • unlimited access', confirmed: 'Successfully sent',
      serverConfirmed: 'The server confirmed processing.', failed: 'COULD NOT COMPLETE', retry: '{label} • check and try again',
      serverNoConfirm: 'The server did not confirm the request.', premiumReady: 'Premium • unlimited • ready to use',
      quotaAvailable: 'Available • 10 uses in 24h', selectedReady: 'Selected • ready for the next request',
      greenConfirm: 'The green confirmation will appear after the server responds.', within24h: 'within 24h', sending: 'Sending to Lovable…',
      sendFailed: 'Failed to send. Please try again.', sentProcessing: 'Message sent. Lovable is processing…', attachmentFailed: 'Could not prepare attachment: {error}',
      attachmentUploading: 'Uploading attachment {current} of {total}: {name}', attachmentUploadFailed: 'The attachment service failed.',
      attachmentUploadFailedFile: 'Could not upload {name}.', attachmentIntegrityFailed: '{name} was not fully verified.',
      attachmentEmpty: '{name} is empty or corrupted.', attachmentTooLarge: '{name} exceeds the {limit} limit.',
      attachmentCompressionFailed: 'Could not prepare the image {name}.',
      introAria: 'UltraX King animation', introTagline: 'THE KING HAS AWAKENED', skip: 'Skip', secureAccess: 'Secure access',
      licenseEyebrow: 'SECURE IDENTIFICATION', welcomeBack: 'Welcome back', licenseIntro: 'Enter your UltraX license to access your intelligent environment.',
      licenseLabel: 'License key', activateLicense: 'Activate License', protectedSession: 'Protected session linked to your device',
      chatTip: 'Chat', settingsTip: 'Settings', toolsTip: 'Tools', favoritesTip: 'Favorites', sendProjectTip: 'Send Project', publishTip: 'Publish',
      downloadTip: 'Download', resetTip: 'Reset', suggestionsTip: 'Lovable Suggestions', maskDisableTip: 'Disable chat masking', logoutTip: 'Sign out',
      attachFile: 'Attach file', microphone: 'Use microphone', emergencyTitle: 'EMERGENCY USE',
      emergency1: 'If UltraX 3 reaches 10 uses and there is a real emergency, create another Lovable account and share the project with that new account.',
      emergency2: 'Do this only for a real emergency, such as a critical backend fix. For normal use, wait for the 24-hour renewal.',
      limitUsed: 'Limit of {limit} requests used • available at {reset}', visualRemaining: '{remaining} of 100 requests remaining • available at {reset}',
      visualFull: '100 of 100 requests available for the next 24 hours', availableVisual: '{remaining} of 100 uses available • renews at {reset}',
      projectTabMissing: 'Lovable project tab not found.', createTabMissing: 'Lovable tab not found to open the project.', newProject: 'New project', creatingShort: 'Creating...',
      creatingProject: 'Creating the project in your Lovable account...', tokenMissing: 'Token not found. Reload the Lovable tab (F5) and try again.',
      createError: 'Could not create the project.', noCredits: 'Your Lovable account has no credits.', sessionExpired: 'Session expired. Reload the Lovable tab (F5).',
      creationBlocked: 'Lovable blocked project creation. Reload the tab and try again.', projectCreatedOpening: 'Project created. Opening the chat...',
      publishError: 'Could not publish the project.', publishStarted: 'Publishing started by Lovable.', publishFailed: 'Could not publish the project.',
      publishSessionExpired: 'Lovable session expired. Reload the tab (F5).', downloadIncomplete: 'The server did not return all project files. The download was canceled.',
      secureSessionFailed: 'Could not start a secure session.', emptyMessage: 'Empty message.', optimizerUnavailable: 'Optimization unavailable.',
      lovableNoConfirm: 'Lovable did not confirm the request.', unknownSendError: 'Unknown sending error.',
      sendButtonMissing: 'Send button not found on the page.', publishButtonMissing: 'Publish button not found.', downloadButtonMissing: 'Download button not found.',
      resetButtonMissing: 'Reset button not found.', suggestionsButtonMissing: 'Suggestions button not found.', suggestionsLoading: 'Reading Lovable suggestions…',
      suggestionsEmpty: 'No visible suggestion was found above the main chat.', suggestionsError: 'Could not read the Lovable page. Reload it and try again.',
      suggestionsOne: '1 suggestion found', suggestionsMany: '{count} suggestions found', useSuggestion: 'Use', httpErrorStatus: 'HTTP ERROR {status}', edgeSessionFailed: 'Could not create an Edge session.',
      intelligenceSuite: 'Lovable Intelligence Suite', lovableUnlimited: 'Lovable Unlimited', aiCodingAssistant: 'AI Coding Assistant', poweredBy: 'Powered by UltraX PRO • Premium Edition'
    },
    es: {
      tutorialTip: 'Tutorial de métodos', tutorialAria: 'Tutorial sobre cómo usar los métodos', empty: 'Escribe un comando para Lovable...',
      message: 'MENSAJE', mode: 'Modo:', optimize: 'Optimizar con IA', placeholder: 'Escribe tu comando...', closeTutorial: 'Cerrar tutorial',
      quickGuide: 'GUÍA RÁPIDA', tutorialTitle: 'Cómo usar los métodos', premiumFirst: 'USA PRIMERO EL MÉTODO PREMIUM',
      premiumIntro: 'UltraX Mode es el método predeterminado. Mantenlo seleccionado para el uso normal.', step1Title: 'UltraX Mode',
      step1: 'Úsalo siempre primero. Tiene una cuota propia de 100 envíos por cada período de 24 horas y permanece como predeterminado.', step2Title: 'Si no funciona',
      step2: 'Cambia a UltraX 3 - Global e inténtalo de nuevo.', step3Title: 'Confirmación', step3: 'Espera la confirmación del servidor antes de volver a enviar.',
      limitTitle: 'LÍMITE DE USO', visualLimit: '<b>UltraX Mode tiene una cuota propia de 100 prompts</b>. Al alcanzar 100 usos se bloquea y la cuota se restablece después de 24 horas.', limit1: 'UltraX 3 - Global tiene <b>10 prompts</b> por cada período de 24 horas.',
      limit2: 'Al alcanzar el límite, el acceso se restablece después de 24 horas.', understood: 'Entendido — usar UltraX Mode',
      sendMode: 'Método de envío: {label}', paused: 'ACCESO PAUSADO TEMPORALMENTE', used10: '10 de 10 usos • disponible de nuevo a las {reset}',
      sharedHelp: 'UltraX 3 tiene 10 prompts por cada período de 24 horas.', operational: '{label} • OPERATIVO',
      available: '{remaining} de 10 usos disponibles • se renueva a las {reset}', unlimited: 'Plan Premium • acceso ilimitado', confirmed: 'Envío confirmado',
      serverConfirmed: 'El servidor confirmó el procesamiento.', failed: 'NO SE PUDO COMPLETAR', retry: '{label} • comprueba e inténtalo de nuevo',
      serverNoConfirm: 'El servidor no confirmó el envío.', premiumReady: 'Premium • ilimitado • listo para usar',
      quotaAvailable: 'Disponible • 10 usos en 24 h', selectedReady: 'Seleccionado • listo para el próximo envío',
      greenConfirm: 'La confirmación verde aparecerá después de que responda el servidor.', within24h: 'en un máximo de 24 h', sending: 'Enviando a Lovable…',
      sendFailed: 'No se pudo enviar. Inténtalo de nuevo.', sentProcessing: 'Mensaje enviado. Lovable está procesando…', attachmentFailed: 'No se pudo preparar el archivo: {error}',
      attachmentUploading: 'Subiendo archivo {current} de {total}: {name}', attachmentUploadFailed: 'Falló el servicio de archivos adjuntos.',
      attachmentUploadFailedFile: 'No se pudo subir {name}.', attachmentIntegrityFailed: 'No se confirmó por completo el archivo {name}.',
      attachmentEmpty: 'El archivo {name} está vacío o dañado.', attachmentTooLarge: 'El archivo {name} supera el límite de {limit}.',
      attachmentCompressionFailed: 'No se pudo preparar la imagen {name}.',
      introAria: 'Animación UltraX King', introTagline: 'EL REY HA DESPERTADO', skip: 'Saltar', secureAccess: 'Acceso seguro',
      licenseEyebrow: 'IDENTIFICACIÓN SEGURA', welcomeBack: 'Bienvenido de nuevo', licenseIntro: 'Introduce tu licencia UltraX para acceder a tu entorno inteligente.',
      licenseLabel: 'Clave de licencia', activateLicense: 'Activar licencia', protectedSession: 'Sesión protegida y vinculada a tu dispositivo',
      chatTip: 'Chat', settingsTip: 'Configuración', toolsTip: 'Herramientas', favoritesTip: 'Favoritos', sendProjectTip: 'Enviar proyecto', publishTip: 'Publicar',
      downloadTip: 'Descargar', resetTip: 'Restablecer', suggestionsTip: 'Sugerencias de Lovable', maskDisableTip: 'Desactivar el enmascaramiento del chat',
      logoutTip: 'Salir', attachFile: 'Adjuntar archivo', microphone: 'Usar micrófono', emergencyTitle: 'USO DE EMERGENCIA',
      emergency1: 'Si UltraX 3 alcanza los 10 usos y hay una urgencia real, crea otra cuenta de Lovable y comparte el proyecto con esa nueva cuenta.',
      emergency2: 'Hazlo solo ante una emergencia real, como una corrección crítica de backend. Para el uso normal, espera la renovación de 24 horas.',
      limitUsed: 'Límite de {limit} envíos usado • disponible a las {reset}', visualRemaining: '{remaining} de 100 envíos restantes • disponible a las {reset}',
      visualFull: '100 de 100 envíos disponibles durante las próximas 24 horas', availableVisual: '{remaining} de 100 usos disponibles • se renueva a las {reset}',
      projectTabMissing: 'No se encontró la pestaña del proyecto de Lovable.', createTabMissing: 'No se encontró la pestaña de Lovable para abrir el proyecto.', newProject: 'Nuevo proyecto', creatingShort: 'Creando...',
      creatingProject: 'Creando el proyecto en tu cuenta de Lovable...', tokenMissing: 'No se encontró el token. Recarga la pestaña de Lovable (F5) e inténtalo de nuevo.',
      createError: 'No se pudo crear el proyecto.', noCredits: 'Tu cuenta de Lovable no tiene créditos.', sessionExpired: 'La sesión ha caducado. Recarga la pestaña de Lovable (F5).',
      creationBlocked: 'Lovable bloqueó la creación del proyecto. Recarga la pestaña e inténtalo de nuevo.', projectCreatedOpening: 'Proyecto creado. Abriendo el chat...',
      publishError: 'No se pudo publicar el proyecto.', publishStarted: 'Lovable inició la publicación.', publishFailed: 'No se pudo publicar el proyecto.',
      publishSessionExpired: 'La sesión de Lovable ha caducado. Recarga la pestaña (F5).', downloadIncomplete: 'El servidor no devolvió todos los archivos del proyecto. La descarga fue cancelada.',
      secureSessionFailed: 'No se pudo iniciar una sesión segura.', emptyMessage: 'Mensaje vacío.', optimizerUnavailable: 'Optimización no disponible.',
      lovableNoConfirm: 'Lovable no confirmó el envío.', unknownSendError: 'Error de envío desconocido.', sendButtonMissing: 'No se encontró el botón de envío en la página.',
      publishButtonMissing: 'No se encontró el botón de publicación.', downloadButtonMissing: 'No se encontró el botón de descarga.', resetButtonMissing: 'No se encontró el botón de restablecimiento.',
      suggestionsButtonMissing: 'No se encontró el botón de sugerencias.', suggestionsLoading: 'Leyendo sugerencias de Lovable…',
      suggestionsEmpty: 'No se encontró ninguna sugerencia visible encima del chat principal.', suggestionsError: 'No fue posible leer la página de Lovable. Recárgala e inténtalo de nuevo.',
      suggestionsOne: '1 sugerencia encontrada', suggestionsMany: '{count} sugerencias encontradas', useSuggestion: 'Usar', httpErrorStatus: 'ERROR HTTP {status}', edgeSessionFailed: 'No se pudo crear la sesión Edge.',
      intelligenceSuite: 'Suite de inteligencia Lovable', lovableUnlimited: 'Lovable Ilimitado', aiCodingAssistant: 'Asistente de programación con IA', poweredBy: 'Desarrollado por UltraX PRO • Edición Premium'
    }
  };
  let lastAppliedLocale = '';

  function normalizeLocale(value) {
    const language = String(value || '').toLowerCase().replace('_', '-');
    if (language.startsWith('pt')) return 'pt';
    if (language.startsWith('es')) return 'es';
    if (language.startsWith('en')) return 'en';
    return 'en';
  }

  function getLocale() {
    return normalizeLocale(document.documentElement.lang || navigator.language || 'en');
  }

  function t(key, values = {}) {
    const locale = getLocale();
    let value = messages[locale]?.[key] || messages.en[key] || messages.pt[key] || key;
    Object.entries(values).forEach(([name, replacement]) => { value = value.replaceAll(`{${name}}`, String(replacement)); });
    return value;
  }

  function applyStatic() {
    const locale = getLocale();
    try { chrome.storage?.local?.set?.({ ultrax_ui_locale: locale }); } catch (_) {}
    const text = (selector, key, html = false) => { const node = document.querySelector(selector); if (node) node[html ? 'innerHTML' : 'textContent'] = t(key); };
    const attr = (selector, name, key) => { const node = document.querySelector(selector); if (node) node.setAttribute(name, t(key)); };
    const directText = (selector, key) => {
      const node = document.querySelector(selector);
      if (!node) return;
      const labelNode = Array.from(node.childNodes).find((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
      if (labelNode) labelNode.nodeValue = ` ${t(key)}`;
    };
    attr('.intro-cinematic-frame', 'aria-label', 'introAria'); text('.intro-mark small', 'introTagline'); text('#intro-skip', 'skip'); directText('.hero-access-chip', 'secureAccess');
    text('.license-eyebrow', 'licenseEyebrow'); text('.license-welcome h2', 'welcomeBack'); text('.license-welcome p', 'licenseIntro');
    text('label[for="license-input"]', 'licenseLabel'); text('#btn-activate-text', 'activateLicense'); text('.secure-text', 'protectedSession');
    text('.card-brand-copy small', 'intelligenceSuite'); text('.license-footer span:nth-of-type(2)', 'lovableUnlimited');
    text('.hero-sub', 'aiCodingAssistant'); text('.footer-powered', 'poweredBy');
    [['#nav-chat','chatTip'],['#nav-settings','settingsTip'],['#nav-tools','toolsTip'],['#nav-fav','favoritesTip'],['#nav-send','sendProjectTip'],
      ['#nav-publish','publishTip'],['#nav-download','downloadTip'],['#nav-reset','resetTip'],['#nav-suggestions','suggestionsTip'],
      ['#nav-mask-toggle','maskDisableTip'],['#nav-logout','logoutTip']].forEach(([selector, key]) => attr(selector, 'data-tip', key));
    attr('#btn-attach', 'title', 'attachFile'); attr('#btn-mic', 'title', 'microphone'); attr('#btn-mic', 'aria-label', 'microphone');
    const tutorial = document.getElementById('nav-method-tutorial');
    if (tutorial) { tutorial.dataset.tip = t('tutorialTip'); tutorial.setAttribute('aria-label', t('tutorialAria')); }
    text('#chat-empty .empty-text', 'empty'); text('.input-label', 'message'); text('.method-label', 'mode');
    const optimize = document.getElementById('btn-ai-optimize');
    if (optimize) {
      const labelNode = Array.from(optimize.childNodes).find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (labelNode) labelNode.nodeValue = ` ${t('optimize')}`;
    }
    const input = document.getElementById('msg-input'); if (input) input.placeholder = t('placeholder');
    const close = document.getElementById('ultrax-tutorial-close'); if (close) close.setAttribute('aria-label', t('closeTutorial'));
    text('.ultrax-tutorial-kicker', 'quickGuide'); text('#ultrax-tutorial-title', 'tutorialTitle');
    text('.ultrax-tutorial-alert strong', 'premiumFirst'); text('.ultrax-tutorial-alert span', 'premiumIntro');
    ['step1', 'step2', 'step3'].forEach((key, index) => { text(`.ultrax-tutorial-steps li:nth-child(${index + 1}) b`, `${key}Title`); text(`.ultrax-tutorial-steps li:nth-child(${index + 1}) span`, key); });
    text('.ultrax-tutorial-limit strong', 'limitTitle'); text('.ultrax-tutorial-limit p:nth-of-type(1)', 'visualLimit', true);
    text('.ultrax-tutorial-limit p:nth-of-type(2)', 'limit1', true); text('.ultrax-tutorial-limit p:nth-of-type(3)', 'limit2');
    text('.ultrax-tutorial-emergency strong', 'emergencyTitle'); text('.ultrax-tutorial-emergency p:nth-of-type(1)', 'emergency1');
    text('.ultrax-tutorial-emergency p:nth-of-type(2)', 'emergency2');
    text('#ultrax-tutorial-understood', 'understood');
    if (locale !== lastAppliedLocale) {
      lastAppliedLocale = locale;
      window.dispatchEvent(new CustomEvent('ultrax:i18n-changed', { detail: { locale } }));
    }
  }

  const api = { t, applyStatic, getLocale };
  Object.defineProperty(api, 'locale', { enumerable: true, get: getLocale });
  window.UltraXI18n = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyStatic); else applyStatic();
  new MutationObserver((mutations) => {
    if (mutations.some((mutation) => mutation.type === 'attributes' && mutation.attributeName === 'lang')) applyStatic();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('click', (event) => {
    if (event.target?.closest?.('[data-ultrax-lang]')) setTimeout(applyStatic, 0);
  }, true);
})();
