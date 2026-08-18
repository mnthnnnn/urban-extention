/**
 * UltraX PRO - Send Message Patch
 * Intercepta a função de envio de mensagens do panel.js
 * e injeta o método selecionado pelo usuário.
 */

(function() {
  'use strict';

  let directSendInProgress = false;
  let directAttachedFiles = [];
  const tr = (key, values) => window.UltraXI18n?.t(key, values) || key;
  const MAX_ATTACHMENTS_PER_SEND = 5;
  const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

  function resetDirectAttachmentBatch() {
    directAttachedFiles = [];

    const fileInput = document.getElementById('file-input');
    if (fileInput) fileInput.value = '';

    const attached = document.getElementById('attached-files');
    if (attached) attached.innerHTML = '';
  }

  function installAttachmentBatchObserver() {
    const attached = document.getElementById('attached-files');
    if (!attached || attached.dataset.ultraxBatchObserver === '1') return;
    attached.dataset.ultraxBatchObserver = '1';

    new MutationObserver(() => {
      if (!directSendInProgress && attached.children.length === 0) {
        directAttachedFiles = [];
      }
    }).observe(attached, { childList: true });
  }

  installAttachmentBatchObserver();

  function mergeDirectFiles(files) {
    const merged = new Map(directAttachedFiles.map((file) => [`${file.name}:${file.size}:${file.lastModified}:${file.type}`, file]));
    Array.from(files || []).forEach((file) => {
      if (!(file instanceof File) || merged.size >= MAX_ATTACHMENTS_PER_SEND) return;
      merged.set(`${file.name}:${file.size}:${file.lastModified}:${file.type}`, file);
    });
    directAttachedFiles = Array.from(merged.values()).slice(0, MAX_ATTACHMENTS_PER_SEND);
  }

  function appendDirectChatMessage(prompt, files) {
    const chat = document.getElementById('chat-area');
    if (!chat) return null;
    const emptyState = document.getElementById('chat-empty');
    if (emptyState) emptyState.style.display = 'none';

    const message = document.createElement('div');
    message.className = 'msg-bubble user ultrax-direct-user-message';
    const text = document.createElement('div');
    text.textContent = prompt;
    message.appendChild(text);

    if (files.length) {
      const attachments = document.createElement('div');
      attachments.className = 'ultrax-direct-message-files';
      attachments.textContent = `📎 ${files.map((file) => file.name).join(', ')}`;
      message.appendChild(attachments);
    }

    const delivery = document.createElement('div');
    delivery.className = 'msg-bubble status ultrax-direct-delivery is-sending';
    delivery.textContent = tr('sending');
    chat.appendChild(message);
    chat.appendChild(delivery);
    chat.scrollTop = chat.scrollHeight;
    return delivery;
  }

  function updateDirectDelivery(delivery, ok, message) {
    if (!delivery) return;
    delivery.classList.remove('is-sending', 'is-success', 'is-error');
    delivery.classList.add(ok ? 'is-success' : 'is-error');
    delivery.textContent = message;
  }

  function updateDirectProgress(delivery, message) {
    if (!delivery) return;
    delivery.classList.remove('is-success', 'is-error');
    delivery.classList.add('is-sending');
    delivery.textContent = message;
  }

  document.addEventListener('change', (event) => {
    if (event.target?.id !== 'file-input') return;
    mergeDirectFiles(event.target.files);
  }, true);

  document.addEventListener('paste', (event) => {
    if (!event.clipboardData?.files?.length) return;
    mergeDirectFiles(event.clipboardData.files);
  }, true);

  document.addEventListener('drop', (event) => {
    if (!event.dataTransfer?.files?.length) return;
    mergeDirectFiles(event.dataTransfer.files);
  }, true);

  document.addEventListener('click', (event) => {
    if (!event.target.closest?.('#attached-files .file-chip-remove')) return;
    setTimeout(() => {
      const visibleNames = new Set(Array.from(document.querySelectorAll('#attached-files .file-chip-details strong'))
        .map((node) => String(node.textContent || '').trim())
        .filter(Boolean));
      directAttachedFiles = directAttachedFiles.filter((file) => visibleNames.has(file.name));
    }, 0);
  }, true);

  function runtimeMessage(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
        if (!response?.ok) return reject(new Error(response?.error || tr('attachmentUploadFailed')));
        resolve(response);
      });
    });
  }

  function inlineDescriptorToFile(descriptor) {
    if (!descriptor || typeof descriptor !== 'object' || descriptor.file_id) return null;
    const encoded = descriptor.data_base64 || descriptor.inline_data || descriptor.b64 || descriptor.data;
    if (typeof encoded !== 'string' || !encoded) return null;
    const clean = encoded.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const name = descriptor.file_name || descriptor.original_file_name || descriptor.name || 'attachment';
    const type = descriptor.content_type || descriptor.type || 'application/octet-stream';
    return new File([bytes], name, { type, lastModified: descriptor.last_modified || Date.now() });
  }

  async function normalizeAttachmentReferences(files) {
    return Promise.all((Array.isArray(files) ? files : []).map(async (item) => {
      if (item instanceof File) return uploadOneAttachment(item);
      const inlineFile = inlineDescriptorToFile(item);
      return inlineFile ? uploadOneAttachment(inlineFile) : item;
    }));
  }

  async function prepareFileForUpload(file) {
    if (file.size > MAX_ATTACHMENT_SIZE) {
      throw new Error(tr('attachmentTooLarge', { name: file.name, limit: '20 MB' }));
    }
    if (!/^image\//i.test(file.type) || /image\/(gif|svg\+xml)/i.test(file.type)) return file;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d', { alpha: file.type === 'image/png' })?.drawImage(bitmap, 0, 0, width, height);
      const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise((resolve, reject) => canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error(tr('attachmentCompressionFailed', { name: file.name }))),
        outputType,
        outputType === 'image/jpeg' ? 0.8 : undefined
      ));
      const outputName = outputType === 'image/jpeg'
        ? file.name.replace(/\.[^.]+$/, '') + '.jpg'
        : file.name;
      return new File([blob], outputName, { type: outputType, lastModified: file.lastModified });
    } catch (error) {
      console.warn('[AttachmentUpload] Image compression skipped:', file.name, error);
      return file;
    } finally {
      bitmap?.close?.();
    }
  }

  async function uploadOneAttachment(file) {
    if (!(file instanceof File) || file.size <= 0) {
      throw new Error(tr('attachmentEmpty', { name: file?.name || 'file' }));
    }
    const uploadFile = await prepareFileForUpload(file);
    const metadata = {
      name: uploadFile.name,
      file_name: uploadFile.name,
      original_file_name: file.name,
      size: uploadFile.size,
      file_size_bytes: uploadFile.size,
      original_file_size_bytes: file.size,
      type: uploadFile.type || 'application/octet-stream',
      content_type: uploadFile.type || 'application/octet-stream',
      last_modified: uploadFile.lastModified
    };
    const preparedResponse = await runtimeMessage({
      action: 'prepare_attachment_upload',
      payload: { file: metadata }
    });
    const prepared = preparedResponse.attachment || {};
    if (!prepared.upload_url || !prepared.file_id) {
      throw new Error(tr('attachmentUploadFailedFile', { name: file.name }));
    }

    const uploadResponse = await fetch(prepared.upload_url, {
      method: 'PUT',
      headers: {
        'Content-Type': prepared.content_type || metadata.content_type,
        ...(prepared.upload_headers || {})
      },
      body: uploadFile
    });
    if (!uploadResponse.ok) {
      throw new Error(`${tr('attachmentUploadFailedFile', { name: file.name })} (HTTP ${uploadResponse.status})`);
    }

    const finalizedResponse = await runtimeMessage({
      action: 'finalize_attachment_upload',
      payload: {
        file: {
          ...metadata,
          file_id: prepared.file_id,
          content_type: prepared.content_type || metadata.content_type
        }
      }
    });
    const finalized = finalizedResponse.attachment || {};
    if (!finalized.file_id || !finalized.upload_complete) {
      throw new Error(tr('attachmentIntegrityFailed', { name: file.name }));
    }
    return finalized;
  }

  async function uploadAttachedFiles(delivery) {
    const files = directAttachedFiles.slice();
    if (!files.length) return [];
    const results = new Array(files.length);
    let cursor = 0;
    let completed = 0;
    const worker = async () => {
      while (cursor < files.length) {
        const index = cursor++;
        const file = files[index];
        updateDirectProgress(delivery, tr('attachmentUploading', {
          current: completed + 1,
          total: files.length,
          name: file.name
        }));
        results[index] = await uploadOneAttachment(file);
        completed += 1;
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, files.length) }, () => worker()));
    return results;
  }

  const MODE_PROMPT_PREFIXES = {
    deep_think: "[UltraX Deep Architecture Mode: Analyze requirements thoroughly, structure clean components, state management, and edge-cases]: ",
    debug_refactor: "[UltraX Bug Fix & Diagnostic Mode: Identify errors, broken imports, missing props, and fix them cleanly]: ",
    creative_ui: "[UltraX Creative UI & Design Mode: Implement a stunning, modern UI with sleek Tailwind CSS, animations, and premium visual polish]: ",
    turbo: "",
    visual_edit: ""
  };

  function sendDirectlyThroughSelectedMethod() {
    const selectedMethod = window.getSelectedMethod?.() || 'turbo';
    if (directSendInProgress) return false;
    const input = document.getElementById('msg-input');
    const prompt = (input?.value || '').trim();
    if (!prompt) return false;

    directSendInProgress = true;
    const delivery = appendDirectChatMessage(prompt, directAttachedFiles);
    const sendButton = document.getElementById('btn-send');
    if (sendButton) sendButton.disabled = true;

    const formattedPrompt = (MODE_PROMPT_PREFIXES[selectedMethod] || "") + prompt;

    uploadAttachedFiles(delivery).then((files) => chrome.runtime.sendMessage({
      action: 'send_message_with_method',
      payload: {
        message: formattedPrompt,
        selectedMethod: selectedMethod,
        files,
        attachedFiles: files,
        file_refs: files,
        files_inline: []
      }
    }, (response) => {
      directSendInProgress = false;
      if (sendButton) sendButton.disabled = !(input && input.value.trim());
      if (chrome.runtime.lastError) {
        updateDirectDelivery(delivery, false, tr('sendFailed'));
        window.reportUltraXMethodResult?.({ ok: false, method: selectedMethod, error: chrome.runtime.lastError.message });
        return;
      }
      const backendResult = response?.response || {};
      const confirmed = response?.ok === true && backendResult?.ok !== false && backendResult?.success !== false;
      if (!confirmed) {
        updateDirectDelivery(delivery, false, response?.error || backendResult?.error || tr('serverNoConfirm'));
        window.reportUltraXMethodResult?.({ ok: false, method: selectedMethod, error: response?.error || backendResult?.error || window.UltraXI18n?.t('lovableNoConfirm') || 'Lovable did not confirm the request.' });
        return;
      }
      updateDirectDelivery(delivery, true, tr('sentProcessing'));
      window.reportUltraXMethodResult?.(response);
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      resetDirectAttachmentBatch();
    })).catch((error) => {
      directSendInProgress = false;
      if (sendButton) sendButton.disabled = false;
      updateDirectDelivery(delivery, false, tr('attachmentFailed', { error: error.message }));
      window.reportUltraXMethodResult?.({ ok: false, method: selectedMethod, error: tr('attachmentFailed', { error: error.message }) });
    });
    return true;
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest?.('#btn-send')) return;
    if (sendDirectlyThroughSelectedMethod()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.target?.id !== 'msg-input' || event.key !== 'Enter' || event.shiftKey) return;
    if (sendDirectlyThroughSelectedMethod()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  console.log('[UltraX Send Patch] Módulo de patch de envio de mensagem carregado.');

  // Função para interceptar o envio
  let patchAttempts = 0;
  const patchSendMessage = () => {
    if (typeof window.sendMessageToBackground !== 'function') {
      // Tenta novamente em breve se a função ainda não existir
      if (++patchAttempts < 30) setTimeout(patchSendMessage, 100);
      return;
    }

    const originalSendMessage = window.sendMessageToBackground;
    
    window.sendMessageToBackground = async function(message, files, projectId, token) {
      console.log('[UltraX Send Patch] Interceptando envio de mensagem...');

      // FORÇAR A CAPTURA DO TEXTO REAL DA CAIXA DE ENTRADA
      // O panel.js original pode estar enviando textos fixos no parâmetro 'message'
      let realUserPrompt = message;
      const chatInput = document.querySelector('textarea') || document.querySelector('input[type="text"]');
      if (chatInput && chatInput.value && chatInput.value.trim().length > 0) {
        realUserPrompt = chatInput.value.trim();
        console.log('[UltraX Send Patch] Texto real capturado do input:', realUserPrompt);
      }

      let selectedMethod = 'visual_edit';
      if (typeof window.getSelectedMethod === 'function') {
        selectedMethod = window.getSelectedMethod();
      }

      let finalToken = token;
      let finalProjectId = projectId;

      if (!finalToken || finalToken === 'undefined') {
        finalToken = window.__lovable_token || window.ULTRAX_TOKEN || '';
      }

      if (!finalProjectId || finalProjectId === 'undefined') {
        finalProjectId = window.__lovable_project_id || window.ULTRAX_PROJECT_ID || '';
      }

      const cleanToken = (finalToken || '').toString().replace(/^Bearer\s+/i, '').trim();

      const currentBatch = Array.from(files || []).slice(0, MAX_ATTACHMENTS_PER_SEND);
      const normalizedFiles = await normalizeAttachmentReferences(currentBatch);

      const formattedPrompt = (MODE_PROMPT_PREFIXES[selectedMethod] || "") + realUserPrompt;

      const payload = {
        message: formattedPrompt, // USAR O TEXTO REAL COM PREFIXO DE MODO
        files: normalizedFiles,
        attachedFiles: normalizedFiles,
        file_refs: normalizedFiles,
        files_inline: [],
        projectId: finalProjectId,
        token: cleanToken,
        selectedMethod: selectedMethod
      };

      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          { action: 'send_message_with_method', payload: payload },
          (response) => {
            if (chrome.runtime.lastError) {
              console.error('[UltraX Send Patch] Erro de comunicação:', chrome.runtime.lastError);
              // Fallback para a função original se a comunicação falhar
              return originalSendMessage(message, files, projectId, token)
                .then((result) => {
                  resetDirectAttachmentBatch();
                  resolve(result);
                })
                .catch(reject);
            }
            
            if (response && response.ok) {
              console.log('[UltraX Send Patch] Sucesso:', response);
              window.reportUltraXMethodResult?.(response);
              resetDirectAttachmentBatch();
              resolve(response.response || response);
            } else {
              const errorMsg = response?.error || window.UltraXI18n?.t('unknownSendError') || 'Unknown sending error';
              console.error('[UltraX Send Patch] Erro no handler:', errorMsg);
              window.reportUltraXMethodResult?.({ ok: false, method: selectedMethod, error: errorMsg });
              reject(new Error(errorMsg));
            }
          }
        );
      });
    };
    
    console.log('[UltraX Send Patch] Função window.sendMessageToBackground patcheada com sucesso.');
  };

  // Inicia o processo de patch
  patchSendMessage();
})();
