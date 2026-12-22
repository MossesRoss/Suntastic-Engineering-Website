(function () {
    const data = window.caseStudiesData;
    if (!data) {
        throw new Error("Case study data did not load.");
    }

    const scriptEl = document.currentScript || document.querySelector('script[src*="case-studies.js"]');
    const scriptSrc = scriptEl ? (scriptEl.getAttribute("src") || "") : "";
    const SITE_ROOT = scriptSrc.startsWith("../")
        ? "../../"
        : scriptSrc.startsWith("case-studies/")
            ? ""
            : "../";
    const CS_ROOT = scriptSrc.startsWith("../")
        ? "../"
        : scriptSrc.startsWith("case-studies/")
            ? "case-studies/"
            : "";

    function resolveSiteHref(href) {
        if (!href || /^(https?:|mailto:|tel:|#)/.test(href)) return href;
        return `${SITE_ROOT}${href.replace(/^\/+/, "")}`;
    }

    function caseCard(study) {
        return `
            <article class="cs-card">
                <div class="cs-card-top">
                    <span class="cs-badge">${study.categoryLabel}</span>
                    <span class="cs-location">${study.location}</span>
                </div>
                <p class="cs-kpi">${study.capacity}</p>
                <h3>${study.headline}</h3>
                <p class="cs-client">${study.client}</p>
                <a class="cs-text-link" href="${CS_ROOT}${study.slug}/index.html">Read Case Study <span aria-hidden="true">→</span></a>
            </article>`;
    }

    function regionalCard(project) {
        return `
            <article class="cs-card cs-regional-card" data-category="${project.category}">
                <div class="cs-card-top">
                    <span class="cs-badge">${project.categoryLabel}</span>
                    <span class="cs-location">${project.location}</span>
                </div>
                <p class="cs-kpi">${project.capacity}</p>
                <h3>${project.headline}</h3>
                <p class="cs-client">${project.client}</p>
                ${project.detail ? `<p class="cs-supporting">${project.detail}</p>` : ""}
                <a class="cs-text-link" href="${resolveSiteHref(project.href)}">Discuss a similar project <span aria-hidden="true">→</span></a>
            </article>`;
    }

    function supportingProjectCard() {
        return `
                <article class="cs-card">
                    <span class="cs-badge">Institutional rooftops</span>
                    <p class="cs-kpi">250 kWp + 100 kWp</p>
                    <h3>College and university installations</h3>
                    <p class="cs-client">KSR College of Technology (250 kWp, Namakkal) · Bharath University (100 kWp, Chennai)</p>
                    <a class="cs-text-link" href="${CS_ROOT}mpm-textile-mills-200kwp-kangeyam/index.html#supporting-proof">See supporting proof <span aria-hidden="true">→</span></a>
                </article>`;
    }

    class TrustHaloBar extends HTMLElement {
        connectedCallback() {
            this.classList.add("trust-halo");
            this.setAttribute("aria-label", "Suntastic Engineering credentials");
            this.innerHTML = data.trustMetrics.map((metric) => `
                <div class="trust-halo-item">
                    <strong>${metric.value}</strong>
                    <span>${metric.label}</span>
                </div>`).join("");
        }
    }

    class RelatedCaseStudies extends HTMLElement {
        connectedCallback() {
            const category = this.getAttribute("category") || "all";
            const currentId = document.body.dataset.caseStudy;
            let cards;
            if (category === "residential") {
                cards = ["pm-surya-ghar", "defense-government"];
            } else if (category === "industrial" || category === "commercial") {
                cards = ["mpm-textile-mills", "open-access-cluster"];
            } else {
                const byCategory = {
                    "open-access": ["open-access-cluster", "defense-government", "diu-bess-scada"],
                    defense: ["defense-government", "open-access-cluster", "diu-bess-scada"],
                    bess: ["diu-bess-scada", "open-access-cluster", "defense-government"]
                };
                cards = byCategory[category] || data.studies.slice(0, 3).map((study) => study.id);
            }
            const selectedStudies = cards.map((id) => data.studies.find((study) => study.id === id))
                .filter((study) => study && study.id !== currentId);
            const isIndustrial = category === "industrial" || category === "commercial";
            const cardMarkup = selectedStudies.map(caseCard);
            if (isIndustrial) cardMarkup.splice(1, 0, supportingProjectCard());
            this.classList.add("related-case-studies");
            this.innerHTML = `
                <section class="cs-section-shell" aria-label="Related case studies">
                    <div class="cs-section-heading">
                        <p class="cs-eyebrow">Verified project experience</p>
                        <h2>Related case studies</h2>
                    </div>
                    <div class="cs-card-grid cs-related-grid">${cardMarkup.join("")}</div>
                </section>`;
        }
    }

    customElements.define("trust-halo-bar", TrustHaloBar);
    customElements.define("related-case-studies", RelatedCaseStudies);

    function renderHub() {
        const grid = document.getElementById("case-study-grid");
        if (!grid) return;
        const entries = [
            ...data.studies.map((study) => ({ type: "study", category: study.category, markup: caseCard(study) })),
            ...data.regionalProjects.map((project) => ({ type: "regional", category: project.category, markup: regionalCard(project) }))
        ];
        const buttons = document.querySelectorAll("[data-case-filter]");
        const applyFilter = (category) => {
            grid.innerHTML = entries
                .filter((entry) => category === "all" || entry.category === category)
                .map((entry) => entry.markup)
                .join("");
            buttons.forEach((button) => {
                const active = button.dataset.caseFilter === category;
                button.setAttribute("aria-pressed", String(active));
                button.classList.toggle("is-active", active);
            });
        };
        buttons.forEach((button) => button.addEventListener("click", () => applyFilter(button.dataset.caseFilter)));
        applyFilter("all");
    }

    function renderDetail() {
        const container = document.getElementById("case-study-detail");
        const id = document.body.dataset.caseStudy;
        if (!container || !id) return;
        const study = data.studies.find((entry) => entry.id === id);
        if (!study) {
            throw new Error(`Unknown case study: ${id}`);
        }

        const snapshot = [
            ["Client", study.client],
            ["Location", study.location],
            ["Capacity / scale", study.capacity],
            ["Scheme / standard", study.scheme],
            ["Project status", study.status]
        ];
        const highlights = study.highlights.map((item) => `
            <div class="cs-stat">
                <strong>${item.value}</strong>
                <span>${item.label}</span>
            </div>`).join("");
        const gallery = study.gallery.map((image) => `
            <figure class="cs-gallery-item">
                <img src="${image.src}" alt="${image.alt}" loading="lazy" decoding="async">
                <figcaption>${image.caption}</figcaption>
            </figure>`).join("");
        const scope = study.scope.map((item) => `<li>${item}</li>`).join("");
        const supporting = study.supportingProjects.length ? `
            <section id="supporting-proof" class="cs-detail-section">
                <p class="cs-eyebrow">Supporting institutional proof</p>
                <h2>Related rooftop installations</h2>
                <div class="cs-card-grid cs-support-grid">
                    ${study.supportingProjects.map((project) => `
                        <article class="cs-card">
                            <span class="cs-badge">Institutional rooftop</span>
                            <p class="cs-kpi">${project.capacity}</p>
                            <h3>${project.client}</h3>
                            <p class="cs-location">${project.location}</p>
                        </article>`).join("")}
                </div>
            </section>` : "";
        const extraBeforeAfter = study.metrics.beforeAfter ? `
            <section class="cs-detail-section">
                <p class="cs-eyebrow">Verified bill comparison</p>
                <h2>Before and after</h2>
                <div class="cs-card-grid">
                    ${study.metrics.beforeAfter.map((item) => `
                        <article class="cs-stat"><strong>${item.before}</strong><span>Before</span><strong>${item.after}</strong><span>After</span></article>`).join("")}
                </div>
            </section>` : "";
        const quote = study.metrics.clientQuote ? `
            <blockquote class="cs-quote">“${study.metrics.clientQuote}”</blockquote>` : "";
        const optionalMetrics = [
            ["Monthly savings", study.metrics.monthlySavingsInr === null ? null : `₹${study.metrics.monthlySavingsInr}`],
            ["Payback", study.metrics.paybackYears === null ? null : `${study.metrics.paybackYears} years`],
            ["Commissioning", study.metrics.commissioningDays === null ? null : `${study.metrics.commissioningDays} days`]
        ].filter(([, value]) => value !== null);
        const optionalMetricsSection = optionalMetrics.length ? `
            <section class="cs-detail-section">
                <p class="cs-eyebrow">Verified project outcomes</p>
                <h2>Impact metrics</h2>
                <div class="cs-card-grid cs-stat-grid">
                    ${optionalMetrics.map(([label, value]) => `<div class="cs-stat"><strong>${value}</strong><span>${label}</span></div>`).join("")}
                </div>
            </section>` : "";
        const homeownerCards = study.homeownerBillSnapshots.filter((item) =>
            item.homeowner && item.location && item.capacity && item.beforeBillInr !== null && item.afterBillInr !== null
        );
        const homeownerSnapshots = homeownerCards.length ? `
            <section class="cs-detail-section">
                <p class="cs-eyebrow">Homeowner bill snapshots</p>
                <h2>Real Homeowner EB Bill Snapshot</h2>
                <div class="cs-card-grid">
                    ${homeownerCards.slice(0, 3).map((item) => `
                        <article class="cs-stat">
                            <strong>${item.homeowner}</strong><span>${item.location} · ${item.capacity}</span>
                            <strong>₹${item.beforeBillInr}</strong><span>Before solar</span>
                            <strong>₹${item.afterBillInr}</strong><span>After solar</span>
                        </article>`).join("")}
                </div>
            </section>` : "";
        const secondaryCta = study.cta.secondaryLabel ? `
            <a class="cs-button cs-button-secondary" href="${resolveSiteHref(study.cta.secondaryHref)}">${study.cta.secondaryLabel}</a>` : "";

        container.innerHTML = `
            <section class="cs-detail-hero">
                <div class="cs-detail-hero-inner">
                    <a class="cs-back-link" href="${CS_ROOT}index.html">← All case studies</a>
                    <span class="cs-badge">${study.categoryLabel}</span>
                    <p class="cs-eyebrow">${study.client} · ${study.location}</p>
                    <h1>${study.headline}</h1>
                    <p class="cs-lede">${study.summary}</p>
                    <div class="cs-snapshot">
                        ${snapshot.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("")}
                    </div>
                </div>
            </section>
            <div class="cs-detail-content">
                <section class="cs-detail-section">
                    <p class="cs-eyebrow">Project context</p>
                    <h2>The challenge</h2>
                    <p>${study.challenge}</p>
                </section>
                <section class="cs-detail-section">
                    <p class="cs-eyebrow">Recorded project scope</p>
                    <h2>Engineering &amp; execution</h2>
                    <ul class="cs-scope-list">${scope}</ul>
                </section>
                <section class="cs-detail-section">
                    <p class="cs-eyebrow">Company profile figures</p>
                    <h2>Verified project highlights</h2>
                    <div class="cs-card-grid cs-stat-grid">${highlights}</div>
                </section>
                ${supporting}
                ${homeownerSnapshots}
                ${optionalMetricsSection}
                ${extraBeforeAfter}
                ${quote}
                <section class="cs-detail-section">
                    <p class="cs-eyebrow">Project imagery</p>
                    <h2>Gallery</h2>
                    <div class="cs-gallery">${gallery}</div>
                </section>
                <section class="cs-cta-panel">
                    <p class="cs-eyebrow">${study.cta.eyebrow}</p>
                    <h2>${study.cta.label}</h2>
                    <div class="cs-cta-actions">
                        <a class="cs-button" href="${resolveSiteHref(study.cta.href)}">${study.cta.label}</a>
                        ${secondaryCta}
                    </div>
                </section>
                <related-case-studies category="${study.category}"></related-case-studies>
            </div>`;
    }

    function initMobileMenu() {
        const mobileBtn = document.getElementById("mobile-menu-btn");
        const mobileMenu = document.getElementById("mobile-menu");
        if (!mobileBtn || !mobileMenu) return;
        const setMenu = (open) => {
            mobileMenu.classList.toggle("hidden", !open);
            mobileBtn.setAttribute("aria-expanded", String(open));
        };
        mobileBtn.addEventListener("click", () => setMenu(mobileMenu.classList.contains("hidden")));
        mobileMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") setMenu(false);
        });
        window.matchMedia("(min-width: 1280px)").addEventListener("change", (e) => {
            if (e.matches) setMenu(false);
        });
    }

    initMobileMenu();
    renderHub();
    renderDetail();
})();
