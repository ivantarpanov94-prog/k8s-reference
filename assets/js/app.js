async function loadModule(moduleName, clickedButton) {
    document.querySelectorAll(".nav-btn").forEach((button) => {
        button.classList.remove("active");
    });

    if (clickedButton) {
        clickedButton.classList.add("active");
    } else {
        const defaultButton = document.querySelector(`[data-module="${moduleName}"]`);
        if (defaultButton) {
            defaultButton.classList.add("active");
        }
    }

    try {
        const response = await fetch(`content/devops/${moduleName}.html`);
        if (!response.ok) {
            throw new Error(`Could not load content/devops/${moduleName}.html`);
        }

        const htmlContent = await response.text();
        document.getElementById("content-viewport").innerHTML = htmlContent;
        enhanceCodeBlocks();
    } catch (error) {
        document.getElementById("content-viewport").innerHTML =
            `<p style="color: red;">Error loading module: ${error.message}. Make sure you are running via a local server.</p>`;
    }
}

function enhanceCodeBlocks() {
    const viewport = document.getElementById("content-viewport");

    viewport.querySelectorAll("pre").forEach((pre) => {
        if (pre.parentNode.classList && pre.parentNode.classList.contains("code-wrapper")) {
            return;
        }

        const wrapper = document.createElement("div");
        wrapper.className = "code-wrapper";
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const button = document.createElement("button");
        button.className = "copy-btn";
        button.innerText = "Copy";
        button.onclick = () => {
            navigator.clipboard.writeText(pre.innerText).then(() => {
                button.innerText = "Copied!";
                setTimeout(() => {
                    button.innerText = "Copy";
                }, 2000);
            });
        };
        wrapper.appendChild(button);
    });
}

function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (!element) {
        console.warn(`Target section with ID "${sectionId}" was not found on the page.`);
        return;
    }

    element.scrollIntoView({ behavior: "smooth", block: "center" });
    element.classList.remove("card-highlight");
    void element.offsetWidth;
    element.classList.add("card-highlight");
}

document.querySelectorAll("[data-module]").forEach((button) => {
    button.addEventListener("click", () => {
        loadModule(button.dataset.module, button);
    });
});

loadModule("kubernetes");
