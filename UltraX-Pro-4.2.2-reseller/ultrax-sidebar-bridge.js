// --- ULTRAX SIDEBAR BRIDGE ---
(function() {
    console.log("[UltraX PRO] Inicializando Sidebar Bridge no Background...");
    let activeLocale = 'en';
    const copies = {
        pt: { 
            projectTabMissing: 'Aba do projeto Lovable não encontrada. Por favor, abra seu projeto no Lovable para baixar o código-fonte.', 
            sendButtonMissing: 'Botão de envio não encontrado na página.', 
            publishButtonMissing: 'Botão de publicação não encontrado.', 
            downloadButtonMissing: 'Não foi possível baixar os arquivos. Certifique-se de estar na página do projeto Lovable.', 
            downloadSuccess: 'Download do código-fonte completo iniciado com sucesso!',
            resetButtonMissing: 'Botão de redefinição não encontrado.', 
            suggestionsButtonMissing: 'Botão de sugestões não encontrado.' 
        },
        en: { 
            projectTabMissing: 'Lovable project tab not found. Please open your project in Lovable to download the source code.', 
            sendButtonMissing: 'Send button not found on the page.', 
            publishButtonMissing: 'Publish button not found.', 
            downloadButtonMissing: 'Unable to download project files. Please make sure your Lovable project is open.', 
            downloadSuccess: 'Full source code project download started successfully!',
            resetButtonMissing: 'Reset button not found.', 
            suggestionsButtonMissing: 'Suggestions button not found.' 
        },
        es: { 
            projectTabMissing: 'No se encontró la pestaña del proyecto de Lovable. Abra su proyecto para descargar.', 
            sendButtonMissing: 'No se encontró el botón de envío en la página.', 
            publishButtonMissing: 'No se encontró el botón de publicación.', 
            downloadButtonMissing: 'No se pudo descargar el proyecto. Asegúrese de tener el proyecto abierto en Lovable.', 
            downloadSuccess: '¡Descarga del código fuente completo iniciada con éxito!',
            resetButtonMissing: 'No se encontró el botón de restablecimiento.', 
            suggestionsButtonMissing: 'No se encontró el botón de sugerencias.' 
        }
    };

    try {
        chrome.storage?.local?.get('ultrax_ui_locale', (value) => { 
            activeLocale = value?.ultrax_ui_locale || activeLocale; 
        });
        chrome.storage?.onChanged?.addListener((changes, area) => {
            if (area === 'local' && changes.ultrax_ui_locale) {
                activeLocale = changes.ultrax_ui_locale.newValue || 'en';
            }
        });
    } catch (_) {}

    const tr = (key, fallback) => copies[activeLocale]?.[key] || chrome.i18n?.getMessage(key) || fallback;

    // In-page script executed directly on the Lovable tab
    const INJECTABLE_DOWNLOAD_RUNNER = async function inPageDownloadRunner(token, projectId) {
        // --- Helper: Pure JS In-Memory ZIP Generator ---
        function generateZipBase64(files) {
            const crcTable = new Uint32Array(256);
            for (let i = 0; i < 256; i++) {
                let c = i;
                for (let j = 0; j < 8; j++) {
                    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
                }
                crcTable[i] = c;
            }
            function crc32(buf) {
                let crc = 0xFFFFFFFF;
                for (let i = 0; i < buf.length; i++) {
                    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xFF];
                }
                return (crc ^ 0xFFFFFFFF) >>> 0;
            }

            const localHeaders = [];
            const centralHeaders = [];
            let offset = 0;
            const enc = new TextEncoder();

            for (const file of files) {
                const name = (file.name || file.path || "file.txt").replace(/^[/\\]+/, "").replace(/\\/g, "/");
                const filenameBytes = enc.encode(name);
                const contentBytes = typeof file.content === 'string' ? enc.encode(file.content) : new Uint8Array(file.content || []);
                const crc = crc32(contentBytes);
                const size = contentBytes.length;

                const localHeader = new Uint8Array(30 + filenameBytes.length + size);
                const view = new DataView(localHeader.buffer);
                view.setUint32(0, 0x04034b50, true);
                view.setUint16(4, 20, true);
                view.setUint16(6, 0, true);
                view.setUint16(8, 0, true);
                view.setUint16(10, 0, true);
                view.setUint16(12, 0, true);
                view.setUint32(14, crc, true);
                view.setUint32(18, size, true);
                view.setUint32(22, size, true);
                view.setUint16(26, filenameBytes.length, true);
                view.setUint16(28, 0, true);
                localHeader.set(filenameBytes, 30);
                localHeader.set(contentBytes, 30 + filenameBytes.length);
                localHeaders.push(localHeader);

                const centralHeader = new Uint8Array(46 + filenameBytes.length);
                const cView = new DataView(centralHeader.buffer);
                cView.setUint32(0, 0x02014b50, true);
                cView.setUint16(4, 20, true);
                cView.setUint16(6, 20, true);
                cView.setUint16(8, 0, true);
                cView.setUint16(10, 0, true);
                cView.setUint16(12, 0, true);
                cView.setUint16(14, 0, true);
                cView.setUint32(16, crc, true);
                cView.setUint32(20, size, true);
                cView.setUint32(24, size, true);
                cView.setUint16(28, filenameBytes.length, true);
                cView.setUint16(30, 0, true);
                cView.setUint16(32, 0, true);
                cView.setUint16(34, 0, true);
                cView.setUint16(36, 0, true);
                cView.setUint32(38, 0, true);
                cView.setUint32(42, offset, true);
                centralHeader.set(filenameBytes, 46);
                centralHeaders.push(centralHeader);

                offset += localHeader.length;
            }

            const centralDirSize = centralHeaders.reduce((acc, h) => acc + h.length, 0);
            const eocd = new Uint8Array(22);
            const eView = new DataView(eocd.buffer);
            eView.setUint32(0, 0x06054b50, true);
            eView.setUint16(4, 0, true);
            eView.setUint16(6, 0, true);
            eView.setUint16(8, files.length, true);
            eView.setUint16(10, files.length, true);
            eView.setUint32(12, centralDirSize, true);
            eView.setUint32(16, offset, true);
            eView.setUint16(20, 0, true);

            const totalLength = offset + centralDirSize + eocd.length;
            const zipBuffer = new Uint8Array(totalLength);
            let pos = 0;
            for (const lh of localHeaders) {
                zipBuffer.set(lh, pos);
                pos += lh.length;
            }
            for (const ch of centralHeaders) {
                zipBuffer.set(ch, pos);
                pos += ch.length;
            }
            zipBuffer.set(eocd, pos);

            let binary = '';
            const chunkSize = 0x8000;
            for (let i = 0; i < totalLength; i += chunkSize) {
                binary += String.fromCharCode.apply(null, zipBuffer.subarray(i, Math.min(i + chunkSize, totalLength)));
            }
            return btoa(binary);
        }

        const pathMatch = location.pathname.match(/\/projects\/([0-9a-f-]{36})/i);
        const currentPid = projectId || (pathMatch ? pathMatch[1] : "");
        const projectName = (document.title || "lovable-project")
            .replace(/[\s|•-]+Lovable.*/i, "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-_]/gi, "-") || "lovable-project";

        // --- STEP 1: UI Trigger (Click Export / Download button in Lovable) ---
        try {
            const allElements = Array.from(document.querySelectorAll('button, [role="button"], a'));
            
            // Look for direct Download buttons
            const directDownloadBtn = allElements.find(el => {
                const aria = (el.getAttribute('aria-label') || '').toLowerCase();
                const title = (el.getAttribute('title') || '').toLowerCase();
                const text = (el.innerText || el.textContent || '').trim().toLowerCase();
                return aria.includes('download') || title.includes('download') || aria.includes('baixar') || title.includes('baixar') ||
                       text === 'download zip' || text === 'download code' || text === 'download' || text === 'export as zip' || text === 'export to zip';
            });

            if (directDownloadBtn && directDownloadBtn.offsetParent !== null) {
                directDownloadBtn.click();
                return { success: true, ok: true, uiTriggered: true, message: "Download do código-fonte iniciado!" };
            }

            // Look for Code/Export dropdown trigger in top header
            const codeDropdownTrigger = allElements.find(el => {
                const aria = (el.getAttribute('aria-label') || '').toLowerCase();
                const title = (el.getAttribute('title') || '').toLowerCase();
                const text = (el.innerText || el.textContent || '').trim().toLowerCase();
                const hasCodeIcon = el.querySelector('svg.lucide-code, svg.lucide-download, svg.lucide-share, svg.lucide-folder-down');
                return text === 'code' || text === 'export' || text === 'código' || text === 'exportar' || 
                       aria.includes('code') || aria.includes('export') || title.includes('code') || title.includes('export') ||
                       (hasCodeIcon && el.closest('header, nav, [class*="header"], [class*="nav"]'));
            });

            if (codeDropdownTrigger) {
                codeDropdownTrigger.click();
                await new Promise(r => setTimeout(r, 200));

                const menuItems = Array.from(document.querySelectorAll('[role="menuitem"], [role="option"], [data-radix-collection-item], button, a, div[class*="item"]'));
                const zipItem = menuItems.find(item => {
                    const t = (item.textContent || item.innerText || '').toLowerCase();
                    return t.includes('zip') || t.includes('download') || t.includes('baixar') || t.includes('export');
                });

                if (zipItem) {
                    zipItem.click();
                    return { success: true, ok: true, uiTriggered: true, message: "Download do código-fonte iniciado!" };
                }
            }
        } catch (uiErr) {
            console.warn("[UltraX] UI download trigger:", uiErr);
        }

        // --- STEP 2: Extract project files from React Fiber / window / DOM ---
        try {
            let extractedFiles = [];

            if (window.__lovable_project__ && window.__lovable_project__.files) {
                const f = window.__lovable_project__.files;
                if (Array.isArray(f)) extractedFiles = f;
                else if (typeof f === 'object') {
                    extractedFiles = Object.entries(f).map(([name, content]) => ({ name, content }));
                }
            }

            if (!extractedFiles.length) {
                const rootEl = document.querySelector('#root') || document.body;
                const fiberKey = Object.keys(rootEl).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactContainer$'));
                if (fiberKey) {
                    let node = rootEl[fiberKey];
                    let depth = 0;
                    while (node && depth < 250 && !extractedFiles.length) {
                        const state = node.memoizedState || node.memoizedProps;
                        if (state) {
                            const candidate = state.files || state.projectFiles || state.fileTree || (state.project && state.project.files);
                            if (candidate && typeof candidate === 'object') {
                                if (Array.isArray(candidate) && candidate.length > 0) {
                                    extractedFiles = candidate;
                                } else if (Object.keys(candidate).length > 0) {
                                    extractedFiles = Object.entries(candidate).map(([name, content]) => ({
                                        name,
                                        content: typeof content === 'string' ? content : (content?.content || content?.code || "")
                                    }));
                                }
                            }
                        }
                        node = node.child || node.sibling;
                        depth++;
                    }
                }
            }

            if (extractedFiles.length > 0) {
                const zipBase64 = generateZipBase64(extractedFiles);
                return { 
                    success: true, 
                    ok: true, 
                    zipBase64,
                    fileCount: extractedFiles.length,
                    projectName,
                    message: `Download concluído! (${extractedFiles.length} arquivos empacotados em ZIP).` 
                };
            }

            // --- STEP 3: Fetch project files directly from API ---
            if (currentPid) {
                const authHeader = token ? `Bearer ${token}` : "";
                const endpoints = [
                    `https://api.lovable.dev/projects/${currentPid}/export`,
                    `https://api.lovable.dev/projects/${currentPid}/zip`,
                    `https://api.lovable.dev/projects/${currentPid}`
                ];

                for (const ep of endpoints) {
                    try {
                        const res = await fetch(ep, {
                            headers: authHeader ? { "Authorization": authHeader } : {}
                        });
                        if (res.ok) {
                            const contentType = res.headers.get("content-type") || "";
                            if (contentType.includes("zip") || contentType.includes("octet-stream")) {
                                const arrayBuffer = await res.arrayBuffer();
                                const bytes = new Uint8Array(arrayBuffer);
                                let binary = '';
                                const chunkSize = 0x8000;
                                for (let i = 0; i < bytes.length; i += chunkSize) {
                                    binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunkSize, bytes.length)));
                                }
                                return {
                                    success: true,
                                    ok: true,
                                    zipBase64: btoa(binary),
                                    projectName,
                                    message: "Download do ZIP do projeto concluído!"
                                };
                            } else {
                                const json = await res.json().catch(() => null);
                                if (json?.files && typeof json.files === 'object') {
                                    const files = Array.isArray(json.files) 
                                        ? json.files 
                                        : Object.entries(json.files).map(([name, content]) => ({ name, content }));
                                    const zipBase64 = generateZipBase64(files);
                                    return {
                                        success: true,
                                        ok: true,
                                        zipBase64,
                                        fileCount: files.length,
                                        projectName,
                                        message: "Download concluído via API Lovable!"
                                    };
                                }
                            }
                        }
                    } catch (_) {}
                }
            }
        } catch (extractErr) {
            console.error("[UltraX] File extraction error:", extractErr);
        }

        return { 
            success: false, 
            errorKey: "downloadButtonMissing",
            error: "Certifique-se de que o projeto Lovable está aberto e carregado na aba ativa." 
        };
    };

    const actions = {
        'ULTRAX_SEND_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async () => {
                const btn = document.querySelector('button[aria-label*="Sync" i], button[aria-label*="Send" i], button[type="submit"]');
                if (btn) { btn.click(); return { success: true, ok: true }; }
                return { success: false, errorKey: "sendButtonMissing" };
            });
        },
        'ULTRAX_PUBLISH_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async () => {
                const btn = document.querySelector('button[aria-label*="Publish" i], button[title*="Publish" i], button:has(svg.lucide-globe)');
                if (btn) { btn.click(); return { success: true, ok: true }; }
                return { success: false, errorKey: "publishButtonMissing" };
            });
        },
        'ULTRAX_DOWNLOAD_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, INJECTABLE_DOWNLOAD_RUNNER);
        },
        'ULTRAX_RESET_PROJECT': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async () => {
                const btn = document.querySelector('button[aria-label*="Reset" i], button[aria-label*="Discard" i], button:has(svg.lucide-rotate-ccw)');
                if (btn) { btn.click(); return { success: true, ok: true }; }
                return { success: false, errorKey: "resetButtonMissing" };
            });
        },
        'ULTRAX_TOGGLE_SUGGESTIONS': async (token, projectId) => {
            return await executeLovableAction(token, projectId, async () => {
                const btn = document.querySelector('button[aria-label*="Suggestions" i], button[aria-label*="Ideas" i], button:has(svg.lucide-sparkles)');
                if (btn) { btn.click(); return { success: true, ok: true }; }
                return { success: false, errorKey: "suggestionsButtonMissing" };
            });
        }
    };

    async function executeLovableAction(token, projectId, func) {
        try {
            // Robust tab finder: Query all open tabs and filter in JS
            const allTabs = await chrome.tabs.query({});
            let lovableTabs = allTabs.filter(t => t.url && (
                t.url.includes("lovable.dev") || 
                t.url.includes("lovable.app") ||
                (t.title && t.title.toLowerCase().includes("lovable"))
            ));

            if (!lovableTabs || lovableTabs.length === 0) {
                return { 
                    success: false, 
                    error: tr('projectTabMissing', 'Aba do projeto Lovable não encontrada. Por favor, abra seu projeto no Lovable para baixar o código.') 
                };
            }

            // Prioritize active or project-matching tab
            const targetTab = (projectId ? lovableTabs.find(t => t.url && t.url.includes(projectId)) : null) || 
                              lovableTabs.find(t => t.active) || 
                              lovableTabs[0];

            if (!targetTab?.id) {
                return { success: false, error: tr('projectTabMissing', 'Lovable tab not found.') };
            }

            const results = await chrome.scripting.executeScript({
                target: { tabId: targetTab.id },
                world: "MAIN",
                func: func,
                args: [token, projectId]
            });

            const result = results?.[0]?.result || {};

            // If base64 ZIP returned, trigger direct browser download via chrome.downloads API
            if (result.zipBase64) {
                const filename = `${result.projectName || "lovable-project"}.zip`;
                const dataUrl = `data:application/zip;base64,${result.zipBase64}`;

                if (chrome.downloads?.download) {
                    try {
                        await chrome.downloads.download({
                            url: dataUrl,
                            filename: filename,
                            saveAs: false
                        });
                        return { 
                            success: true, 
                            ok: true, 
                            message: result.message || tr('downloadSuccess', 'Download do código-fonte concluído com sucesso!') 
                        };
                    } catch (dlErr) {
                        console.warn("[UltraX] chrome.downloads.download failed:", dlErr);
                    }
                }
            }

            if (result.errorKey) {
                const fallbacks = {
                    sendButtonMissing: 'Botão de envio não encontrado na página.',
                    publishButtonMissing: 'Botão de publicação não encontrado.',
                    downloadButtonMissing: 'Não foi possível baixar os arquivos. Certifique-se de que a aba do projeto Lovable está aberta.',
                    resetButtonMissing: 'Botão de redefinição não encontrado.',
                    suggestionsButtonMissing: 'Botão de sugestões não encontrado.'
                };
                return { ...result, error: tr(result.errorKey, fallbacks[result.errorKey] || result.errorKey) };
            }

            if (result.success || result.ok) {
                return { success: true, ok: true, message: result.message || tr('downloadSuccess', 'Download iniciado com sucesso!') };
            }

            return result;
        } catch (e) {
            return { success: false, error: e?.message || String(e) };
        }
    }

    if (chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
            if (message?.type && actions[message.type]) {
                actions[message.type](message.token, message.projectId)
                    .then((res) => sendResponse(res || { success: true }))
                    .catch((err) => sendResponse({ success: false, error: err?.message || String(err) }));
                return true;
            }
        });
    }
})();
