(function () {
    var CATEGORIES = [
        { id: "admin", label: "Admin" },
        { id: "it", label: "IT" },
        { id: "ai", label: "AI" },
        { id: "social", label: "Social media" },
        { id: "marketing", label: "Digital marketing" }
    ];
    var rank = { admin: 0, it: 1, ai: 2, social: 3, marketing: 4 };
    var root = document.getElementById("certificate-root");
    var filters = document.getElementById("certificate-filters");
    var dialog = document.getElementById("certificate-dialog");
    var active = "all";
    var showingSamples = new URLSearchParams(window.location.search).get("samples") === "1";

    function labelFor(id) {
        var match = CATEGORIES.filter(function (item) { return item.id === id; })[0];
        return match ? match.label : id;
    }

    function compare(a, b) {
        var order = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
        if (order) return order;
        var relevance = (rank[a.category] == null ? 9 : rank[a.category]) - (rank[b.category] == null ? 9 : rank[b.category]);
        if (relevance) return relevance;
        return String(b.issued_on || "").localeCompare(String(a.issued_on || ""));
    }

    function formatDate(value) {
        if (!value) return "";
        var date = new Date(String(value).slice(0, 10) + "T00:00:00");
        if (isNaN(date.getTime())) return "";
        return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    }

    function thumb(item) {
        var frame = document.createElement("span");
        frame.className = "cert-thumb";
        frame.setAttribute("role", "img");
        frame.setAttribute("aria-label", item.title + ", " + item.issuer);
        if (item.image_url) {
            frame.style.backgroundImage = "url(\"" + String(item.image_url).replace(/"/g, "") + "\")";
            var shield = document.createElement("span");
            shield.className = "cert-shield";
            shield.setAttribute("aria-hidden", "true");
            frame.appendChild(shield);
        } else {
            var mark = document.createElement("span");
            mark.textContent = item.sample ? "SAMPLE" : labelFor(item.category);
            frame.appendChild(mark);
        }
        return frame;
    }

    function openItem(item) {
        document.getElementById("certificate-dialog-title").textContent = item.title;
        document.getElementById("certificate-dialog-issuer").textContent = item.issuer;
        var date = document.getElementById("certificate-dialog-date");
        var when = formatDate(item.issued_on);
        date.textContent = when;
        date.hidden = !when;
        var id = document.getElementById("certificate-dialog-id");
        id.textContent = item.credential_id ? "Credential ID " + item.credential_id : "";
        id.hidden = !item.credential_id;
        var copy = document.getElementById("certificate-dialog-summary");
        copy.textContent = item.summary || "";
        copy.hidden = !item.summary;
        var verify = document.getElementById("certificate-dialog-verify");
        if (item.verify_url && String(item.verify_url).indexOf("http") === 0) {
            verify.hidden = false;
            verify.href = item.verify_url;
        } else {
            verify.hidden = true;
            verify.removeAttribute("href");
        }
        var figure = document.getElementById("certificate-dialog-figure");
        figure.textContent = "";
        figure.appendChild(thumb(item));
        if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
    }

    function render(list) {
        if (!root) return;
        var visible = (list || []).filter(function (item) {
            return item.published || (showingSamples && item.sample);
        }).sort(compare);
        root.textContent = "";
        filters.textContent = "";
        if (!visible.length) {
            filters.hidden = true;
            var empty = document.createElement("div");
            empty.className = "hire-card cert-empty";
            empty.innerHTML = "<h2>Certificates coming soon</h2><p>Kathleah will add credentials here when she is ready to share them.</p>";
            root.appendChild(empty);
            return;
        }
        var present = {};
        visible.forEach(function (item) { present[item.category] = true; });
        filters.hidden = false;
        [{ id: "all", label: "All" }].concat(CATEGORIES.filter(function (item) { return present[item.id]; })).forEach(function (item) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "chip";
            button.textContent = item.label;
            button.setAttribute("aria-pressed", active === item.id ? "true" : "false");
            button.addEventListener("click", function () {
                active = item.id;
                render(list);
            });
            filters.appendChild(button);
        });
        var grid = document.createElement("div");
        grid.className = "cert-grid";
        visible.filter(function (item) { return active === "all" || item.category === active; }).forEach(function (item) {
            var card = document.createElement("button");
            card.type = "button";
            card.className = "cert-card";
            card.appendChild(thumb(item));
            var body = document.createElement("span");
            body.className = "cert-body";
            var kicker = document.createElement("span");
            kicker.className = "eyebrow";
            kicker.textContent = labelFor(item.category);
            var title = document.createElement("strong");
            title.textContent = item.title;
            var issuer = document.createElement("span");
            issuer.textContent = item.issuer;
            body.appendChild(kicker);
            body.appendChild(title);
            body.appendChild(issuer);
            var when = formatDate(item.issued_on);
            if (when) {
                var date = document.createElement("span");
                date.textContent = when;
                body.appendChild(date);
            }
            card.appendChild(body);
            card.addEventListener("click", function () { openItem(item); });
            grid.appendChild(card);
        });
        root.appendChild(grid);
    }

    window.renderCertificates = render;
    render(window.CERTIFICATES || []);

    var close = document.getElementById("close-certificate");
    if (close) close.addEventListener("click", function () { if (dialog.close) dialog.close(); });

    function shield(on) {
        document.body.classList.toggle("certs-shielded", !!on);
    }

    document.addEventListener("visibilitychange", function () {
        shield(document.visibilityState !== "visible");
    });
    window.addEventListener("blur", function () { shield(true); });
    window.addEventListener("focus", function () {
        if (document.visibilityState === "visible") shield(false);
    });
    document.addEventListener("contextmenu", function (event) {
        if (event.target.closest && event.target.closest(".cert-thumb, .cert-shield, .booking-frame, #certificate-dialog")) event.preventDefault();
    });
    document.addEventListener("dragstart", function (event) {
        if (event.target.closest && event.target.closest(".cert-thumb, #certificate-dialog")) event.preventDefault();
    });
    function blockSaveKeys(event) {
        var key = event.key || "";
        var meta = event.ctrlKey || event.metaKey;
        if (meta && (key === "s" || key === "S" || key === "p" || key === "P")) {
            event.preventDefault();
            return;
        }
        if (key === "PrintScreen") {
            event.preventDefault();
            shield(true);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText("").catch(function () {});
            }
            window.setTimeout(function () { shield(false); }, 1400);
        }
    }
    document.addEventListener("keydown", blockSaveKeys);
    document.addEventListener("keyup", blockSaveKeys);

    var cfg = window.SUPABASE_CONFIG || {};
    if (!cfg.url || !cfg.anonKey || showingSamples) return;
    var ready = window.CONTENT_READY || Promise.resolve(false);
    ready.then(function () {
        if (!window.supabase) return null;
        var client = window.SUPABASE_CLIENT || window.supabase.createClient(cfg.url, cfg.anonKey);
        return client.from("certificates").select("*").eq("published", true).order("sort_order");
    }).then(function (result) {
        if (!result || result.error || !result.data) return;
        render(result.data);
    }).catch(function () {});
})();
