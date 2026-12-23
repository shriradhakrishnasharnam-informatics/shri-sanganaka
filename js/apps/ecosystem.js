/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  const SUITE_APPS = [
    {
      icon: '🪔',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-panchangam/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-panchangam',
      name: { en: 'Shri Panchangam', hi: 'श्री पञ्चाङ्गम्', sa: 'श्री पञ्चाङ्गम्' },
      desc: {
        en: 'Offline-first Hindu Panchangam, Muhurta, Ekadashi & 1-tap Sanskrit Sankalpa.',
        hi: 'ऑफ़लाइन-प्रथम हिन्दू पञ्चाङ्ग, मुहूर्त, एकादशी और संस्कृत सङ्कल्प।',
        sa: 'ऑफ़लाइन-प्रथमं पञ्चाङ्गं, मुहूर्तः, एकादशी तथा संस्कृतसङ्कल्पः।'
      }
    },
    {
      icon: '📚',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-pratispardha/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-pratispardha',
      name: { en: 'Shri Pratispardha', hi: 'श्री प्रतिस्पर्धा', sa: 'श्री प्रतिस्पर्धा' },
      desc: {
        en: 'Competitive exam preparation PWA (UPSC, PSC, JEE) with Form-Setu document resizer.',
        hi: 'प्रतियोगी परीक्षा तैयारी PWA एवं Form-Setu दस्तावेज़ रिसाइज़र।',
        sa: 'प्रतियोगी-परीक्षा-सज्जा तथा Form-Setu लेखपरिमाणकः।'
      }
    },
    {
      icon: '💰',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-vittam/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-vittam',
      name: { en: 'Shri Vittam', hi: 'श्री वित्तम्', sa: 'श्री वित्तम्' },
      desc: {
        en: 'Disciplined personal accounting, monthly budgeting, and long-term asset tracking.',
        hi: 'अनुशासित व्यक्तिगत लेखांकन, मासिक बजट और संपत्ति प्रबंधन।',
        sa: 'वैयक्तिकं लेखाकर्म, मासिक-व्ययविधानं तथा सम्पत्तिनिरीक्षणम्।'
      }
    },
    {
      icon: '🩺',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-aarogyam/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-aarogyam',
      name: { en: 'Shri Aarogyam', hi: 'श्री आरोग्यम्', sa: 'श्री आरोग्यम्' },
      desc: {
        en: 'Offline family health records, prescriptions, reports, and medication schedules.',
        hi: 'ऑफ़लाइन पारिवारिक स्वास्थ्य रिकॉर्ड, नुस्खे, रिपोर्ट और दवा समय-सारणी।',
        sa: 'ऑफ़लाइन-पारिवारिक-स्वास्थ्यलेखाः, औषधसूची तथा चिकित्साविवरणम्।'
      }
    },
    {
      icon: '🗂️',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-karyalaya/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-karyalaya',
      name: { en: 'Shri Karyalaya', hi: 'श्री कार्यालय', sa: 'श्री कार्यालयः' },
      desc: {
        en: 'Lightweight, ad-free, offline browser-based office suite for mobile, tablet & desktop.',
        hi: 'हल्का, विज्ञापन-मुक्त, ऑफ़लाइन ब्राउज़र-आधारित कार्यालय सुइट।',
        sa: 'लघु, विज्ञापनमुक्तं, ऑफ़लाइन-ब्राउज़र-कार्यालय-तन्त्रम्।'
      }
    },
    {
      icon: '🧭',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-anveshaka/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-anveshaka',
      name: { en: 'Shri Anveshaka', hi: 'श्री अन्वेषक', sa: 'श्री अन्वेषकः' },
      desc: {
        en: 'Privacy-first open-source Android web browser with zero ads and zero trackers.',
        hi: 'गोपनीयता-प्रथम ओपन-सोर्स Android वेब ब्राउज़र।',
        sa: 'गोपनीयता-प्रथमः मुक्तस्रोत-Android जाल-विचरकः।'
      }
    },
    {
      icon: '🌐',
      url: 'https://shriradhakrishnasharnam-informatics.github.io/shri-sarvam/',
      repo: 'https://github.com/Shriradhakrishnasharnam-Informatics/shri-sarvam',
      name: { en: 'Shri Sarvam', hi: 'श्री सर्वम्', sa: 'श्री सर्वम्' },
      desc: {
        en: 'Central gateway uniting all Shriradhakrishnasharnam Informatics apps.',
        hi: 'श्रीराधाकृष्णशरणम् इन्फॉर्मेटिक्स के सभी ऐप्स का एकीकृत प्रवेशद्वार।',
        sa: 'सर्वेषाम् अनुप्रयोगानां एकीकृतं मुख्यद्वारम्।'
      }
    }
  ];

  function mountEcosystem(root, ctx) {
    const t = ShriI18n.t;
    const esc = ShriWM.escapeHtml;

    function render() {
      const lang = ShriI18n.getLang();
      ctx.setTitleSuffix(t('ecoTitle'));
      root.innerHTML = `
        <div class="scroll-pane">
          <div>
            <h2 style="margin:0 0 4px;font-family:var(--font-serif);font-size:1.25rem">${esc(t('ecoTitle'))}</h2>
            <p style="margin:0;color:var(--text-secondary);font-size:0.88rem">${esc(t('ecoSubtitle'))}</p>
          </div>
          <div class="eco-grid">
            ${SUITE_APPS.map((app) => `
              <article class="eco-card">
                <div class="eco-card-top">
                  <div class="eco-icon" aria-hidden="true">${app.icon}</div>
                  <h3 class="eco-title">${esc(app.name[lang] || app.name.en)}</h3>
                </div>
                <p class="eco-desc">${esc(app.desc[lang] || app.desc.en)}</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <a href="${app.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">↗ ${esc(t('ecoLaunch'))}</a>
                  <a href="${app.repo}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">${esc(t('ecoRepo'))}</a>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      `;
    }

    render();
    return { onLangChange: () => render() };
  }

  ShriWM.registerApp({
    id: 'ecosystem',
    titleKey: 'appEcosystem',
    icon: '🧭',
    width: 820,
    height: 540,
    mount: mountEcosystem
  });
})();
