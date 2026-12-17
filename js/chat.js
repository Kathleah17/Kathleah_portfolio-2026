/* Portfolio chat. Answers come from published site content only.
   To plug in a Supabase Edge Function later, assign window.PORTFOLIO_ANSWER
   to a function (question, content) that returns a string or a promise of a string.
   Call that function with the anon key only. Do not put a secret key in this file. */
(function () {
    if (document.body.getAttribute("data-page") === "admin" || document.querySelector(".admin-shell")) return;

    var BOT = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="14" r="1.4" fill="currentColor"/><circle cx="20" cy="14" r="1.4" fill="currentColor"/><path d="M12 19.5c1.2 1.4 2.4 2 4 2s2.8-.6 4-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M16 4.5v2.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

    var root = document.createElement("div");
    root.className = "chat-widget";
    root.innerHTML = ''
        + '<button class="chat-launcher" type="button" aria-expanded="false" aria-controls="portfolio-chat" title="Ask about this portfolio">' + BOT + '<span class="visually-hidden">Open portfolio chat</span></button>'
        + '<section class="chat-panel" id="portfolio-chat" hidden aria-labelledby="chat-title">'
        + '<header class="chat-head"><span class="chat-avatar">' + BOT + '</span><div><p id="chat-title">Portfolio guide</p><p>Answers use only what is published here.</p></div>'
        + '<button class="chat-close" type="button" aria-label="Close chat">×</button></header>'
        + '<div class="chat-log" role="log" aria-live="polite"></div>'
        + '<div class="chat-suggestions"></div>'
        + '<form class="chat-form"><label class="visually-hidden" for="chat-input">Your question</label>'
        + '<input id="chat-input" name="question" autocomplete="off" maxlength="400" placeholder="Ask about the portfolio">'
        + '<button class="btn" type="submit">Send</button></form></section>';
    document.body.appendChild(root);

    var launcher = root.querySelector(".chat-launcher");
    var panel = root.querySelector(".chat-panel");
    var log = root.querySelector(".chat-log");
    var suggestions = root.querySelector(".chat-suggestions");
    var form = root.querySelector(".chat-form");
    var input = root.querySelector("#chat-input");
    var prompts = ["Skills", "Experience", "Projects", "Certificates", "How to contact"];

    function usable(value) {
        var text = String(value || "").trim();
        return text && text.indexOf("TODO") !== 0;
    }

    function publishedCertificates() {
        var list = window.CHAT_CERTIFICATES || window.CERTIFICATES || [];
        return list.filter(function (item) { return item && item.published; });
    }

    function content() {
        return {
            profile: window.PROFILE || {},
            skills: window.SKILLS || [],
            expertise: window.EXPERTISE || [],
            projects: window.PROJECTS || [],
            contact: window.CONTACT || {},
            certificates: publishedCertificates()
        };
    }

    function contactHref() {
        return /index\.html$|\/$/.test(location.pathname) || location.pathname.endsWith("/") ? "#contact" : "index.html#contact";
    }

    function answerFromPortfolio(question, data) {
        var q = String(question || "").toLowerCase();
        var profile = data.profile || {};
        if (/skill|what can|abilities|tools/.test(q)) {
            var lines = [];
            (data.skills || []).forEach(function (group) {
                var items = (group.items || []).filter(usable);
                if (group.title && items.length) lines.push(group.title + ": " + items.join(", ") + ".");
            });
            if (!lines.length) return "Skill details are not filled in yet. The skills section is on the home page.";
            return lines.join(" ");
        }
        if (/experience|background|about|who is|degree|education/.test(q)) {
            var bits = [];
            if (usable(profile.degree)) bits.push("Degree: " + profile.degree + ".");
            if (usable(profile.experience)) bits.push(profile.experience + ".");
            (profile.about || []).forEach(function (paragraph) { if (usable(paragraph)) bits.push(paragraph); });
            if (!bits.length) return "A fuller biography is not published yet. The About section is on the home page.";
            return bits.join(" ");
        }
        if (/project|work sample|portfolio piece/.test(q)) {
            var cards = (data.projects || []).filter(function (item) { return !item.placeholder && usable(item.summary); });
            if (!cards.length) return "Project descriptions are not filled in yet. The projects section lists the titles that are on the site.";
            return cards.map(function (item) { return item.title + ": " + item.summary; }).join(" ");
        }
        if (/certificate|credential|certification/.test(q)) {
            if (!data.certificates.length) return "No certificates are published yet. The certificates page will list them when Kathleah is ready to share them.";
            return data.certificates.map(function (item) {
                return item.title + (item.issuer ? " from " + item.issuer : "") + ".";
            }).join(" ");
        }
        if (/contact|email|hire|book|meeting|schedule|reach|whatsapp|instagram|linkedin|facebook/.test(q)) {
            var contact = data.contact || {};
            var labels = [
                ["email", "Email"],
                ["whatsapp", "WhatsApp"],
                ["linkedin", "LinkedIn"],
                ["instagram", "Instagram"],
                ["facebook", "Facebook"],
                ["x", "X"],
                ["github", "GitHub"]
            ];
            var parts = ["You can reach Kathleah from the contact section (" + contactHref() + ")."];
            labels.forEach(function (pair) {
                var value = contact[pair[0]];
                if (!usable(value)) return;
                if (pair[0] === "email") parts.push("Email: " + value + ".");
                else if (String(value).indexOf("http") === 0) parts.push(pair[1] + ": " + value + ".");
            });
            if (usable(contact.bookingUrl) && String(contact.bookingUrl).indexOf("https://") === 0) parts.push("Meeting page: " + contact.bookingUrl + ".");
            return parts.join(" ");
        }
        if (/hello|hi\b|hey/.test(q)) return "Hello. You can ask about skills, experience, projects, certificates, or how to get in touch.";
        return "I can only answer from what is published on this site. For anything else, use the contact section: " + contactHref() + ".";
    }

    function ask(question, data) {
        if (typeof window.PORTFOLIO_ANSWER === "function") {
            return Promise.resolve(window.PORTFOLIO_ANSWER(question, data)).then(function (text) {
                return text || answerFromPortfolio(question, data);
            });
        }
        return Promise.resolve(answerFromPortfolio(question, data));
    }

    function bubble(text, who) {
        var item = document.createElement("p");
        item.className = "chat-bubble " + who;
        if (who === "bot") {
            var face = document.createElement("span");
            face.className = "chat-avatar";
            face.innerHTML = BOT;
            item.appendChild(face);
        }
        var copy = document.createElement("span");
        copy.textContent = text;
        item.appendChild(copy);
        log.appendChild(item);
        log.scrollTop = log.scrollHeight;
    }

    function typing(on) {
        var existing = log.querySelector(".chat-typing");
        if (!on) {
            if (existing) existing.parentNode.removeChild(existing);
            return;
        }
        if (existing) return;
        var item = document.createElement("p");
        item.className = "chat-bubble bot chat-typing";
        item.textContent = "Thinking";
        log.appendChild(item);
        log.scrollTop = log.scrollHeight;
    }

    function respond(question) {
        bubble(question, "user");
        typing(true);
        var started = Date.now();
        ask(question, content()).then(function (text) {
            var wait = Math.max(0, 380 - (Date.now() - started));
            window.setTimeout(function () {
                typing(false);
                bubble(text, "bot");
            }, wait);
        }).catch(function () {
            typing(false);
            bubble("I can only answer from what is published on this site. Use the contact section: " + contactHref() + ".", "bot");
        });
    }

    function setOpen(open) {
        panel.hidden = !open;
        launcher.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) input.focus();
        else launcher.focus();
    }

    prompts.forEach(function (prompt) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "chip";
        button.textContent = prompt;
        button.addEventListener("click", function () { respond(prompt); });
        suggestions.appendChild(button);
    });
    bubble("Hello. I can answer from Kathleah’s portfolio. Ask about skills, experience, projects, certificates, or how to get in touch.", "bot");

    launcher.addEventListener("click", function () { setOpen(panel.hidden); });
    root.querySelector(".chat-close").addEventListener("click", function () { setOpen(false); });
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        var question = input.value.trim();
        if (!question) return;
        input.value = "";
        respond(question);
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !panel.hidden) setOpen(false);
    });

    var ready = window.CONTENT_READY || Promise.resolve(false);
    ready.then(function () {
        if (!window.SUPABASE_CLIENT) return null;
        return window.SUPABASE_CLIENT.from("certificates").select("title,issuer,category,issued_on,summary,published").eq("published", true);
    }).then(function (result) {
        if (result && !result.error && result.data) window.CHAT_CERTIFICATES = result.data;
    }).catch(function () {});
})();
