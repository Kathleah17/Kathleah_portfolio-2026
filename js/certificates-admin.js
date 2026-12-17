(function () {
    var CATEGORIES = [
        { id: "admin", label: "Admin" },
        { id: "it", label: "IT" },
        { id: "ai", label: "AI" },
        { id: "social", label: "Social media" },
        { id: "marketing", label: "Digital marketing" }
    ];

    function labelFor(id) {
        var match = CATEGORIES.filter(function (item) { return item.id === id; })[0];
        return match ? match.label : id;
    }

    function sorted(list) {
        return (list || []).slice().sort(function (a, b) {
            return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
        });
    }

    function blank() {
        return {
            id: "",
            title: "",
            issuer: "",
            category: "admin",
            issued_on: "",
            credential_id: "",
            verify_url: "",
            image_url: "",
            summary: "",
            sort_order: 10,
            published: false,
            sample: false
        };
    }

    var WATERMARK = "Kathleah Tampus · Portfolio view only";

    function bakePreview(file) {
        return new Promise(function (resolve, reject) {
            var objectUrl = URL.createObjectURL(file);
            var image = new Image();
            image.onload = function () {
                var width = Math.max(1, Math.round(image.width * Math.min(1, 900 / image.width)));
                var height = Math.max(1, Math.round(image.height * (width / image.width)));
                var canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                var ctx = canvas.getContext("2d");
                ctx.drawImage(image, 0, 0, width, height);
                ctx.save();
                ctx.globalAlpha = 0.34;
                ctx.fillStyle = "#1d1a16";
                ctx.font = "600 20px Outfit, sans-serif";
                ctx.translate(width / 2, height / 2);
                ctx.rotate(-Math.PI / 5);
                var textWidth = ctx.measureText(WATERMARK).width + 56;
                var y;
                var x;
                for (y = -height; y < height; y += 72) {
                    for (x = -width; x < width; x += textWidth) ctx.fillText(WATERMARK, x, y);
                }
                ctx.restore();
                canvas.toBlob(function (blob) {
                    URL.revokeObjectURL(objectUrl);
                    if (!blob) reject(new Error("Could not prepare the preview."));
                    else resolve(blob);
                }, "image/jpeg", 0.7);
            };
            image.onerror = function () {
                URL.revokeObjectURL(objectUrl);
                reject(new Error("Could not read that image."));
            };
            image.src = objectUrl;
        });
    }

    function uploadPreview(client, blob) {
        var path = "certificates/" + Date.now() + "-preview.jpg";
        return client.storage.from("portfolio").upload(path, blob, { contentType: "image/jpeg", upsert: false }).then(function (result) {
            if (result.error) throw result.error;
            return client.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
        });
    }

    function uploadOriginal(client, file) {
        var path = Date.now() + "-" + String(file.name || "certificate").replace(/[^\w.\-]+/g, "-");
        return client.storage.from("certificates-private").upload(path, file, { upsert: false }).then(function (result) {
            if (result.error) throw result.error;
            return path;
        });
    }

    window.bakeCertificatePreview = bakePreview;

    window.mountCertificatesAdmin = function (options) {
        var listNode = document.getElementById("certificate-admin-list");
        var form = document.getElementById("certificate-form");
        var note = document.getElementById("certificate-admin-note");
        if (!listNode || !form) return;
        var state = options.state;
        var editing = blank();

        function say(text, isError) {
            if (!note) return;
            note.hidden = !text;
            note.textContent = text || "";
            note.classList.toggle("is-error", !!isError);
        }

        function fillForm(item) {
            editing = item;
            ["title", "issuer", "category", "issued_on", "credential_id", "verify_url", "image_url", "summary", "sort_order"].forEach(function (key) {
                if (form.elements[key]) form.elements[key].value = item[key] == null ? "" : item[key];
            });
            form.elements.published.checked = !!item.published;
            document.getElementById("certificate-form-title").textContent = item.id ? "Edit certificate" : "New certificate";
        }

        function persistOrder() {
            if (options.preview || !options.client) return;
            Promise.all(state.certificates.map(function (item) {
                return options.client.from("certificates").update({ sort_order: item.sort_order, updated_at: new Date().toISOString() }).eq("id", item.id);
            })).then(function (results) {
                var failed = results.filter(function (result) { return result.error; })[0];
                if (failed) say(failed.error.message, true);
                else say("Order saved.");
            });
        }

        function renderList() {
            listNode.textContent = "";
            sorted(state.certificates).forEach(function (item, index, all) {
                var row = document.createElement("article");
                row.className = "cert-admin-row";
                var copy = document.createElement("div");
                var title = document.createElement("strong");
                title.textContent = item.title;
                var meta = document.createElement("p");
                meta.textContent = labelFor(item.category) + (item.published ? " · Published" : " · Draft") + (item.sample ? " · SAMPLE" : "");
                copy.appendChild(title);
                copy.appendChild(meta);
                var actions = document.createElement("div");
                actions.className = "hire-actions";
                function small(label, handler) {
                    var button = document.createElement("button");
                    button.type = "button";
                    button.className = "btn btn-ghost";
                    button.textContent = label;
                    button.addEventListener("click", handler);
                    actions.appendChild(button);
                }
                small("Edit", function () { fillForm(item); });
                if (item.original_path && options.client && !options.preview) small("Original", function () {
                    options.client.storage.from("certificates-private").createSignedUrl(item.original_path, 60).then(function (result) {
                        if (result.error || !result.data) say(result.error ? result.error.message : "The original could not be opened.", true);
                        else window.open(result.data.signedUrl, "_blank", "noopener");
                    });
                });
                if (index > 0) small("Up", function () {
                    var previous = all[index - 1];
                    var order = item.sort_order;
                    item.sort_order = previous.sort_order;
                    previous.sort_order = order;
                    renderList();
                    persistOrder();
                });
                if (index < all.length - 1) small("Down", function () {
                    var next = all[index + 1];
                    var order = item.sort_order;
                    item.sort_order = next.sort_order;
                    next.sort_order = order;
                    renderList();
                    persistOrder();
                });
                small("Delete", function () {
                    if (!window.confirm("Delete this certificate?")) return;
                    if (options.preview || !options.client || !item.id) {
                        state.certificates = state.certificates.filter(function (rowItem) { return rowItem !== item; });
                        renderList();
                        return;
                    }
                    options.client.from("certificates").delete().eq("id", item.id).then(function (result) {
                        if (result.error) say(result.error.message, true);
                        else {
                            state.certificates = state.certificates.filter(function (rowItem) { return rowItem.id !== item.id; });
                            renderList();
                            say("Certificate deleted.");
                        }
                    });
                });
                row.appendChild(copy);
                row.appendChild(actions);
                listNode.appendChild(row);
            });
        }

        document.getElementById("new-certificate").onclick = function () { fillForm(blank()); };
        form.onsubmit = function (event) {
            event.preventDefault();
            var payload = {
                title: form.elements.title.value.trim(),
                issuer: form.elements.issuer.value.trim(),
                category: form.elements.category.value,
                issued_on: form.elements.issued_on.value || null,
                credential_id: form.elements.credential_id.value.trim() || null,
                verify_url: form.elements.verify_url.value.trim() || null,
                image_url: form.elements.image_url.value.trim() || null,
                summary: form.elements.summary.value.trim() || null,
                sort_order: Number(form.elements.sort_order.value || 0),
                published: form.elements.published.checked,
                sample: !!editing.sample,
                updated_at: new Date().toISOString()
            };
            if (!payload.title || !payload.issuer) {
                say("Add a title and an issuer.", true);
                return;
            }
            var file = form.elements.image_file.files[0];
            var originalPath = editing.original_path || null;
            var prepared = file ? bakePreview(file) : Promise.resolve(null);
            prepared.then(function (blob) {
                if (!file) return { preview: payload.image_url, path: originalPath };
                if (options.preview || !options.client) {
                    return { preview: URL.createObjectURL(blob), path: originalPath };
                }
                return Promise.all([uploadPreview(options.client, blob), uploadOriginal(options.client, file)]).then(function (pair) {
                    return { preview: pair[0], path: pair[1] };
                });
            }).then(function (files) {
                originalPath = files.path;
                if (files.preview) payload.image_url = files.preview;
                if (options.preview || !options.client) {
                    payload.id = editing.id || ("local-" + Date.now());
                    payload.original_path = originalPath;
                    if (editing.id) {
                        state.certificates = state.certificates.map(function (item) { return item.id === editing.id ? Object.assign({}, item, payload) : item; });
                    } else state.certificates.push(payload);
                    renderList();
                    say("Preview only. Nothing is saved. The public image would be a watermarked preview.", true);
                    return null;
                }
                var query = editing.id
                    ? options.client.from("certificates").update(payload).eq("id", editing.id).select().single()
                    : options.client.from("certificates").insert(payload).select().single();
                return query.then(function (result) {
                    if (result.error || !originalPath) return result;
                    return options.client.from("certificate_files").upsert({
                        certificate_id: result.data.id,
                        original_path: originalPath,
                        updated_at: new Date().toISOString()
                    }).then(function (fileResult) {
                        if (fileResult.error) return fileResult;
                        result.data.original_path = originalPath;
                        return result;
                    });
                });
            }).then(function (result) {
                if (!result) return;
                if (result.error) say(result.error.message, true);
                else {
                    var saved = result.data;
                    if (editing.id) state.certificates = state.certificates.map(function (item) { return item.id === saved.id ? saved : item; });
                    else state.certificates.push(saved);
                    fillForm(saved);
                    renderList();
                    say("Certificate saved. Visitors only receive the watermarked preview.");
                }
            }).catch(function (error) {
                say(error && error.message ? error.message : "The certificate was not saved.", true);
            });
        };

        if (options.error) say("Certificates stay on the sample list until the certificates table exists. " + options.error, true);
        renderList();
        fillForm(blank());
    };
})();
